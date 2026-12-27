import unittest
import server as s
class MatchTests(unittest.TestCase):
 def setUp(self): s.players.clear();s.matches.clear()
 def call(self,p,action='status',**kwargs): return s.handle(dict(token=p,action=action,**kwargs))
 def join(self): return s.handle({'action':'join'})['token']
 def pair(self):
  a,b=self.join(),self.join(); x=self.call(a);y=self.call(b); self.assertEqual(x['id'],y['id']);self.call(a,'ready');self.call(b,'ready');return a,b,s.matches[x['id']]
 def test_cancel(self):
  a=self.join();self.assertEqual(self.call(a)['phase'],'waiting')
  self.assertEqual(self.call(a,'quit')['phase'],'cancelled')
  self.assertNotIn(a,s.players)
  self.assertEqual(self.call(self.join())['phase'],'waiting')
 def test_unconfirmed_join(self):
  a=s.handle({'action':'join','confirm':True})['token']
  b=self.join();self.assertEqual(self.call(b)['phase'],'waiting')
  self.assertEqual(self.call(a)['phase'],'intro')
 def test_boundary(self):
  a=self.join();s.players[a]['join']-=14.5
  self.assertEqual(self.call(a)['phase'],'waiting')
  s.players[a]['join']-=0.51
  self.assertTrue(self.call(a)['bot'])
 def test_race(self):
  a,b,m=self.pair();x=self.call(a);y=self.call(b);self.assertEqual(x['options'],y['options']);self.assertEqual(x['question'],y['question']);c=m['qs'][0][2];self.call(a,'answer',index=0,choice=c);self.call(b,'answer',index=0,choice=c);self.assertEqual(self.call(a)['scores'],[1000,0]);m['deadline']=s.now()-1;self.call(a);c=m['qs'][1][2];self.call(a,'answer',index=1,choice=(c+1)%4);self.assertEqual(self.call(b)['scores'],[5000,1000]);self.call(a,'quit');self.assertEqual(self.call(b)['payout'],6000);self.assertEqual(self.call(a)['payout'],0)
 def test_personal_count(self):
  a,b,m=self.pair()
  self.call(a,'answer',index=0,choice=m['qs'][0][2])
  self.call(b,'answer',index=0,choice=m['qs'][0][2])
  m['deadline']=s.now()-1; self.call(a)
  self.call(a,'answer',index=1,choice=(m['qs'][1][2]+1)%4)
  self.assertEqual(self.call(b)['scores'][0],5000)
  self.assertEqual(self.call(b)['correctCount'],0)
  self.call(b,'quit')
  self.assertEqual(self.call(a)['correctCount'],1)
 def test_private(self):
  a,b,m=self.pair();x=self.call(a,'life',index=0,kind='50');self.assertEqual(len(x['hidden']),2);self.assertEqual(self.call(b)['hidden'],[]);self.assertEqual(self.call(b)['used'],[])
 def test_bot(self):
  a=self.join();s.players[a]['join']-=15.01;x=self.call(a);self.assertTrue(x['bot']);self.call(a,'ready');m=s.matches[x['id']];m.update(i=14,phase='reveal',deadline=s.now()-1,scores=[0,100]);x=self.call(a);self.assertEqual(x['result'],'win');self.assertEqual(x['payout'],100)
 def test_disconnect(self):
  a,b,m=self.pair();s.players[a]['seen']-=21;self.assertEqual(self.call(b)['result'],'win')
 def test_tie(self):
  a,b,m=self.pair();m.update(i=14,phase='reveal',deadline=s.now()-1,scores=[100,100]);self.assertEqual(self.call(a)['result'],'draw');self.assertEqual(self.call(b)['payout'],0)
if __name__=='__main__': unittest.main()
