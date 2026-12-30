import {experimental} from '../src/edition.js'
import assert from 'node:assert/strict'
import {simulateRoom,test} from '../src/ohmygame/testing.js'
import rules from './rules'
import {roles} from '../src/data.js'

function lobby(){
  return simulateRoom(rules,{players:['captain','reporter'],seed:230})
}

test('only the owner starts, max 6 seats, role conflicts resolve by seat order',()=>{
  const r=lobby().join('d').join('e').join('f').join('g')
  assert.throws(()=>r.join('h'))
  assert.throws(()=>r.start('reporter'))
  r.start()
  for(const who of [...r.players].reverse()){
    r.action(who,{type:'seat',role:5,betrayal:who!=='captain'})
  }
  r.tick()
  assert.deepEqual(r.game!.roles,[5,0,1,2,3,4])
  assert.equal(r.game!.betrayal,false)
  assert.deepEqual(r.view('captain'),r.view('reporter'))
})

test('invalid actions, missing seat timeout and disconnect takeover',()=>{
  const r=lobby().start()
  for(const a of [{type:'seat',role:-1},{type:'move',to:'constructor'},
      {type:'aid',who:6},{type:'use',item:null},{type:'reset'}]){
    assert.throws(()=>r.action('captain',a))
  }
  r.action('captain',{type:'seat',role:3}).advance(3100)
  assert.deepEqual(r.game!.roles,[3,1])
  r.leave('reporter').tick()
  assert.equal((r.game!.match as any).players[1].bot,true)
  r.join('reporter').tick()
  assert.equal((r.game!.match as any).players[1].bot,false)
})

test('identical actions and seed converge across browsers',()=>{
  function run(){
    const r=lobby().start()
    r.action('reporter',{type:'seat',role:1}).action('captain',{type:'seat',role:0}).tick()
    r.action('captain',{type:'investigate'}).action('reporter',{type:'investigate'}).tick()
    r.action('reporter',{type:'assist',who:0}).tick()
    for(const type of ['reroll','confirm','supply','rest','fight','task','escort','summon','close','betray','pact','ready']){
      r.action('captain',{type}).tick()
    }
    r.action('reporter',{type:'move',to:'sf'}).action('captain',{type:'use',item:'无效道具'}).tick()
    return r.advance(100000).game
  }
  assert.deepEqual(run(),run())
})

test('an idle game expires and a restart clears the previous result',()=>{
  const r=lobby().start().advance(1300000)
  assert.equal(r.phase,'finished')
  assert.deepEqual(r.winners,[])
  // The simulation accepts input into its queue even between rounds.
  // No queued action can change the finished match.
  const result=JSON.stringify(r.game)
  r.action('reporter',{type:'ready'}).tick()
  assert.equal(JSON.stringify(r.game),result)
  r.restart()
  assert.equal(r.game!.match,null)
  assert.deepEqual(r.game!.roles,[-1,-1])
})

test('team and adversary victory attribution',()=>{
  for(const [win,hereticWin,expected] of [[true,false,['a','b']],[false,true,['c']]]){
    const result=rules.endIf!({seats:['a','b','c'],match:{players:[{},{},{traitor:true}],end:'end',win,hereticWin}} as any,{} as any)
    assert.deepEqual(result!.winners,expected)
  }
})

test('owner fill creates permanent bots after humans and preserves human-only rivalry minimum',()=>{
  const r=lobby().start()
  r.action('captain',{type:'seat',role:1,fill:4,betrayal:true})
   .action('reporter',{type:'seat',role:0,fill:3}).tick()
  assert.deepEqual(r.game!.match!.players.map(p=>p.role),[1,0,5,2])
  r.advance(4000)
  assert.deepEqual(r.game!.match!.players.map(p=>p.bot),[false,false,true,true])
  assert.ok(r.game!.match!.players.slice(2).some(p=>p.roll||p.busy||p.cool))
  assert.equal(r.game!.match!.betrayal,false)
  assert.deepEqual(r.view('captain'),r.view('reporter'))
})
test('only owner can add bots and humans keep seats',()=>{
  const r=lobby().join('c').start()
  r.action('captain',{type:'seat',role:1,fill:3})
   .action('reporter',{type:'seat',role:0,fill:4})
   .action('c',{type:'seat',role:2}).tick()
  assert.deepEqual(r.game!.match!.players.map(p=>p.bot),[false,false,false])
})

test('owner sets idle rules, remote aid rejected and rolls expire',()=>{
 const r=lobby().start()
 r.action('captain',{type:'seat',role:0,idle:{poolCap:3,perActionCap:8}})
  .action('reporter',{type:'seat',role:1,idle:{poolCap:30}}).tick()
 r.advance(8000)
 assert.equal(r.game!.match!.idle.perActionCap,3)
 assert.equal(r.game!.match!.players[0].pool,3)
 r.action('captain',{type:'investigate'}).tick()
 assert.throws(()=>r.action('reporter',{type:'aid',who:0}))
 r.action('reporter',{type:'assist',who:0}).tick()
 assert.equal(r.game!.match!.players[1].clues,2)
 r.advance(12000)
 assert.equal(r.game!.match!.players[0].roll,null)
 assert.deepEqual(r.view('captain'),r.view('reporter'))
})

test('only owner sets the difficulty and late seat requests cannot change it',()=>{
 for(const difficulty of [0,1,2,8]){
  const r=lobby().start()
  r.action('captain',{type:'seat',role:0,difficulty})
   .action('reporter',{type:'seat',role:1,difficulty:difficulty===0?2:0}).tick()
  r.action('captain',{type:'seat',role:0,difficulty:difficulty===0?2:0}).tick()
  assert.equal(r.game!.match!.difficulty,difficulty===8?1:difficulty)
  assert.deepEqual(r.view('captain'),r.view('reporter'))
 }
})

test('two humans can fill to five or six distinct seats, including support targets',()=>{
  for(const size of [5,6]){
    const r=lobby().start()
    r.action('captain',{type:'seat',role:5,fill:size})
     .action('reporter',{type:'seat',role:3}).tick()
    const s=r.game!.match!
    assert.equal(s.players.length,size)
    assert.equal(new Set(s.players.map(p=>p.role)).size,size)
    assert.equal(new Set(s.players.map(p=>p.city)).size,size)
    assert.equal(s.players.filter(p=>p.bot).length,size-2)
    r.action('captain',{type:'rescue',who:size-1}).tick()
    assert.deepEqual(r.view('captain'),r.view('reporter'))
  }
})



test('only one investigator can claim each duty per cast',()=>{
 const r=lobby().start()
 r.action('captain',{type:'seat',role:0}).action('reporter',{type:'seat',role:1}).tick()
 const room=r.game!,s=room.match!
 Object.assign(s,{arc:1,progress:[0,1,2,3],targets:['mumbai']})
 for(const p of s.players)p.city='mumbai'
 s.sites.mumbai.enemy=0
 const connected=['captain','reporter']
 const commands=connected.map(playerId=>({playerId,action:rules.action!({type:'focus',item:'0'},playerId)}))
 rules.tick(room,{connected} as any,{},0.1,commands)
 assert.equal(s.players.filter(p=>p.cool>0).length,1)
 assert.deepEqual((s as any).prepared,{focus:0})
})

test('simultaneous sea jobs preserve the selected card over the network',()=>{
 const r=lobby().start()
 r.action('captain',{type:'seat',role:0}).action('reporter',{type:'seat',role:1}).tick()
 const room=r.game!,s=room.match!
 Object.assign(s,{arc:0,progress:[0,1,2,3],targets:['hawaii']})
 s.players[0].city='hawaii'
 s.players[1].city='sydney'
 s.sites.hawaii.enemy=s.sites.sydney.enemy=0
 const connected=['captain','reporter']
 const commands=connected.map((playerId,i)=>({playerId,action:rules.action!({type:'task',item:i?'seaMail':'seaSteam'},playerId)}))
 rules.tick(room,{connected} as any,{},0.1,commands)
 assert.deepEqual(s.players.map(p=>p.roll?.card),['seaSteam','seaMail'])
})

test('automatic local cooperation without consuming ally time',()=>{
 const r=lobby().start()
 r.action('captain',{type:'seat',role:0}).action('reporter',{type:'seat',role:1}).tick()
 r.action('captain',{type:'move',to:'london'}).advance(8200)
 r.action('reporter',{type:'investigate'}).tick()
 const roll=r.game!.match!.players[1].roll!
 const expected=roles[1].stats[['学识','影响','观察','力量','意志'].indexOf(roll.stat)]+1
 assert.equal(roll.bonus,1)
 assert.equal(r.game!.match!.players[1].roll!.dice.length,expected)
 r.action('captain',{type:'assist',who:1}).tick()
 const [a,b]=r.game!.match!.players
 assert.equal(a.clues,2)
 assert.equal(a.cool,0)
 assert.equal(b.roll!.dice.length,expected)
 r.action('captain',{type:'assist',who:1}).tick()
 assert.equal(r.game!.match!.players[1].roll!.dice.length,expected)
 assert.deepEqual(r.view('captain'),r.view('reporter'))
})

test('fear and strength commands remain separate across network ticks',()=>{
 const r=lobby().start()
 r.action('captain',{type:'seat',role:0}).action('reporter',{type:'seat',role:1}).tick()
 const room=r.game!,s=room.match!,p=s.players[0]
 Object.assign(s.sites[p.city],{enemy:2,foe:'seafoe'})
 const send=(type:string,phase?:string)=>{
   const action=rules.action!({type,phase},'captain')
   rules.tick(room,{connected:['captain','reporter']} as any,{},0.1,[{playerId:'captain',action}])
 }
 send('fight')
 assert.equal(p.roll?.phase,'fear')
 p.roll!.dice.fill(1)
 send('reroll','fear')
 send('confirm','fear')
 assert.equal(p.roll?.phase,'strength')
 p.roll!.dice.fill(1)
 send('reroll','fear')
 assert.equal(p.clues,1)
 send('reroll','strength')
 assert.equal(p.clues,0)
 send('confirm','strength')
 assert.equal(p.roll,null)
})

test('express travel validates the pass and charges once on the server',()=>{
 const r=lobby().start()
 r.action('captain',{type:'seat',role:0}).action('reporter',{type:'seat',role:1}).tick()
 assert.throws(()=>r.action('reporter',{type:'move',item:'medkit',to:'sf'}))
 r.action('reporter',{type:'move',item:'ticket',to:'sf'}).tick()
 const p=r.game!.match!.players[1]
 assert.equal(p.busy?.total,6)
 assert.equal(p.items.includes('ticket'),false)
 assert.deepEqual(r.view('captain'),r.view('reporter'))
})

test('room creation enforces the edition even for a custom seat request',()=>{
  for(const mode of [1,2]){
    const r=lobby().start()
    const request=()=>r.action('captain',{type:'seat',role:0,mode})
    if(!experimental){
      assert.throws(request)
      for(const type of ['guard','build','equip'])assert.throws(()=>r.action('captain',{type,item:'W1',to:'london'}))
      r.action('captain',{type:'seat',role:0})
    }else request()
    r.action('reporter',{type:'seat',role:1}).tick()
    assert.equal(r.game!.mode,experimental?mode:0)
    assert.equal(!!(r.game!.match as any).players[0].kit,experimental)
  }
})

test('only the first seat to start investigating can claim a city this crisis',()=>{
 const r=lobby().start()
 r.action('captain',{type:'seat',role:0}).action('reporter',{type:'seat',role:1}).tick()
 r.action('captain',{type:'move',to:'london'}).advance(8200)
 r.action('reporter',{type:'investigate'}).action('captain',{type:'investigate'}).tick()
 const s=r.game!.match!
 assert.equal(s.players.filter(p=>p.roll?.type==='investigate').length,1)
 assert.equal(s.sites.london.checked,s.round)
 assert.deepEqual(r.view('captain'),r.view('reporter'))
})
