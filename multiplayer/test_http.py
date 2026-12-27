"""Exercise the actual JSON endpoints and packaged pages on a temporary server."""
import json
import tempfile
import threading
import unittest
from urllib.request import urlopen, Request
import server as s

class QuietHandler(s.Handler):
    def log_message(self, *args):
        pass

class WebMatch(unittest.TestCase):
    def test_web_match(self):
        temp=tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.addCleanup(setattr,s,'DB',s.DB)
        s.DB=temp.name+'/rankings.db'
        s.players.clear()
        s.matches.clear()
        http=s.ThreadingHTTPServer(('127.0.0.1',0),QuietHandler)
        self.addCleanup(http.server_close)
        self.addCleanup(http.shutdown)
        threading.Thread(target=http.serve_forever,daemon=True).start()
        base='http://127.0.0.1:'+str(http.server_port)
        def call(action,token=None,**extra):
            body=json.dumps(dict(action=action,token=token,**extra)).encode()
            request=Request(base+'/api/multiplayer',data=body,headers={'Content-Type':'application/json'})
            with urlopen(request,timeout=4) as r:
                return json.load(r)
        for asset in ['online.html','ranks.html','vault.html','ladder.html','spotlight.js','spotlight.css','media/cup.svg','media/stage.svg']:
            with urlopen(base+'/'+asset,timeout=4) as r:
                self.assertEqual(r.status,200)
                if asset.endswith('.svg'):self.assertEqual(r.headers.get_content_type(),'image/svg+xml')
        a,b=[call('join',player=key*48,playerName=name,confirm=True)['token'] for key,name in [('a','Blue'),('b','Gold')]]
        self.assertEqual(call('status',a)['phase'],'waiting')
        self.assertEqual(call('status',b)['opponentName'],'Blue')
        self.assertEqual(call('ready',a)['opponentName'],'Gold')
        x=call('ready',b)
        self.assertEqual(x['options'],call('status',a)['options'])
        correct=s.matches[x['id']]['qs'][0][2]
        call('answer',b,choice=correct,index=0)
        self.assertEqual(call('quit',a)['payout'],0)
        finished=call('status',b)
        self.assertEqual(finished['payout'],1000)
        self.assertEqual(finished['rounds'][0]['side'],'you')
        self.assertEqual(call('leaderboard',player='b'*48)['me']['name'],'Gold')
        call('rename',player='b'*48,playerName='Sun')
        self.assertEqual(call('leaderboard',player='b'*48)['me'],dict(rank=1,name='Sun',points=1000,mine=True))
