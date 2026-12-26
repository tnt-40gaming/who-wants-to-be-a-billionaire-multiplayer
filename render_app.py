"""API-only entrypoint for the Render web service. Use one worker."""
import json
import logging
import os
from pathlib import Path
from . import server as game

from .mongo_store import MongoStore

uri = os.environ.get("MONGODB_URI","").strip()
if uri:
    try:
        game.store = MongoStore.atlas(uri)
    except Exception:
        raise RuntimeError("Atlas unavailable. Check MONGODB_URI, database permissions and Atlas IP access.") from None
else:
    game.store = None
    logging.warning("Setup mode. Set MONGODB_URI in Render before playing.")

POLICY = Path(__file__).resolve().parents[1] / 'Play_Store/Privacy/index.html'
ANDROID = 'https://appassets.androidplatform.net'
SERVICE = 'https://' + os.getenv('RENDER_EXTERNAL_HOSTNAME', 'localhost')
ORIGINS = {ANDROID, SERVICE}
if os.getenv('WEB_ORIGIN', '').startswith('https://'):
    ORIGINS.add(os.environ['WEB_ORIGIN'].rstrip('/'))

def app(env, start_response):
    method = env['REQUEST_METHOD']
    path = env.get('PATH_INFO', '')
    origin = env.get('HTTP_ORIGIN')
    headers = [('Cache-Control','no-store'),('Vary','Origin'),
               ('X-Content-Type-Options','nosniff'),('Referrer-Policy','no-referrer')]
    def send(status, obj, mime='application/json'):
        data = obj if isinstance(obj,bytes) else json.dumps(obj).encode()
        start_response(status,headers+[('Content-Type',mime),('Content-Length',str(len(data)))])
        return [b'' if method=='HEAD' else data]
    if method in ('GET','HEAD'):
        if path in ('/','/healthz'):
            return send('200 OK',dict(ok=True,service='billionaire',storage='mongodb' if game.store is not None else 'unconfigured'))
        if path in ('/privacy','/privacy/'):
            return send('200 OK',POLICY.read_bytes(),'text/html; charset=utf-8')
    if path!='/api/multiplayer':
        return send('404 Not Found',{'error':'Not found'})
    if origin and origin not in ORIGINS:
        return send('403 Forbidden',{'error':'Origin not allowed'})
    if origin:
        headers.append(('Access-Control-Allow-Origin',origin))
    if method=='OPTIONS':
        headers.extend([('Access-Control-Allow-Methods','POST, OPTIONS'),('Access-Control-Allow-Headers','Content-Type'),('Access-Control-Max-Age','600')])
        return send('204 No Content',b'')
    if method!='POST':
        return send('405 Method Not Allowed',{'error':'Use POST'})
    if env.get('CONTENT_TYPE','').split(';')[0].strip().lower()!='application/json':
        return send('415 Unsupported Media Type',{'error':'Expected JSON'})
    if game.store is None:
        return send('503 Service Unavailable',{'error':'Database setup required'})
    try:
        size=int(env.get('CONTENT_LENGTH') or 0)
        if not 0<size<=4096:
            raise ValueError()
        d=json.loads(env['wsgi.input'].read(size))
        if not isinstance(d,dict):
            raise ValueError()
        if isinstance(d,dict) and d.get("action")=="wake":
            game.store.client["billionaire"].command("ping")
        with game.lock:
            result=game.handle(d)
        return send('200 OK',result)
    except (ValueError,TypeError,KeyError,AttributeError,RecursionError):
        return send('400 Bad Request',{'error':'Invalid or expired session'})
    except Exception as error:
        logging.error("Game request failed (%s)",type(error).__name__)
        return send('503 Service Unavailable',{'error':'Temporarily unavailable'})
