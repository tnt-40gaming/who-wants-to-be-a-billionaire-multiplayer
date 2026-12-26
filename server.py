"""Single-process prototype. Run behind HTTPS for Android clients."""
import json, random, secrets, time, threading
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse
ROOT=Path(__file__).resolve().parents[1]/'app/src/main/assets/game'
SETS=json.JSONDecoder().raw_decode((ROOT/'questions.js').read_text(encoding='utf-8').split('const QUESTION_SETS = ',1)[1].strip())[0]
MONEY=[1000,5000,10000,20000,50000,100000,500000,1000000,2500000,5000000,10000000,25000000,100000000,500000000,1000000000]
players={}; matches={}; lock=threading.Lock(); now=time.monotonic

import sqlite3, os, re
DB=os.environ.get('BILLIONAIRE_DB',str(Path(__file__).with_name('rankings.sqlite3')))
BASIC=('50','poll','friend','expert')
from contextlib import contextmanager
store = None  # Render sets this to MongoStore. Local development uses SQLite.
SCHEMA = """
    CREATE TABLE IF NOT EXISTS totals(player TEXT PRIMARY KEY,alias TEXT UNIQUE,points BIGINT DEFAULT 0);
    CREATE TABLE IF NOT EXISTS names(player TEXT PRIMARY KEY,nickname TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS receipts(match TEXT PRIMARY KEY);
    CREATE TABLE IF NOT EXISTS consumed(ticket TEXT PRIMARY KEY);
"""

@contextmanager
def database():
    db = sqlite3.connect(DB)
    try:
        db.executescript(SCHEMA)
        with db:
            yield db
    finally:
        db.close()

def identity(d):
    key=d.get('player')
    return key if isinstance(key,str) and re.fullmatch('[a-f0-9]{48}',key) else None

def sync_name(d):
    key=identity(d)
    raw=d.get('playerName')
    if not key or not isinstance(raw,str):return
    name=''.join(c for c in raw if c.isprintable()).strip()[:40] or 'Player'
    if store is not None:
        store.rename(key,name)
        return name
    with database() as db:
        db.execute('INSERT INTO names VALUES (?,?) ON CONFLICT(player) DO UPDATE SET nickname=excluded.nickname WHERE names.nickname<>excluded.nickname',(key,name))
    return name

def record(m,w):
    keys=[players[p].get('player') if p else None for p in m['ids']]
    if not any(keys): return
    if store is not None:
        return store.record(m['id'],keys,w,sum(m['scores']))
    with database() as db:
        if not db.execute('INSERT INTO receipts VALUES (?) ON CONFLICT DO NOTHING',(m['id'],)).rowcount:return
        for i,key in enumerate(keys):
            if key:
                db.execute('INSERT INTO totals(player,alias) VALUES (?,?) ON CONFLICT DO NOTHING',(key,'Player '+secrets.token_hex(4).upper()))
                if i==w:db.execute('UPDATE totals SET points=points+? WHERE player=?',(sum(m['scores']),key))

def leaderboard(d):
    key=identity(d)
    if store is not None:
        return store.leaderboard(key)
    with database() as db:
        rows=db.execute("""SELECT COALESCE(names.nickname,'Player'),points,totals.player = ?,
          rank() OVER (ORDER BY points DESC) FROM totals LEFT JOIN names USING(player)
          ORDER BY points DESC,alias""",(key,))
        top=[];me=None
        for name,points,mine,rank in rows:
            row=dict(name=name,points=points,mine=bool(mine),rank=rank)
            if mine:me=row
            if len(top)<100:top.append(row)
        return dict(top=top,me=me)

def equip(m,k,d):
    tickets=d.get('tickets')
    if not isinstance(tickets,dict) or not tickets:return
    if store is not None:
        for kind in ('steal','dip'):
            t=tickets.get(kind)
            if isinstance(t,str) and re.fullmatch('[a-f0-9]{48}',t) and store.consume(m['id'],k,kind,t):
                m['stock'][k][kind]=1
        return
    with database() as db:
        for kind in ('steal','dip'):
            t=tickets.get(kind)
            if isinstance(t,str) and re.fullmatch('[a-f0-9]{48}',t) and db.execute('INSERT INTO consumed VALUES (?) ON CONFLICT DO NOTHING',(t,)).rowcount:
                m['stock'][k][kind]=1

def create(a,b=None):
    qs=[]
    for row in random.choice(SETS):
        opts=row[1:]; random.shuffle(opts); qs.append((row[0],opts,opts.index(row[1])))
    mid=secrets.token_hex(16); m=dict(id=mid,ids=[a,b],qs=qs,i=0,scores=[0,0],correct_counts=[0,0],used=[set(),set()],hidden=[[],[]],ready=[False,b is None],phase='intro',deadline=now()+90,winner=None,last=None,bot_at=0,bot_correct=False)
    m.update(rounds=[],stock=[dict.fromkeys(BASIC,1) for _ in range(2)],dip=[0,0],lost=[None,None])
    matches[mid]=m
    for p in (a,b):
        if p: players[p]['match']=mid
    return m

def finish(m,w,reason):
    if m['phase']=='finished':return
    record(m,w)
    m.update(phase='finished',winner=w,reason=reason,deadline=now()+3600)

def start(m):
    m.update(dip=[0,0],phase='question',deadline=now()+45,hidden=[[],[]],bot_at=now()+random.uniform(6,18),bot_correct=random.random()<.5)

def resolve(m,who,correct):
    recipient=None if who is None else who if correct else 1-who
    if who is not None and correct: m['correct_counts'][who]+=1
    if recipient is not None: m['scores'][recipient]+=MONEY[m['i']]
    m['last']=dict(index=m['i'],correct=m['qs'][m['i']][2],recipient=recipient,answered=who,was_correct=correct)
    m['rounds'].append(m['last'])
    m.update(phase='reveal',deadline=now()+2.5)

def tick(m):
    t=now()
    if m['phase']=='finished': return
    for i,p in enumerate(m['ids']):
        if p and t-players[p]['seen']>20:
            finish(m,1-i if m['ids'][1-i] else None,'opponent disconnected'); return
    if m['phase']=='intro':
        if all(m['ready']): start(m)
        elif t>=m['deadline']: finish(m,None,'intro timeout')
    elif m['phase']=='question':
        if t>=m['deadline']: resolve(m,None,None)
        elif m['ids'][1] is None and t>=m['bot_at']: resolve(m,1,m['bot_correct'])
    elif m['phase']=='reveal' and t>=m['deadline']:
        m['i']+=1
        if m['i']==15:
            a,b=m['scores']; finish(m,0 if m['ids'][1] is None or a>b else 1 if b>a else None,'completed')
        else: start(m)

def view(m,p):
    k=m['ids'].index(p); i=m['i']; phase=m['phase']; q=m['qs'][min(i,14)]
    out=dict(opponentName=players.get(m['ids'][1-k],{}).get('name'),stock=m['stock'][k],dip=m['dip'][k],lost=m['lost'][k],targets=[t for t in BASIC if m['stock'][1-k][t]] if m['stock'][k].get('steal') else [],id=m['id'],phase=phase,index=i,correctCount=m["correct_counts"][k],question=q[0],options=q[1],scores=[m['scores'][k],m['scores'][1-k]],bot=m['ids'][1] is None,remaining=max(0,int(m['deadline']-now()+.999)),used=list(m['used'][k]),hidden=m['hidden'][k],last=m['last'],seat=k,result=('win' if m['winner']==k else 'draw' if m['winner'] is None else 'loss') if phase=='finished' else None,payout=sum(m['scores']) if phase=='finished' and m['winner']==k else 0,reason=m.get('reason'))

    if phase=='finished':
        out['rounds']=[]
        for event in m['rounds']:
            idx=event['index']
            question,options,correct=m['qs'][idx]
            who=event['answered']
            reason='Time expired' if who is None else ('You' if who==k else 'Opponent')+(' answered correctly' if event['was_correct'] else ' missed')
            side='none' if event['recipient'] is None else 'you' if event['recipient']==k else 'rival'
            out['rounds'].append(dict(i=idx,q=question,answer=options[correct],amount=MONEY[idx],side=side,reason=reason))
    return out

def handle(d):
    action=d.get('action'); p=d.get('token')
    if action=='wake':return {'ok':True}
    if action in ('join','leaderboard','rename'):name=sync_name(d)
    if action=='rename':return dict(ok=bool(name))
    if action=='leaderboard':return leaderboard(d)
    if action=='join':
        # Retain results for reconnecting clients, then free inactive matches.
        for mid,old in list(matches.items()):
            if all(not t or now()-players[t]['seen']>3600 for t in old['ids']):
                for t in old['ids']:
                    if t:players.pop(t,None)
                del matches[mid]
        for key,entry in list(players.items()):
            if not entry['match'] and now()-entry['seen']>60: del players[key]
        p=secrets.token_urlsafe(32)
        players[p]=dict(player=identity(d),name=name,join=now(),seen=now(),match=None,active=not d.get('confirm'))
        return {'token':p}
    if not isinstance(p,str) or p not in players: raise ValueError('Unknown session')
    r=players[p]; r['seen']=now()
    if not r['match']:
        if action=='quit': del players[p]; return {'phase':'cancelled'}
        r['active']=True
        if now()-r['join']>=15 or action=='fallback':
            create(p)
            return view(matches[r['match']],p)
        other=next((x for x,v in players.items() if x!=p and (not r['player'] or r['player']!=v['player']) and v['active'] and not v['match'] and now()-v['seen']<5 and now()-v['join']<15),None)
        if other: create(other,p)
        else: return {'phase':'waiting','remaining':max(0,15-int(now()-r['join']))}
    m=matches[r['match']]; k=m['ids'].index(p); tick(m)
    if action=='quit' and m['phase']!='finished': finish(m,1-k if m['ids'][1-k] else None,'opponent quit')
    if action=='ready' and m['phase']=='intro':  
        if not m['ready'][k]:equip(m,k,d)
        m['ready'][k]=True; tick(m)
    if action=='answer' and m['phase']=='question' and d.get('index')==m['i']:
        a=d.get('choice');
        if type(a) is int and 0<=a<4 and a not in m['hidden'][k]:
            correct=a==m['qs'][m['i']][2]
            if not correct and m['dip'][k]==1:
                m['hidden'][k].append(a)
                m['dip'][k]=2
            else: resolve(m,k,correct)
    advice=None
    if action=='life' and m['phase']=='question' and d.get('index')==m['i']:
        kind=d.get('kind'); used=m['used'][k]; ci=m['qs'][m['i']][2]; wrong=[x for x in range(4) if x!=ci and x not in m['hidden'][k]]; random.shuffle(wrong)
        stock=m['stock'][k]; rival=m['stock'][1-k];target=d.get('target')
        if kind=='dip' and stock.get('dip'):
            stock[kind]=0;m['dip'][k]=1
        elif kind=='steal' and stock.get('steal') and target in BASIC and rival[target]:
            stock[kind]=0;rival[target]-=1;stock[target]+=1
            m['lost'][1-k]=target
            if not rival[target]:m['used'][1-k].add(target)
            used.discard(target)
        elif kind in BASIC and stock[kind] and (kind!='50' or len(wrong)>=2):
            stock[kind]-=1
            if not stock[kind]:used.add(kind)
            if kind=='50': m['hidden'][k].extend(wrong[:2])
            elif kind=='poll':
                pct=[0]*4; pct[ci]=random.randint(55,85) if wrong else 100; left=100-pct[ci]
                for j,x in enumerate(wrong): pct[x]=left if j==len(wrong)-1 else random.randint(0,left); left-=pct[x]
                advice=dict(percent=pct)
            elif kind=='expert': advice=dict(text='Daredevil: I suggest option '+ 'ABCD'[ci]+'.')
            else:
                v=random.random() if wrong else 0; text='CR7: I think it is option '+ 'ABCD'[ci]+'.' if v<.5 else 'CR7: I would rule out '+', '.join('ABCD'[x] for x in wrong[:2])+'.' if v<.6 and len(wrong)>=2 else 'CR7: I would rule out '+ 'ABCD'[wrong[0]]+'.' if v<.65 else 'CR7: I do not know.' if v<.9 else 'CR7: My guess is '+ 'ABCD'[wrong[0]]+'.'; advice=dict(text=text)
    out=view(m,p)
    if advice: out['advice']=advice
    return out

class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw): super().__init__(*a,directory=str(ROOT),**kw)
    def end_headers(self):
        origin=self.headers.get('Origin','')
        if origin in ('https://appassets.androidplatform.net','null',getattr(self.server,'web_origin',None)): self.send_header('Access-Control-Allow-Origin',origin)
        self.send_header('Cache-Control','no-store'); super().end_headers()
    def do_OPTIONS(self):
        self.send_response(204); self.send_header('Access-Control-Allow-Methods','POST, OPTIONS'); self.send_header('Access-Control-Allow-Headers','Content-Type'); self.end_headers()
    def do_POST(self):
        if self.path!='/api/multiplayer': self.send_error(404); return
        try:
            n=int(self.headers.get('Content-Length','0'))
            if not 0<n<=4096: raise ValueError('Invalid request')
            d=json.loads(self.rfile.read(n))
            with lock: out=handle(d)
            status=200
        except (ValueError,TypeError,KeyError,AttributeError): out={'error':'Invalid or expired session'}; status=400
        data=json.dumps(out).encode(); self.send_response(status); self.send_header('Content-Type','application/json'); self.send_header('Content-Length',str(len(data))); self.end_headers(); self.wfile.write(data)

if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser(); parser.add_argument('--web-origin',help='Optional exact HTTPS origin for a separately hosted web app'); parser.add_argument('--port',type=int,default=8004); args=parser.parse_args()
    http=ThreadingHTTPServer(('127.0.0.1',args.port),Handler)
    http.web_origin=args.web_origin
    http.serve_forever()
