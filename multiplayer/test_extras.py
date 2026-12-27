import unittest, tempfile,server as s
class Extras(unittest.TestCase):
 def setUp(self):
  temp=tempfile.TemporaryDirectory();self.addCleanup(temp.cleanup)
  self.addCleanup(setattr,s,'DB',s.DB);s.DB=temp.name+'/test.db'
  s.players.clear();s.matches.clear()
 def open(self):
  self.a,self.b=[s.handle(dict(action='join',player=i*48))['token'] for i in 'ab']
  self.call(self.a,'status')
  self.call(self.a,'ready',tickets={'dip':'1'*48,'steal':'2'*48})
  self.call(self.b,'ready')
  self.m=s.matches[s.players[self.a]['match']]
 def call(self,t,action,**kw):return s.handle(dict(token=t,action=action,index=0,**kw))
 def test_transfer(self):
  self.open()
  def life(t,k,**kw):return self.call(t,'life',kind=k,**kw)
  self.assertIn('advice',life(self.a,'expert'))
  self.assertEqual(life(self.a,'steal',target='expert')['stock']['expert'],1)
  self.assertNotIn('advice',life(self.b,'expert'))
  self.assertIn('advice',life(self.a,'expert'))
  self.assertNotIn('advice',life(self.a,'expert'))
  self.assertEqual(life(self.a,'steal',target='poll')['stock']['poll'],1)
 def test_dip_and_rank(self):
  self.open();c=self.m['qs'][0][2]
  self.call(self.a,'life',kind='dip')
  x=self.call(self.a,'answer',choice=(c+1)%4)
  self.assertEqual(x['scores'],[0,0]);self.assertEqual(x['dip'],2)
  self.assertEqual(self.call(self.a,'answer',choice=c)['scores'],[1000,0])
  self.call(self.b,'quit');self.call(self.b,'quit')
  s.players.clear();s.matches.clear()
  self.open()
  self.assertNotIn('dip',self.call(self.a,'status')['stock'])
  self.call(self.a,'answer',choice=self.m['qs'][0][2]);self.call(self.b,'quit')
  r=s.handle(dict(action='leaderboard',player='a'*48))
  self.assertEqual(r['me']['points'],2000);self.assertEqual(r['me']['rank'],1)
  self.assertEqual(len(r['top']),2)
 def test_second_miss(self):
  self.open();c=self.m['qs'][0][2];self.call(self.a,'life',kind='dip')
  for i in [1,2]:x=self.call(self.a,'answer',choice=(c+i)%4)
  self.assertEqual(x['scores'],[0,1000])
 def test_saved_names_keep_distinct_totals(self):
  self.open()
  self.call(self.a,'answer',choice=self.m['qs'][0][2])
  self.call(self.b,'quit')
  a,b='a'*48,'b'*48
  s.handle(dict(action='rename',player=b,playerName='Tanay'))
  board=s.handle(dict(action='leaderboard',player=a,playerName=' Tanay '))
  self.assertEqual([(r['name'],r['points']) for r in board['top']],[('Tanay',1000),('Tanay',0)])
  s.handle(dict(action='rename',player=a,playerName='New name'))
  board=s.handle(dict(action='leaderboard',player=a))
  self.assertEqual(board['me'],dict(name='New name',points=1000,mine=True,rank=1))
  self.assertNotIn(a,str(board))
 def test_complete_recap(self):
  self.open()
  for index in range(15):
   choice=self.m['qs'][index][2]
   player=self.a if index%2==0 else self.b
   s.handle(dict(action='answer',token=player,index=index,choice=choice))
   self.m['deadline']=s.now()-1
   self.call(self.a,'status')
  a=self.call(self.a,'status')
  b=self.call(self.b,'status')
  self.assertEqual(a['payout'],sum(s.MONEY))
  self.assertEqual(b['payout'],0)
  self.assertEqual(a['correctCount'],8)
  self.assertEqual(len(a['rounds']),15)
  self.assertEqual([r['side'] for r in b['rounds']],['rival','you']*7+['rival'])
  for i,r in enumerate(a['rounds']):
   q,opts,ci=self.m['qs'][i]
   self.assertEqual((r['q'],r['answer'],r['amount']),(q,opts[ci],s.MONEY[i]))
 def test_poll_after_second_chance(self):
  self.open()
  self.call(self.a,'life',kind='50')
  self.call(self.a,'life',kind='dip')
  correct=self.m['qs'][0][2]
  wrong=next(i for i in range(4) if i!=correct and i not in self.call(self.a,'status')['hidden'])
  self.call(self.a,'answer',choice=wrong)
  poll=self.call(self.a,'life',kind='poll')
  self.assertEqual(poll['advice']['percent'][correct],100)
  self.assertIn('text',self.call(self.a,'life',kind='friend')['advice'])
