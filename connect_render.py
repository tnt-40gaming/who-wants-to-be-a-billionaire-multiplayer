"""Check the deployed service before configuring the Android client."""
import json
import re
import sys
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import URLError

TARGET = Path(__file__).resolve().parent / 'app/src/main/assets/game/match-config.js'
ORIGIN = 'https://appassets.androidplatform.net'

def configure(value, opener=urlopen, target=TARGET):
    host=value.strip().rstrip('/').lower()
    if not re.fullmatch(r'https://[a-z0-9][a-z0-9-]*\.onrender\.com',host):
        raise ValueError('Use the public https://...onrender.com address without a path.')
    api=host+'/api/multiplayer'
    with opener(host+'/healthz',timeout=100) as res:
        check=json.load(res)
    if check.get('service')!='billionaire' or check.get('ok') is not True:
        raise ValueError('Unexpected service response.')
    if check.get("storage") != "mongodb":
        raise ValueError("Set MONGODB_URI on Render and wait for the service to redeploy.")
    headers={'Origin':ORIGIN,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'}
    with opener(Request(api,headers=headers,method='OPTIONS'),timeout=15) as res:
        if res.headers.get('Access-Control-Allow-Origin')!=ORIGIN:
            raise ValueError('Android preflight failed.')
    with opener(Request(api,data=b'{"action":"wake"}',headers={'Origin':ORIGIN,'Content-Type':'application/json'}),timeout=15) as res:
        if res.headers.get('Access-Control-Allow-Origin')!=ORIGIN or not json.load(res).get('ok'):
            raise ValueError('Android connection failed.')
    temp=target.with_suffix('.tmp')
    temp.write_text('// Public Render service. No credentials belong here.\nwindow.MATCH_ORIGIN = location.hostname === "appassets.androidplatform.net" ? '+json.dumps(host)+' : "";\n',encoding='utf-8')
    temp.replace(target)
    print('Connected. Rebuild the app before signing.')
    print('Privacy policy URL',host+'/privacy')
    print("MongoDB connection verified.")

if __name__=='__main__':
    try:
        configure(sys.argv[1] if len(sys.argv)>1 else input('Paste the public Render HTTPS address: '))
    except (ValueError,URLError,OSError,AttributeError) as exc:
        sys.exit('No configuration change. Check the URL and retry after the service wakes. '+str(exc))
