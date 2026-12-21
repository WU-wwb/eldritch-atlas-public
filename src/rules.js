import gates from '../design/build/gates.json' with {type:'json'}
import {durations,hours,reaction,idleRules,durationFor,preview} from './pace.js'
import { cities, links, roles, arcs, difficulties, difficultyId } from './data.js'

export const items = {
  medkit: {name:'急救箱', desc:'恢复 3 点体力，体力归零时自动使用一份'},
  tonic: {name:'镇静剂', desc:'恢复 3 点理智，理智归零时自动使用一份'},
  ticket: {name:'联程票', desc:'下次长途可多走两段，出发时自动使用'},
  charm: {name:'护符', desc:'检定未通过时，可将最左侧的失败骰改为 6'}
}
const skills = ['学识','影响','观察','力量','意志']
const names = ['船运记录','资金账册','门的符号']
// Each card carries its own lead. Neither terrain nor preview frequency affects the draw.
const leads=[['cargo','shipping','logbook'],['manifest','account','missing','donor'],['bearing','chart','stone']]
const cacheLead={pass:0,crate:1,sick:2}
function mix(x){
 x=Math.imul(x^(x>>>16),0x7feb352d)
 x=Math.imul(x^(x>>>15),0x846ca68b)
 return (x^(x>>>16))>>>0
}
function sample(s,stream){
 const index=s.draws[stream]++
 return mix(s.origin^mix(index+stream*0x1000000))/4294967296
}
function draw(s,stream,pool){
 return pool[Math.floor(sample(s,stream)*pool.length)]
}
const highlights=['logbook','donor','stone']
export const isHighlight=card=>highlights.includes(card)
const boundary=1e-5

// Deal before any preview. No gameplay RNG is consumed by reading a city.
function deal(s){
 const counts={...s.reads}, last=[...s.lastRead]
 const order=[...new Set([...s.players.map(p=>p.city),...ids])]
 for(const city of order){
   const key=mix(s.origin^mix(s.round*256+ids.indexOf(city)))
   const arc=s.arc!==null&&mix(key+2)%100<limits.focusChance?s.arc:key%3
   const locals=s.players.filter(p=>(p.busy?.to||p.city)===city)
   const pool=leads[arc].filter(id=>id!==last[arc])
   const novel=pool.filter(id=>!locals.some(p=>p.recent?.includes(id)))
   const choices=novel.length?novel:pool
   const min=Math.min(...choices.map(id=>counts[id]||0))
   const fresh=choices.filter(id=>(counts[id]||0)===min)
   const special=highlights[arc]
   const card=s.dry>=limits.dryLimit&&choices.includes(special)
     ?special:fresh[mix(key)%fresh.length]
   counts[card]=(counts[card]||0)+1
   last[arc]=card
   s.sites[city].lead={arc,card,need:mix(key+1)%2+1}
 }
}
function clue(s,city){
 if(s.live&&s.sites[city].lead)return s.sites[city].lead
 const key=mix(s.origin^mix(s.round*256+ids.indexOf(city)))
 const arc=key%3
 return {arc,card:leads[arc][mix(key)%leads[arc].length],need:mix(key+1)%2+1}
}
function record(s,city,type,arc,ok,logId=s.serial+1){
 if(s.arc!==null)return
 const weight={investigate:6,close:1,fight:0.5,supply:1}[type]
 s.evidence.push({logId,city,round:s.round,arc,ok,type,card:encounter(s,city,type),name:names[arc],points:ok?weight*2:weight})
}
const tasks = [
  [['sf','核验船运',2],['boston','比对档案',0],['sydney','确定航线',4],['hawaii','登陆拉莱耶',4],['hawaii','封印克苏鲁',0]],
  [['london','追查资金',1],['cairo','鉴定文物',0],['shanghai','追查货物',2],['mumbai','拆除祭坛',4],['mumbai','破坏仪式',0]],
  [['tokyo','解读符号',0],['cape','辨识征兆',2],['lima','异界侦察',4],['boston','标定入口',0],['london','稳定通道',0],['tokyo','封闭通道',4]]
]
const ids = Object.keys(cities)
const cityName = id => cities[id].name
const playerName = p => roles[p.role].name
const alive = p => p.hp>0 && p.san>0
const hits = dice => dice.filter(n=>n>=5).length
const rand = (s,n) => {
  s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0
  return Math.floor(s.seed/4294967296*n)
}
const pick = (s,pool) => pool[rand(s,pool.length)]
function log(s,text,kind='info'){
  s.logs.push({text,kind,round:s.round,at:Math.floor((s.round-1)*80+80-s.time),id:++s.serial})
  
}

const drawCard=(seed,i)=>['pass','crate','sick'][mix(seed^mix(i+9000))%3]
const starts=['sf','london','shanghai','rio','cape','sydney']
export function createGame(team,seed,botIndices=[],betrayal=false,live=false,tickDt=0,level=1,idle,modifiedBy=null){
  const difficulty=difficultyId(level)
  // Timed worlds advance 80/tickDt ticks per crisis; opening supply windows count from game start.
  const head=tickDt>0?Math.max(0,(80-Math.round(80/tickDt))*tickDt):0
  const s = {
    idle:idleRules(idle),modifiedBy,difficulty,origin:seed>>>0,draws:[0,0,0],seed:mix(seed), betrayal:!!betrayal && team.length>=3, tickDt:tickDt>0?tickDt:0, tick:0,
    players:team.map((role,i)=>({
      role,city:starts[i],hp:roles[role].hp,san:roles[role].san,
      autoSpend:true,pool:0,idleFraction:0,background:false,cool:0,ap:2,clues:live?difficulties[difficulty].clues:2,items:live?['ticket']:['medkit','charm','ticket'],busy:null,roll:null,ready:false,
      bot:botIndices.includes(i),used:[],traitor:false,obligation:false,aid:false
    })),
    caches:starts.slice(0,team.length).map((city,i)=>({city,left:Math.max(8,64+i*8-head),card:live?drawCard(seed,i):'crate'})),live,serial:0,round:1,time:80,doom:live?initialDoom(team.length,difficulty):10,last:14,arc:null,logs:[],targets:[],end:null,win:false,
    sites:Object.fromEntries(ids.map(id=>[id,{enemy:0,gate:false,checked:0}])),
    seal:0,debt:0,ritual:0,supported:false,pulseLeft:0,
    reads:{},lastRead:[],dry:0,
    evidence:[],progress:[],tries:[],botTime:3,locked:0,deliveries:0,received:[],shipment:null,seized:0,hereticWin:false
  }
  if(live)deal(s)
  const free=ids.filter(id=>!s.players.some(p=>p.city===id))
  const take=()=>free.splice(Math.floor(sample(s,0)*free.length),1)[0]
  const [gate,strong,weak]=live?[take(),take(),take()]:['sydney','cairo','boston']
  openGate(s,gate)
  s.sites[strong].enemy=2
  s.sites[weak].enemy=1
  log(s,cityName(gate)+'出现异界之门，危机时侵蚀末日刻度','danger')
  s.logs.at(-1).gateArt=s.sites[gate].gateCard
  log(s,cityName(strong)+'和'+cityName(weak)+'发现教徒踪迹。')
  return s
}

function activeTasks(s){
  if(s.arc===null)return []
  const all=tasks[s.arc].map(([city,label,skill],index)=>({city,label,skill,index})).filter(t=>!s.progress.includes(t.index))
  if(s.live&&s.awake)return all.filter(t=>t.index===tasks[s.arc].length-1)
  return all[0]?.index<3 ? all.filter(t=>t.index<3) : all.slice(0,1)
}

function refresh(s){
  s.targets=activeTasks(s).map(t=>t.city)
}

function taskNeed(s){
  if(!s.live)return isFinal(s)?2:1
  const size=s.players.length
  if(isFinal(s))return size>=6?limits.fullFloor:size>=3?limits.teamFloor:limits.pairFloor
  if(size===6&&s.progress.length>=3)return 4
  return size>=4?3:2
}

function taskPool(s,role,task,p){
  return Math.max(taskNeed(s),role.stats[task.skill]+(s.tries[task.index]||0))
}

function isFinal(s){
  return s.arc!==null && !s.progress.includes(tasks[s.arc].length-1)&&(s.live&&s.awake||s.progress.length===tasks[s.arc].length-1)
}

function openGate(s,city){
 const site=s.sites[city]
 let index=s.nextGate??s.origin%gates.length
 if(site.gateCard===gates[index].id)index=(index+1)%gates.length
 site.gate=true
 site.gateCard=gates[index].id
 s.nextGate=(index+1)%gates.length
}
export function supplyChance(s){
 const pressure=Object.values(s.sites).reduce((n,v)=>n+Number(!!v.enemy)+Number(!!v.gate),0)
 return Math.max(limits.supplyFloor,100-Math.max(0,pressure-limits.supplySafe)*limits.supplyPenalty)
}
export const limits={supplySafe:3,supplyPenalty:8,supplyFloor:20,supplyRetry:32,pairFloor:3,teamFloor:4,fullFloor:5,sealBase:6,sealStep:2,debtCost:2,rushed:100,sealInterval:14,sealBonus:2,debtCap:3,pulse:32,firstPulse:24,warning:16,pulseChance:65,grace:8,resist:8,resistCap:2,focusChance:65,dryLimit:3,ritualCap:2,
 awake:64,easyAwake:112,midDoom:11,goal2:7,goal3:9,goal4:12,goal5:13,goal6:16,
 odd2:1,odd3:3,odd4:3,odd5:4,odd6:4,even2:1,even3:2,even4:3,even5:4,even6:5,nightExtra:1}
export function initialDoom(n,d){
 return d===1&&(n===3||n===4)?limits.midDoom:10
}
export function baseGoal(n,d){
 return d===0?limits.sealBase+Math.max(0,n-2)*limits.sealStep:limits['goal'+Math.max(2,n)]
}
const stations=[
 ['sydney','校准航标','深潜者增援'],
 ['shanghai','截断祭品来源','仪式加深'],
 ['london','稳固外门','东京理智冲击']
]
export function goal(s){
 return baseGoal(s.players.length,s.live?s.difficulty:0)+s.debt+s.ritual
}
function relay(s){
 return s.live&&isFinal(s)&&(s.awake?s.waveState==='incoming':!s.supported)?stations[s.arc]:null
}
export function supportEvent(s,i){
 const station=relay(s)
 if(!station||s.end||s.players[i]?.traitor)return null
 const [city,action,pressure]=station
 const gain=Math.max(0,Math.min(s.awake?Number(s.resistGain<limits.resistCap):limits.sealBonus,goal(s)-s.seal-1))
 const card=encounter(s,city,'relay')
 const label=s.awake?'抵抗 · '+action:action
 const duration=s.awake?limits.resist:durations.relay
 const effect=(s.awake?'抵挡本波':'布防抵挡首波')+' · '+pressure+(gain?' · 终局 +'+gain:' · 不增加进度')
 return {city,label,card,gain,effect,duration}
}
export function pressureText(s){
 if(!s.awake)return s.supported?'已布防 · 可挡首波':'可提前布防'
 if(s.waveState==='end')return '期限内无后续冲击'
 if(!s.waveState)return hours(s.pulseLeft-limits.warning)+'后预报'
 return ({calm:'本轮平静',blocked:'本波已挡',incoming:stations[s.arc][2]+' · '+hours(s.pulseLeft)})[s.waveState]
}
function pulse(s,dt){
 if(!s.awake||!s.live||s.waveState==='end')return
 s.pulseLeft-=dt
 while(true){
   if(!s.waveState){
     if(s.waveAt+limits.grace>s.awakeDuration+boundary){s.waveState='end';return}
     if(s.pulseLeft>limits.warning+boundary)return
     const arrives=!s.wave||s.calm||mix(s.origin^mix(0x51000000+s.wave))%100<limits.pulseChance
     s.calm=!arrives
     s.waveState=!arrives?'calm':!s.wave&&s.supported?'blocked':'incoming'
     dispatch(s,'第 '+(s.wave+1)+' 波 · '+pressureText(s)+(s.waveState==='incoming'?' · '+cityName(stations[s.arc][0])+'可抵抗':''),s.waveState==='incoming'?'danger':'info')
     if(s.waveState==='blocked')s.logs.at(-1).autoBlocked=true
   }
   if(s.pulseLeft>boundary)return
   const hit=s.waveState==='incoming'
   s.waveState=null
   s.wave++
   s.waveAt+=limits.pulse
   s.pulseLeft+=limits.pulse
   if(!hit)continue
   const city=s.targets[0],site=s.sites[city]
   let text
   if(s.arc===0){
     site.enemy=Math.min(3,site.enemy+1)
     text='深潜者登岸 · 守敌韧性 '+site.enemy
   }else if(s.arc===1){
     s.ritual=Math.min(limits.ritualCap,s.ritual+1)
     text='祭品投入火中 · 仪式目标 '+goal(s)
   }else{
     const team=s.players.filter(p=>!p.busy&&p.city===city&&alive(p)&&!p.traitor)
     for(const p of team)p.san=Math.max(1,p.san-1)
     text='门内回响 · 在场 '+team.length+' 人受到理智冲击，最低保留 1'
   }
   dispatch(s,cityName(city)+' · '+text)
   Object.assign(s.logs.at(-1),{type:'pulse',city})
 }
}
const depots=['london','shanghai']
const transitHours=24
export function canSwitch(s,p){
  return s.betrayal&&s.arc===1&&p.obligation&&!p.traitor&&s.round===s.locked+1&&!s.players.some(q=>q.traitor)
}
export function destinations(s,i){
  if(!s.players[i].traitor){
    const event=supportEvent(s,i)
    return event?[...s.targets,event.city]:s.targets
  }
  if(s.deliveries>=2)return ['mumbai']
  return depots.filter(id=>!s.received.includes(id)&&id!==s.shipment?.from)
}
function dispatch(s,text,kind='danger'){
  log(s,text,kind)
  s.logs.at(-1).broadcast=true
}
function arrive(s){
  const {from,receipt}=s.shipment
  s.shipment=null
  s.received.push(from)
  s.deliveries=s.received.length
  s.logs.find(l=>l.id===receipt).followup='孟买已签收 · 送达 '+s.deliveries+'/2'
  dispatch(s,cityName(from)+'的货箱抵达孟买 · '+s.deliveries+'/2'+(s.deliveries===2?' · 教团可发动召唤':''))
}

export function objective(s,i){
  if(s.end)return {title:s.hereticWin?'教团胜利':s.win?'调查员胜利':'全员败北',text:s.end}
  if(s.arc===null)return {
    title:'追查异常',text:'调查各地异闻，拦截教徒，封闭异界之门。已发现 '+s.evidence.filter(e=>e.type==="investigate").length+' 份记录。'
  }
  if(s.players[i]?.traitor){
    const next=destinations(s,i).map(cityName).join('、')
    return {title:'教团 · 祭品 '+s.deliveries+'/2',text:s.deliveries===2?'前往孟买礼堂，完成召唤。':s.shipment?
      (next?'可先赶往'+next+'，待签收后发货。':'赶往孟买，待第二箱签收后召唤。'):'从'+next+'护送货箱，每地须送达一箱。'}
  }
  const todo=activeTasks(s)
  if(s.live&&isFinal(s)){
    const aux=supportEvent(s,i)
    return {title:todo[0].label+' · '+s.seal+'/'+goal(s),
      text:cityName(todo[0].city)+(s.sites[todo[0].city].enemy?' · 先清敌':s.lockUntil>s.tick+1e-6?' · '+hours(s.lockUntil-s.tick)+'后可发起':' · 可发起')+'。'+pressureText(s)+(aux?' · '+cityName(aux.city)+(aux.gain?' +'+aux.gain:''):'')+
        (s.players.some(p=>p.traitor)?' 祭品 '+s.deliveries+'/2':'')}
  }
  return {
    title:arcs[s.arc].name+' '+s.progress.length+'/'+tasks[s.arc].length,
    text:todo.map(t=>cityName(t.city)+' · '+t.label).join('，')+
      (isFinal(s)?'。终局需 '+taskNeed(s)+' 成功，同城可协查。':'')+
      (s.players.some(p=>p.traitor)?(s.deliveries===2?'。祭品已齐，抢先破坏仪式！':'。教团送达 '+s.deliveries+'/2'):'')
  }
}

export function path(from,to){
  const queue=[[from]], seen=new Set([from])
  for(const route of queue){
    const here=route[route.length-1]
    if(here===to)return route.slice(1)
    for(const [a,b] of links){
      const next=here===a?b:here===b?a:null
      if(next&&!seen.has(next)){seen.add(next);queue.push(route.concat(next))}
    }
  }
  return []
}

export function needsCare(p,q){
  return p!==q && p.traitor===q.traitor && !q.busy &&
    (q.hp<roles[q.role].hp || q.san<roles[q.role].san)
}
export function remaining(s){
  return Math.max(0,Math.ceil(Math.min((s.last-s.round)*80+s.time,(s.stop??Infinity)-s.tick)-1e-6))
}
function available(p){
 return alive(p)&&!p.busy&&!p.ready&&!p.roll&&!p.cool&&!p.background
}
function canHelp(p,q){
 return p!==q&&available(p)&&p.traitor===q.traitor&&p.city===q.city
}
function assistance(s,p){
 if(!s.live)return 0
 const count=s.players.filter(q=>canHelp(q,p)).length
 return Math.min(reaction.cap,Math.ceil(count/2))
}
export function actions(s,i,selected){
  const p=s.players[i], list=[]
  if(!p||s.end||!alive(p))return list
  function add(type,label,desc,disabled,params={}){
    const entry={label,desc,cmd:{type,...params}}
    if(disabled)entry.disabled=disabled
    list.push(entry)
  }
  const site=s.sites[p.city], r=p.roll, role=roles[p.role]
  if(!s.live&&!p.aid&&p.clues>0&&s.players.length>1)s.players.forEach((q,who)=>{
    if(i!==who&&q.traitor===p.traitor&&!q.bot&&q.roll&&!q.roll.assisted&&hits(q.roll.dice)<q.roll.need&&q.roll.dice.some(n=>n<5))
      add('aid','支援'+playerName(q),'花 1 线索，为队友重掷一颗失败骰',null,{who})
  })
  if(!r&&!p.ready)for(const item of new Set(p.items)){
    const drug=medicines[item]
    if(!drug)continue
    const gain=Math.min(3,role[drug.stat]-p[drug.stat])
    add('use','使用',drug.label+' +'+gain,gain?null:drug.label+'已满',{item})
  }
  if(p.busy||p.cool>0&&!r)return list
  if(r){
    const fail=r.dice.some(n=>n<5)
    const passed=s.live&&hits(r.dice)>=(r.cumulative?goal(s)-s.seal:r.need)
    if(!s.live&&!p.bot&&!passed&&fail&&!r.assisted){
      const helper=s.players.findIndex(q=>q.bot&&q.traitor===p.traitor&&alive(q)&&!q.aid&&q.clues>0)
      if(helper>=0)add('requestAid','请'+playerName(s.players[helper])+'支援','人机消耗自己的 1 条线索，重掷首颗失败骰',null,{who:helper})
    }
    add('reroll','重掷 · −1 线索','重掷最左侧的一颗失败骰',passed?'已通过':!s.live&&r.rerolled?'本次已重掷':!fail?'无失败骰':!p.clues?'线索不足':null)
    if(p.items.includes('charm'))add('use','使用护符',items.charm.desc,passed?'已通过':!fail?'无失败骰':null,{item:'charm'})
    add('confirm','确认结果',r.desc)
    return list
  }
  if(p.ready){
    if(s.live)return list
    add('ready','取消准备','继续行动')
    return list
  }
  const cost=(!s.live&&!p.ap?'行动点已用完':null)
  function check(type,label,skill,desc,disabled,extra=0){
    const bonus=assistance(s,p),dice=role.stats[skill]+extra+bonus
    add(type,label,skills[skill]+' '+dice+' 骰 · '+desc,cost||disabled)
    list.at(-1).pool=dice
    list.at(-1).bonus=bonus
    list.at(-1).need=type==='fight'?site.enemy:type==='task'?taskNeed(s):type==='investigate'&&s.live?clue(s,p.city).need:1
  }
  if(selected!==p.city&&ids.includes(selected)){
    const route=path(p.city,selected)
    const max=(p.role===0?2:1)+(p.items.includes('ticket')?2:0)
    const n=Math.min(max,route.length),to=route[n-1]
    const duration=4*n
    if(n)add('move','前往'+cityName(to),preview(s,p,duration,true)+(n>(p.role===0?2:1)?' · 消耗联程票':'')+(n<route.length?' · 分段抵达':''),
      cost||(s.time+1e-6<durationFor(s,p,duration,true)?'危机前时间不足':null),{to})
  }
  if(s.live)s.players.forEach((q,who)=>{
    if(q.city===p.city&&needsCare(p,q))
      add('rescue',(alive(q)?'照护':'救援')+playerName(q),'耗时 '+preview(s,p,8)+' · 体力 +'+(2)+' 理智 +2，可解除失能',null,{who})
  })
  if(canSwitch(s,p))
    add('betray','加入教团','公开转为敌对阵营，目标改为护送祭品并在孟买完成召唤')
  if(site.enemy){
    check('fight','迎战敌人',3,'每成功抵 1 点伤害并削减 1 韧性',null,p.role===2?1:0)
  }else{
    const task=activeTasks(s).find(t=>t.city===p.city)
    if(!p.traitor&&s.shipment&&!s.shipment.attempted&&[s.shipment.from,'mumbai'].includes(p.city))
      check('intercept','拦截货箱',1,'全队仅有一次机会，成功扣货，失败失去 1 理智并放行')
    if(p.traitor){
      if(s.live&&destinations(s,i).includes(p.city)&&s.deliveries<2)
        check('escort','护送货箱',1,'发车后 24 小时送达，途中可能遭拦截',s.shipment?'上一批尚未签收':null)
      if(!s.live&&depots.includes(p.city)&&s.deliveries<2)
        check('escort','护送祭品',1,'累计两次后到孟买召唤',p.used.includes('escort')?'已护送':null)
      if(s.deliveries>=2&&p.city==='mumbai'&&(s.live||s.round>s.deliveredAt)&&!p.used.includes('summon'))
        check('summon','完成召唤',0,'教团获胜')
    }else if(relay(s)?.[0]===p.city){
      const event=supportEvent(s,i)
      add('relay',event.label,preview(s,p,event.duration)+' · '+event.effect)
    }else if(task&&s.live&&isFinal(s)){
      check('task',task.label,task.skill,'累计 '+s.seal+'/'+goal(s)+' · 每颗成功骰 +1，零成功失去 1 理智',null,taskPool(s,role,task,p)-role.stats[task.skill])
      if(s.lockUntil>s.tick+1e-6){
        list.at(-1).disabled='下次发起还需 '+hours(s.lockUntil-s.tick)
        list.at(-1).label+=' · '+hours(s.lockUntil-s.tick)
      }
      list.at(-1).cumulative=true
      list.at(-1).need=1
    }else if(task){
      check('task',task.label,task.skill,'需 '+taskNeed(s)+' 成功，失败失去 1 理智',null,taskPool(s,role,task,p)-role.stats[task.skill])
    }
    if(s.arc===null||s.live&&!task&&!p.traitor){
      check('investigate','调查',2,'需 '+clue(s,p.city).need+' 成功，获得证物与线索',site.checked===s.round?'当地已调查':p.used.includes('investigate')?'已调查':null)
    }
    if(site.gate&&!p.traitor)check('close','关闭异界之门',0,'阻止此门继续侵蚀末日刻度',null,p.role===4?2:0)
    if(s.betrayal&&s.arc===null&&!p.obligation&&!p.used.includes('pact'))
      add('pact','接受资助','获得 2 线索，但会欠下一份人情',cost)
    const cache=s.caches.find(c=>c.city===p.city)
    if(s.live&&cache)add('supply','领取物资','领取'+({pass:'联程票',sick:'镇静剂',crate:'随机物品'}[cache.card]),p.items.length>=4?'背包已满':null)
    else if(!s.live)add('supply','补给','获得 1 线索和随机道具',cost||(p.used.includes('supply')?'已补给':null))
    add('rest','休整','恢复 2 体力和 2 理智',cost||((p.hp===role.hp&&p.san===role.san&&p.role!==5)?'状态已满':null))
  }
  if(!s.live)add('ready','结束本轮','全员准备后立刻结算神话')
  return list
}
function heal(p,h,m){
  const role=roles[p.role]
  p.hp=Math.min(role.hp,p.hp+h)
  p.san=Math.min(role.san,p.san+m)
}
const medicines={tonic:{stat:'san',label:'理智'},medkit:{stat:'hp',label:'体力'}}
function takeMedicine(p,item){
  const {stat,label}=medicines[item], before=p[stat]
  spend(p,item)
  p[stat]=Math.min(roles[p.role][stat],before+3)
  return '使用'+items[item].name+' · '+label+' +'+(p[stat]-before)+'（'+p[stat]+'/'+roles[p.role][stat]+'）'
}
function spend(p,item){
  p.items.splice(p.items.indexOf(item),1)
}
function finish(s,reason,win=false,heretic=false){
  if(s.end)return
  s.end=reason
  s.win=win&&!heretic
  s.hereticWin=heretic
  log(s,reason,win||heretic?'success':'danger')
}

export function encounter(s,city,type){
  if(type==='relay'&&relay(s)?.[0]===city&&!s.end)return ['seaRelay','cultRelay','gateRelay'][s.arc]
  if(type==='supply'&&s.live)return s.caches.find(c=>c.city===city)?.card
  if(type==='pact')return 'sponsor'
  const arc=['sea','cult','gate'][s.arc]
  if(type==='investigate')return clue(s,city).card
  if(type==='task'){
    const t=activeTasks(s).find(t=>t.city===city)
    return t&&arc+Math.min(t.index+1,5)
  }
  return {fight:arc?arc+'foe':'fight',close:s.sites[city]?.gateCard||'seal',supply:'crate',rest:'rest',pact:'sponsor',escort:'escort',intercept:'intercept',summon:'summon'}[type]
}
function changeDie(s,roll,reason,value){
  const index=roll.dice.findIndex(x=>x<5)
  const from=roll.dice[index]
  roll.dice[index]=value
  const text=reason+' · 第 '+(index+1)+' 颗 '+from+' → '+value+(from===value?'（点数未变）':'')
  roll.changes.push({index,text})
  log(s,text,'dice')
}
export function act(s,i,cmd){
  if(!cmd||typeof cmd.type!=='string')return false
  const {type,to,item,who}=cmd
  if(s.live&&s.players[i]&&!s.end){
    const p=s.players[i]
    if(type==='auto'){p.autoSpend=!p.autoSpend;return true}
    if(type==='background'&&typeof cmd.hidden==='boolean'){p.background=cmd.hidden;return true}
  }
  const opt=actions(s,i,to).find(a=>!a.disabled&&a.cmd.type===type&&a.cmd.item===item&&a.cmd.who===who&&a.cmd.to===to)
  if(!opt)return false
  const p=s.players[i], site=s.sites[p.city], name=playerName(p)
  const card=encounter(s,p.city,type)
  if(type==='ready'){p.ready=!p.ready;return true}
  if(type==='requestAid')return act(s,who,{type:'aid',who:i})
  if(type==='confirm'){resolve(s,p);return true}
  if(type==='use'){
    if(item==='charm'){
      spend(p,item)
      changeDie(s,p.roll,name+'使用护符',6)
      return true
    }
    log(s,name+takeMedicine(p,item),'success')
    s.logs.at(-1).medicine=i
    return true
  }
  if(type==='aid'||type==='reroll'){
    const q=type==='aid'?s.players[who]:p
    if(type==='aid'){p.aid=true;q.roll.assisted=true}else q.roll.rerolled=true
    p.clues--
    const reason=(p.bot?'人机·':'')+name+(q!==p?'支援'+playerName(q):'重掷')+'（线索 −1）'
    changeDie(s,q.roll,reason,rand(s,6)+1)
    return true
  }
  if(type==='betray'){
    p.traitor=true
    dispatch(s,name+'公开加入教团 · 伦敦、上海各有一箱祭品待运往孟买')
    s.logs.at(-1).type="betray"
    return true
  }
  const hp=p.hp,san=p.san
  if(!s.live)p.ap--
  else p.cool=durationFor(s,p,type==='relay'&&s.awake?limits.resist:durations[type]||0,false,true)
  p.used.push(type)
  if(type==='relay'){
    const {gain}=supportEvent(s,i)
    if(s.awake){s.waveState='blocked';s.resistGain+=gain}
    s.supported=true
    s.seal+=gain
    dispatch(s,cityName(p.city)+' · '+name+opt.label+(s.awake?'，本波已挡':'，已布防')+(gain?'，终局 +'+gain:'')+' · '+s.seal+'/'+goal(s),'success')
    Object.assign(s.logs.at(-1),{type,card,city:p.city,actor:i,wave:s.awake?s.wave+1:0})
    return true
  }
  if(type==='rescue'){
    const q=s.players[who], h=q.hp, m=q.san
    heal(q,2,2)
    if(q.ready){q.ready=false;q.cool=0}
    log(s,cityName(p.city)+' · '+name+'救助了'+playerName(q)+' · 体力 +'+(q.hp-h)+' 理智 +'+(q.san-m),'success')
    Object.assign(s.logs.at(-1),{city:p.city,care:who})
    return true
  }
  if(type==='move'){
    const n=path(p.city,to).length
    if(n>(p.role===0?2:1))spend(p,'ticket')
    const duration=4*n
    const total=durationFor(s,p,duration,true,true)
    p.busy={to,total,left:total,route:path(p.city,to)}
    log(s,name+'前往'+cityName(to))
  }else if(type==='supply'){
    const gained=[]
    for(let j=0;j<(p.role===3?2:1)&&p.items.length<4;j++){
      const id=(s.live&&{pass:'ticket',sick:'tonic'}[card])||pick(s,Object.keys(items))
      p.items.push(id); gained.push(items[id].name)
    }
    if(s.live){
      record(s,p.city,type,cacheLead[card],true)
      Object.assign(s.caches.find(c=>c.city===p.city),{city:null,left:12})
      log(s,name+'领取物资 · '+gained.join('、'),'success')
    }else{
      p.clues++
      log(s,name+'补给 · 线索 +1 '+gained.join('、'),'success')
    }
  }else if(type==='rest'){
    heal(p,2,2)
    if(p.role===5)for(const q of s.players)if(alive(q)&&q!==p&&q.traitor===p.traitor)heal(q,1,1)
    log(s,name+'休整 · 体力 +'+(p.hp-hp)+' 理智 +'+(p.san-san),'success')
  }else if(type==='pact'){
    p.obligation=true;p.clues+=2
    log(s,name+'接受资助 · 线索 +2')
  }else{
    const t=activeTasks(s).find(t=>t.city===p.city)
    const stat={investigate:2,task:t?.skill,fight:3,close:0,escort:1,intercept:1,summon:0}[type]
    const {pool,need}=opt
    let desc=type==='fight'?'每颗成功骰削减 1 韧性，未抵消的伤害扣体力，恐惧可能扣理智':'失败失去 1 理智'
    const r={changes:[],card,type,title:opt.label,stat:skills[stat],desc,need,base:pool-opt.bonus,bonus:opt.bonus,dice:[]}
    if(type==='intercept'){
      s.shipment.attempted=true
      r.desc='成功扣货，失败放行。到站时自动结算。'
    }
    if(type==='task')r.index=t.index
    if(type==='task')r.desc='失败失去 1 理智，下次获得额外骰。'
    if(opt.cumulative){
      s.lockUntil=s.tick+limits.sealInterval
      r.cumulative=true
      r.desc='每颗成功骰推进 1，零成功失去 1 理智。'
    }
    if(type==='investigate'){
      site.checked=s.round
      r.arc=clue(s,p.city).arc
      if(s.live){
        p.recent=[card,...(p.recent||[]).slice(0,2)]
        s.reads[card]=(s.reads[card]||0)+1
        s.lastRead[r.arc]=card
        s.dry=isHighlight(card)?0:s.dry+1
      }
      r.title=names[r.arc]
      r.desc='成功获得线索，失败仅保留未核实记录并失去 1 理智'
    }
    r.left=reaction.after
    r.dice=Array.from({length:pool},()=>rand(s,6)+1)
    if(r.bonus)r.changes.push({index:-1,text:'同城协查 +'+r.bonus+' 骰'})
    p.roll=r
  }
  if(card&&!p.roll)Object.assign(s.logs.at(-1),{card,actor:i,city:p.city})
  return true
}

function resolve(s,p){
  const r=p.roll, {type,dice}=r, site=s.sites[p.city], name=playerName(p)
  p.roll=null
  const keyFight=relay(s)?.[0]===p.city||s.targets.includes(p.city)||site.gate||s.shipment?.from===p.city||!!s.shipment&&p.city==="mumbai"
  const first=s.logs.length
  try { resolveRoll(s,p,r,site,name,dice,type,first) }
  finally {
    const l=s.logs[first]
    if(l&&r.card&&l.kind!=='info')Object.assign(l,{type,index:r.index??null,keyFight,card:r.card,actor:s.players.indexOf(p),city:p.city,dice,need:r.need,fear:r.fear||null,changes:r.changes,delivered:s.deliveries})
  }
}
function resolveRoll(s,p,r,site,name,dice,type,first){
  const n=hits(dice), prefix=cityName(p.city)+' · '+name+' '
  if((type==='task'&&(s.progress.includes(r.index)||s.live&&s.awake&&!r.cumulative))||(type==='close'&&!site.gate)||(type==='fight'&&!site.enemy)){
    if(!s.live)p.ap++
    p.cool=0
    log(s,name+'的目标已被队友解决，可另选行动')
    return
  }
  if(type==='fight'){
    const fear=Array.from({length:roles[p.role].stats[4]},()=>rand(s,6)+1)
    const hurt=Math.max(0,Math.min(2,site.enemy)-n), panic=hits(fear)?0:1
    r.fear=fear
    p.hp=Math.max(0,p.hp-hurt);p.san-=panic
    site.enemy=Math.max(0,site.enemy-n)
    log(s,prefix+(site.enemy?'敌人剩 '+site.enemy+' 韧性':'敌人已清除')+' · 体力 −'+hurt+' 理智 −'+panic,site.enemy?'danger':'success')
    record(s,p.city,type,1,!site.enemy,s.logs[first].id)
  }else if(r.cumulative&&n){
    const gain=Math.min(n,goal(s)-s.seal)
    s.seal+=gain
    log(s,prefix+r.title+' +'+gain+' · '+s.seal+'/'+goal(s),'success')
    if(s.seal===goal(s)){
      s.progress.push(r.index);refresh(s)
      finish(s,arcs[s.arc].god+(s.awake?'的化身已被驱逐，调查员胜利。':'的降临被阻止，调查员胜利。'),true)
    }else s.logs[first].partial=true
  }else{
    if(type==='investigate'){
      record(s,p.city,type,r.arc,n>=r.need)
      if(n>=r.need)p.clues+=p.role===1?2:1
    }
    if(type==='close')record(s,p.city,type,2,n>=r.need)
    if(n<r.need){
      p.san--
      if(type==='task')s.tries[r.index]=Math.min(4,(s.tries[r.index]||0)+1)
      log(s,prefix+r.title+' 未通过 · 理智 −1','danger')
      if(type==='intercept')arrive(s)
    }else{
      log(s,prefix+r.title+' 成功'+(type==='investigate'?' · 线索 +'+(p.role===1?2:1):''),'success')
      if(type==='task'){
        s.progress.push(r.index); refresh(s)
        if(s.arc===2&&r.index===4)s.logs[first].stabilized=true
        if(isFinal(s))log(s,arcs[s.arc].god+'现身！在'+cityName(s.targets[0])+(s.live?'累计成功骰':'完成最终检定'),'danger')
        if(!s.targets.length)finish(s,arcs[s.arc].god+(s.awake?'的化身已被驱逐，调查员胜利。':'的降临被阻止，调查员胜利。'),true)
      }
      if(type==='close'){site.gate=false;if(!s.live)s.doom=Math.min(10,s.doom+1)}
      if(type==='escort'){
        if(s.live){
          s.shipment={from:p.city,left:transitHours,attempted:false,receipt:s.serial}
          Object.assign(s.logs.at(-1),{text:prefix+'发车 · 24 小时后抵达孟买',broadcast:true,dispatched:true})
        }else{s.deliveries++;s.deliveredAt=s.round}
      }
      if(type==='intercept'){
        s.logs.find(l=>l.id===s.shipment.receipt).followup=cityName(p.city)+' · '+name+'扣下了这批货，须从'+cityName(s.shipment.from)+'重新发运。'
        s.shipment=null;s.seized++
        Object.assign(s.logs.at(-1),{text:prefix+'扣下货箱，教团须重新发运',broadcast:true})
      }
      if(type==='summon')finish(s,'教团完成召唤，调查员未能阻断仪式。',false,true)
    }
  }
  // Both losses from a single fight must settle before checking for defeat.
  for(const [item,{stat}] of Object.entries(medicines)){
    if(p[stat]===0&&p.items.includes(item)){
      s.logs[first].text+=' · 自动'+takeMedicine(p,item)
      s.logs[first].medicine=s.players.indexOf(p)
    }
  }
  if(!alive(p)){
    p.ready=true
    dispatch(s,cityName(p.city)+' · '+name+(!p.hp?'体力耗尽':'理智耗尽')+'，已失能'+(s.doom?' · 末日 −1':''))
    Object.assign(s.logs.at(-1),{city:p.city,fallen:s.players.indexOf(p)})
    s.doom=Math.max(0,s.doom-1)
    if(!s.players.some(alive))finish(s,'全体调查员失能。')
    else if(s.live&&!s.doom&&s.time>boundary)awaken(s)
  }
}

function reveal(s){
  const scores=[0,1,2].map(arc=>{
    const e=s.evidence.filter(x=>x.arc===arc)
    let direct=0,incidental=0
    for(const x of e){
      if(x.type==='investigate')direct+=x.points
      else incidental+=x.points??1
    }
    return {arc,points:direct+Math.min(2,incidental),count:e.length}
  })
  const compare=(a,b)=>b.points-a.points
  scores.sort(compare)
  if(s.doom>0&&s.round<5&&(s.round<3||scores[0].count<s.players.length+5-s.round))return
  // Only witnessed threads enter the draw. Cap repeated incidental events.
  const total=scores.reduce((v,x)=>v+x.points**2,0)
  let ticket=sample(s,2)*total
  const lead=scores.find(x=>(ticket-=x.points**2)<0)||scores[0]
  s.arc=lead.arc;s.locked=s.round
  const inherited=s.evidence.find(x=>x.arc===lead.arc&&x.type==='investigate'&&x.ok)
  if(inherited){s.progress.push(0);s.inherited=inherited.card}
  refresh(s)
  if(s.live){
    for(const city of s.targets){
      const site=s.sites[city]
      site.enemy=Math.min(3,site.enemy+(s.players.length>=4?2:1))
    }
    log(s,s.targets.map(cityName).join('、')+'的调查受敌人阻拦','danger')
  }
  log(s,'揭幕 · '+arcs[s.arc].god+' · '+s.evidence.filter(e=>e.arc===lead.arc&&e.type==='investigate').length+' 份同案调查'+(inherited?'，承接一份已核实证物':''),'reveal')
}

export function gateCount(s){
 const size=Math.max(2,s.players.length)
 if(s.round%2===0)return limits['even'+size]
 return limits['odd'+size]+(s.difficulty===2?limits.nightExtra*(size===6?2:1):0)
}

function awaken(s){
  if(s.awake||s.end)return
  if(s.arc===null)reveal(s)
  s.awake=true
  if(s.live){
    s.debt=limits.debtCost*Math.min(limits.debtCap,tasks[s.arc].length-1-s.progress.length)
    const cap=s.difficulty===0?limits.easyAwake:limits.awake
    s.stop=s.tick+Math.min(cap,s.debt?limits.rushed:cap)
    s.pulseLeft=s.waveAt=limits.firstPulse
    s.wave=s.resistGain=0
    s.waveState=null
    refresh(s)
  }
  // At a crisis there are two complete intervals. Mid-interval, keep the current remainder and one more.
  s.last=Math.min(s.last,s.round+(s.live?(s.time>boundary?1:2):3))
  if(s.live)s.awakeDuration=remaining(s)
  if(s.live)for(const city of s.targets){
    const t=s.sites[city]
    t.enemy=3
  }
  dispatch(s,arcs[s.arc].god+'已觉醒 · 剩余 '+remaining(s)+' 小时'+(s.live?' · 目标地敌人韧性升至 3':''))
  s.logs.at(-1).awakening=true
}

function mythos(s){
  for(const p of s.players)if(p.roll&&!s.end)resolve(s,p)
  if(s.end)return
  if(s.arc===null){
    if(!s.evidence.some(e=>e.type||e.round===s.round)){
      const arc=draw(s,2,[0,1,2]), city=draw(s,2,ids)
      s.evidence.push({logId:s.serial+1,arc,city,round:s.round,name:names[arc],ok:false,points:0.25})
      log(s,cityName(city)+'传来未核实的'+names[arc])
    }
    reveal(s)
  }
  if(!s.awake&&(s.live||s.round%2===0)){
    const gates=ids.filter(id=>s.sites[id].gate)
    s.doom=Math.max(0,s.doom-gates.length)
    if(gates.length)log(s,gates.map(cityName).join('、')+'异界之门 · 末日 −'+gates.length,'danger')
  }
  if(!s.doom)awaken(s)
  if(s.round>=s.last){finish(s,s.awake?'觉醒倒计时耗尽。':'神话牌耗尽，调查失败。');return}
  let count=s.live?gateCount(s):Number(s.round%3===0)
  for(let j=0;j<count;j++){
    const free=ids.filter(id=>!s.sites[id].gate)
    if(!free.length)break
    const city=draw(s,0,free)
    openGate(s,city)
    log(s,cityName(city)+'出现异界之门','danger')
    s.logs.at(-1).gateArt=s.sites[city].gateCard
  }
  const enemy=s.arc===null?'教徒':['深潜者','教团信使','异界魔物'][s.arc]
  const candidates=(s.live&&s.targets.length?s.targets:ids)
  const city=draw(s,0,candidates.length?candidates:ids)
  const site=s.sites[city]
  const strong=s.difficulty===2||(s.arc!==null&&s.players.length>=3)
  site.enemy=Math.min(site.enemy+(s.live?(strong?3:2):1),3)
  log(s,cityName(city)+'出现'+enemy+' · 韧性 '+site.enemy,'danger')
  s.round++; s.time=80; s.botTime=3
  if(s.live)deal(s)
  for(const p of s.players){
    if(!alive(p))heal(p,3,3)
    p.ready=false;if(!s.live)p.ap=2;p.used=[];p.aid=false
  }
  if(!s.awake)log(s,'下次危机时，每座异界之门使末日刻度减少 1 格')
}

function bot(s,i){
  const p=s.players[i]
  if(p.ready||p.busy||p.cool>0&&!p.roll)return
  const opts=actions(s,i,p.city)
  const use=type=>{
    const c=opts.find(a=>a.cmd.type===type&&!a.disabled)
    return c&&act(s,i,c.cmd)
  }
  if(p.roll){
    if(hits(p.roll.dice)<p.roll.need&&(use('reroll')||use('use')))return
    use('confirm');return
  }
  if(!s.live&&!p.ap){use('ready');return}
  if((p.hp<3||p.san<3)&&use('rest'))return
  const handoff=isFinal(s)&&s.players.some(q=>!q.bot&&!q.background&&!q.traitor&&alive(q))
  if(use('fight')||use('relay')||((!handoff||s.live&&s.seal<goal(s)-1)&&use('task'))||(s.arc===null&&use('investigate')))return
  const rescue=opts.find(a=>a.cmd.type==='rescue'&&s.players[a.cmd.who].ready)
  if(rescue){act(s,i,rescue.cmd);return}
  if(!s.awake&&s.doom<6&&use('close'))return
  const scout=relay(s)&&s.players.findIndex(q=>q.bot&&alive(q)&&!q.traitor)===i
  const targets=scout?[relay(s)[0]]:s.arc!==null&&!p.traitor?s.targets:s.arc===null?ids.filter(id=>s.sites[id].checked!==s.round&&id!==p.city):destinations(s,i)
  if(targets.length&&(s.arc!==null||!p.used.includes('move'))){
    const target=targets.slice().sort((a,b)=>path(p.city,a).length-path(p.city,b).length)[0]
    const move=actions(s,i,target).find(a=>a.cmd.type==='move'&&!a.disabled)
    if(move&&act(s,i,move.cmd))return
  }
  if(!use('close')&&!use('supply')&&!s.live)use('ready')
}

export function tick(s,dtSeconds){
  if(s.end||!(dtSeconds>0))return
  const dt=Math.min(s.time,dtSeconds,(s.stop??Infinity)-s.tick)
  if(s.live&&Math.ceil((s.time-1e-6)/20)>Math.ceil((s.time-dt-1e-6)/20)){
    for(const p of s.players)if(alive(p)){p.used=[];p.ready=false}
  }
  s.time=Math.max(0,s.time-dt); s.tick+=dt
  pulse(s,dt)
  for(const p of s.players){
    if(s.live&&!p.bot&&available(p)&&p.pool<s.idle.poolCap){
      const canMove=s.time>=durationFor(s,p,4,true)
      if(canMove||actions(s,s.players.indexOf(p)).some(a=>!a.disabled&&durations[a.cmd.type])){
        const value=p.idleFraction+dt*s.idle.idleGainRate
        const whole=Math.floor(value+1e-8)
        p.pool=Math.min(s.idle.poolCap,p.pool+whole)
        p.idleFraction=p.pool===s.idle.poolCap?0:Math.max(0,value-whole)
      }
    }
    p.cool=p.cool-dt<1e-6?0:p.cool-dt
    if(p.busy&&(p.busy.left-=dt)<0.00001){
      p.city=p.busy.to;p.busy=null
      log(s,playerName(p)+'抵达'+cityName(p.city))
    }
  }
  if(s.live)for(const p of s.players){
    const r=p.roll
    if(!r)continue
    if((r.left-=dt)<1e-6)resolve(s,p)
    if(s.end)return
  }
  if(s.shipment&&(s.shipment.left-=dt)<1e-6){
    const inspector=s.players.find(p=>p.roll?.type==='intercept')
    if(inspector)resolve(s,inspector)
    else arrive(s)
    if(s.end)return
  }
  if(s.live)for(const cache of s.caches)if((cache.left-=dt)<1e-6){
    const {city,card}=cache
    if(city){
      log(s,cityName(city)+' · 物资已运走')
      Object.assign(s.logs.at(-1),{city,card,late:true})
    }
    const chance=supplyChance(s)
    if(chance<100&&sample(s,1)*100>=chance){
      Object.assign(cache,{city:null,left:limits.supplyRetry})
      continue
    }
    const next=draw(s,1,ids.filter(id=>!s.sites[id].enemy&&!s.sites[id].gate&&!s.caches.some(c=>c.city===id)))
    if(next){
      Object.assign(cache,{city:next,left:64,card:draw(s,1,['pass','crate','sick'])})
      log(s,cityName(next)+' · 补给抵达')
    }else Object.assign(cache,{city:null,left:10})
  }
  if(s.tick+1e-6>=s.stop){
    for(const p of s.players)if(p.roll&&!s.end)resolve(s,p)
    if(!s.end)finish(s,'觉醒倒计时耗尽。')
    return
  }
  s.botTime-=dt
  if(s.botTime<=0){
    s.botTime=s.players.every(p=>p.bot||p.ready)?0.6:2.5
    s.players.forEach((p,i)=>{if(p.bot&&!s.end)bot(s,i)})
  }
  if(!s.end&&(s.time<=boundary||(!s.live&&s.players.every(p=>p.ready))))mythos(s)
}
