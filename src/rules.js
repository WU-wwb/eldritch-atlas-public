import {lobbyVersion} from './edition.js'
import {chartLength,corridor} from './content/routes.js'
import {enemyAt,deployEnemy,battleResult} from './enemies.js'
import {fieldwork as branches} from './content/fieldwork.js'
import {threats} from './content/threats.js'
import investigations from '../design/build/investigations.json' with {type:'json'}
import seaJobs from '../design/build/seaJobs.json' with {type:'json'}
import gates from '../design/build/gates.json' with {type:'json'}
import * as ex from './expedition.js'
import {durations,hours,reaction,idleRules,durationFor,preview} from './pace.js'
import { cities, links, roles, arcs, difficulties, difficultyId } from './data.js'

export const items = {
  medkit: {name:'急救箱', desc:'恢复 3 点体力，体力归零时自动使用一份'},
  tonic: {name:'镇静剂', desc:'恢复 3 点理智，理智归零时自动使用一份'},
  ticket: {name:'联程票', desc:'两段起可选联程，最多多走两段，整程省 2 小时'},
  charm: {name:'护符', desc:'检定未通过时，可将最左侧的失败骰改为 6'}
}
const skills = ['学识','影响','观察','力量','意志']
const names = ['船运记录','资金账册','门的符号']
// Each card carries its own lead. Only draw location-specific cards at eligible sites.
const inquiries=Object.fromEntries(investigations.map(c=>[c.id,c]))
const leads=[0,1,2].map(arc=>investigations.filter(c=>c.arc===arc).map(c=>c.id))
const localLeads=(arc,city)=>leads[arc].filter(id=>inquiries[id].location<0||cities[city].type===inquiries[id].location)
function makeLead(arc,card,key){
 return {arc,card,need:inquiries[card].fixed?1:mix(key+1)%2+1}
}
function findings(p,card){
 const {loss,amount}=inquiries[card]
 const clues=p.role===1?2:1
 const penalty=loss==='delay'?'多耗 '+amount+' 小时':loss==='hp'?'体力 −'+(-amount):loss==='san'?'理智 −'+(-amount):'未能核实证物'
 return {clues,loss,amount,penalty,reward:'核实证物，线索 +'+clues}
}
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
const RECOVER={self:24,combat:40,severeHeal:1,normalHeal:2}

// Deal before any preview. No gameplay RNG is consumed by reading a city.
function deal(s){
 const counts={...s.reads}, last=[...s.lastRead]
 const sameDealPenalty=4
 // Penalize recent cards without removing them or exhausting a small regional pool.
 const recent=s.logs.filter(l=>l.type==='investigate'&&l.card&&!l.cancelled).slice(-6)
 for(const {card} of recent)counts[card]=(counts[card]||0)+1
 const order=[...new Set([...s.players.map(p=>p.city),...ids])]
 for(const city of order){
   const key=mix(s.origin^mix(s.round*256+ids.indexOf(city)))
   const arc=s.arc!==null&&mix(key+2)%100<limits.focusChance?s.arc:key%3
   const locals=s.players.filter(p=>(p.busy?.to||p.city)===city)
   const pool=localLeads(arc,city).filter(id=>id!==last[arc])
   const novelLocal=pool.filter(id=>!locals.some(p=>p.recent?.includes(id)))
   const choices=novelLocal.length?novelLocal:pool
   const min=Math.min(...choices.map(id=>counts[id]||0))
   const fresh=choices.filter(id=>(counts[id]||0)===min)
   const special=highlights[arc]
   const card=s.dry>=limits.dryLimit&&choices.includes(special)
     ?special:fresh[mix(key)%fresh.length]
   // Prefer spreading this deal over repeatedly assigning one seldom-read card.
   counts[card]=(counts[card]||0)+sameDealPenalty
   last[arc]=card
   s.sites[city].lead=makeLead(arc,card,key)
 }
}
function clue(s,city){
 if(s.live&&s.sites[city].lead)return s.sites[city].lead
 const key=mix(s.origin^mix(s.round*256+ids.indexOf(city)))
 const arc=key%3
 const pool=localLeads(arc,city)
  return makeLead(arc,pool[mix(key)%pool.length],key)
}
// Only a started investigation consumes the city's event. Travel and previews never reserve it.
function investigationBlock(s,city){
 if(s.sites[city].checked!==s.round)return null
 return s.players.some(q=>q.city===city&&q.roll?.type==='investigate')?'队友调查中':'已调查'
}
export function mapInvestigation(s,i,city){
 const site=s.sites[city]
 if(!s.live||s.end||site.enemy||investigationBlock(s,city)||s.players[i].traitor)return null
 if(!seaFinal(s)&&activeTasks(s).some(t=>t.city===city))return null
 return inquiries[clue(s,city).card]
}
function record(s,city,type,arc,ok,logId=s.serial+1){
 if(s.arc!==null)return
 const weight={investigate:6,close:1,fight:0.5,supply:1}[type]
 s.evidence.push({logId,city,round:s.round,arc,ok,type,card:encounter(s,city,type),name:names[arc],points:ok?weight*2:weight})
}
const tasks = [
  [['sf','核验船运',2],['boston','比对档案',0],['sydney','守候夜访者',4],['hawaii','登陆拉莱耶',4],['hawaii','封印克苏鲁',0]],
  [['london','追查资金',1],['cairo','鉴定文物',0],['shanghai','追查货物',2],['mumbai','拆除祭坛',4],['mumbai','破坏仪式',0]],
  [['tokyo','解读符号',0],['cape','辨识征兆',2],['lima','给绳结做记号',4],['boston','标定入口',0],['london','固定门框',0],['tokyo','收绳闭门',4]]
]
export const firstTaskLabel=arc=>tasks[arc][0][1]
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
export function createGame(team,seed,botIndices=[],betrayal=false,live=false,tickDt=0,level=1,mode=0,idle,modifiedBy=null){
  const difficulty=difficultyId(level)
  // Timed worlds advance 80/tickDt ticks per crisis; opening supply windows count from game start.
  const head=tickDt>0?Math.max(0,(80-Math.round(80/tickDt))*tickDt):0
  const s = {
    rulesVersion:lobbyVersion,idle:idleRules(idle),modifiedBy,difficulty,origin:seed>>>0,draws:[0,0,0],seed:mix(seed), betrayal:!!betrayal && team.length>=3, tickDt:tickDt>0?tickDt:0, tick:0,
    players:team.map((role,i)=>({
      role,city:starts[i],hp:roles[role].hp,san:roles[role].san,
      autoSpend:true,pool:0,idleFraction:0,background:false,cool:0,ap:2,clues:live?difficulties[difficulty].clues:2,items:live?['ticket']:['medkit','charm','ticket'],busy:null,roll:null,ready:false,
      bot:botIndices.includes(i),used:[],traitor:false,obligation:false,aid:false,down:null
    })),
    caches:starts.slice(0,team.length).map((city,i)=>({city,left:Math.max(8,64+i*8-head),card:live?drawCard(seed,i):'crate'})),live,serial:0,round:1,time:80,doom:live?initialDoom(team.length,difficulty):10,last:14,arc:null,logs:[],targets:[],end:null,win:false,
    sites:Object.fromEntries(ids.map(id=>[id,{enemy:0,gate:false,checked:0}])),
    seal:0,debt:0,ritual:0,supported:false,pulseLeft:0,
    reads:{},lastRead:[],dry:0,
    evidence:[],progress:[],tries:[],botTime:3,locked:0,deliveries:0,received:[],shipment:null,seized:0,hereticWin:false
  }
  if(live)ex.initialize(s,mode)
  if(live)deal(s)
  const free=ids.filter(id=>!s.players.some(p=>p.city===id))
  const take=()=>free.splice(Math.floor(sample(s,0)*free.length),1)[0]
  const [gate,firstEnemy,secondEnemy]=live?[take(),take(),take()]:['sydney','cairo','boston']
  openGate(s,gate)
  deployEnemy(s,firstEnemy)
  deployEnemy(s,secondEnemy)
  log(s,cityName(gate)+'出现异界之门','danger')
  s.logs.at(-1).gateArt=s.sites[gate].gateCard
  log(s,cityName(firstEnemy)+'和'+cityName(secondEnemy)+'发现教徒踪迹。')
  return s
}

export function activeTasks(s){
  if(s.arc===null)return []
  const all=tasks[s.arc].map(([city,label,skill],index)=>({city,label,skill,index})).filter(t=>!s.progress.includes(t.index))
  if(s.live&&s.awake)return all.filter(t=>t.index===tasks[s.arc].length-1)
  return all[0]?.index<3 ? all.filter(t=>t.index<3) : all.slice(0,1)
}

function refresh(s){
  s.targets=activeTasks(s).map(t=>t.city)
  if(!s.live||!s.fieldwork||!isFinal(s)||s.fieldApplied||s.fieldLegacy)return
  if(s.arc===0){
    // On early awakening, apply the discount only after establishing the enemy floor.
    const site=s.sites.hawaii
    if(s.awake||!site.enemy||site.wave)return
    site.enemy--
    s.fieldSpent=true
  }else{
    s.prepared??={}
    s.prepared.focus??='field'
    s.prepared.ward??='field'
  }
  s.fieldApplied=true
}

function taskNeed(s){
  if(!s.live)return isFinal(s)?2:1
  const size=s.players.length
  if(isFinal(s))return size>=6?limits.fullFloor:size>=3?limits.teamFloor:limits.pairFloor
  if(size===6&&s.progress.length>=3)return 4
  return size>=4?3:2
}

function taskPool(s,role,task,p){
  return Math.max(taskNeed(s),role.stats[task.skill]+Math.min(1,ex.bonus(p,task.skill))+(s.tries[task.index]||0))
}

export function isFinal(s){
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
export const limits={fieldBase:16,fieldStep:2,fieldMin:8,fieldMax:12,leg:4,offshoreExtra:2,ticketSaving:2,captainSaving:2,crisisMid:1,crisisLarge:2,crisisCap:4,fearWindow:5,supplySafe:3,supplyPenalty:8,supplyFloor:20,supplyRetry:32,pairFloor:3,teamFloor:4,fullFloor:5,seaStep:2,seaExtra:1,sealBase:6,sealStep:2,debtCost:2,rushed:100,sealInterval:14,sealBonus:0,debtCap:3,pulse:32,firstPulse:24,warning:16,pulseChance:65,grace:8,resist:8,resistCap:0,focusChance:65,dryLimit:3,ritualCap:3,warnEasy:32,warnNormal:24,warnNight:16,
 awake:64,easyAwake:112,midDoom:11,goal2:7,goal3:9,goal4:12,goal5:13,goal6:16,
 odd2:1,odd3:3,odd4:3,odd5:4,odd6:4,even2:1,even3:2,even4:3,even5:4,even6:5,nightExtra:1}
export function initialDoom(n,d){
 return d===1&&(n===3||n===4)?limits.midDoom:10
}
export function baseGoal(n,d){
 return d===0?limits.sealBase+Math.max(0,n-2)*limits.sealStep:limits['goal'+Math.max(2,n)]
}
const stations=[
 ['sydney','校准航标','深潜者来袭'],
 ['shanghai','截断祭品来源','祭品将送抵孟买'],
 ['london','稳固外门','东京门内传来低语']
]
export function goal(s){
 if(s.live&&s.arc===0)return s.players.length*limits.seaStep+Math.max(0,s.players.length-2)*limits.seaExtra+s.debt
 return baseGoal(s.players.length,s.live?s.difficulty:0)+s.debt+s.ritual
}
const fieldSkills=[[3,0],[1,2],[0,4]]
function fieldTime(arc,p){
 const [a,b]=fieldSkills[arc],stats=roles[p.role].stats
 const best=stats[a]>=stats[b]?a:b,value=stats[best]
 return {skills:skills[a]+'/'+skills[b],stat:skills[best],value,duration:Math.min(limits.fieldMax,Math.max(limits.fieldMin,limits.fieldBase-limits.fieldStep*value))}
}
export function caseLead(s,i){
 if(!s.live||s.arc===null||!s.players[i]||s.players[i].traitor)return null
 const branch=branches[s.arc]
 const {city,label,effect,id,body:story}=branch
 const cost=fieldTime(s.arc,s.players[i])
 const fastest=Math.min(cost.duration,...s.players.filter(q=>alive(q)&&!q.traitor).map(q=>fieldTime(s.arc,q).duration))
 const record=[
   s.guardSpent?branch.guarded:!s.awake?branch.pending:'',
   s.fieldLegacy?'':s.fieldApplied?branch.after:branch.waiting
 ].join('')
 return {city,label,story,effect,id,record,...cost,fastest,open:!s.fieldwork&&!isFinal(s)&&!s.end}
}
export const duties={
 focus:['排查铜管','孟买下次检定 +1 骰',[2]],
 ward:['把守过道','本次零成功免扣理智',[3,4]],
 rally:['核对票根','孟买动手时获得 1 线索',[1]]
}
const posts={tokyo:'ward',london:'focus',boston:'rally'}
const gateDuties={
 focus:['核对敲击','东京下次闭门多掷 1 颗骰子',[2]],
 rally:['传送底片','东京收绳时获得 1 条线索',[1]],
 ward:['固定测绳','本次闭门零成功也不损失理智',[3,4]]
}
const dutiesFor=s=>s.arc===2?gateDuties:duties
export const seaFinal=s=>s.live&&s.arc===0&&isFinal(s)&&!s.end
export function jobsAt(s,city){
 return seaFinal(s)?seaJobs.filter(c=>c.city===city&&!((s.awake?['seaAxis','seaSteam']:['seaExit','seaRope']).includes(c.id))):[]
}
const gateFinal=s=>s.live&&s.arc===2&&isFinal(s)&&!s.end
function cooperationCity(s,city){
 return s.arc===2?!!posts[city]:s.arc===1&&(city===s.targets[0]||city===ritualCity(s))
}
// Arrival preview ignores travel and cooldown, but never invents a free post.
export function availableDuties(s,i,city){
 const p=s.players[i]
 if(!s.live||s.end||!p||p.traitor||p.ready||!alive(p)||!cooperationCity(s,city)||!isFinal(s)||s.sites[city].enemy)return []
 if(Object.values(s.prepared||{}).some(who=>Number.isInteger(who)&&who===i))return []
 return Object.entries(dutiesFor(s)).filter(([key])=>(s.arc!==2||key===posts[city])&&s.prepared?.[key]==null)
}
export function postStatus(s,city){
 if(!s.live||s.end||!isFinal(s)||!cooperationCity(s,city))return ''
 if(s.arc===1){
   const open=Object.keys(duties).filter(key=>s.prepared?.[key]==null)
   return open.length?open.map(key=>duties[key][0]).join('、'):'本轮已准备 ✓'
 }
 const key=posts[city]
 return gateDuties[key][0]+(s.prepared?.[key]!=null?' ✓':'')
}
export function ritualStatus(s){
 return Object.keys(s.prepared||{}).map(k=>dutiesFor(s)[k][0]).join('、')||'尚未准备'
}
export function ritualCity(s){
 return stations[s.arc][0]
}
function relay(s){
 return s.live&&isFinal(s)&&(s.awake?s.waveState==='incoming':!s.supported)?stations[s.arc]:null
}
export function supportEvent(s,i){
 const station=relay(s)
 if(!station||s.end||s.players[i]?.traitor)return null
 const [city,action]=station
 const card=encounter(s,city,'relay')
 const label=s.awake?'抵抗 · '+action:action
 const duration=s.awake?limits.resist:durations.relay
 const effect=[s.awake?'拦下本波深潜者':'提前拦下首波深潜者',s.awake?'截下本波祭品':'提前截下首波祭品',s.awake?'挡下本波低语':'提前挡下首波低语'][s.arc]
 return {city,label,card,gain:0,effect,duration}
}
export function pressureText(s){
 if(!s.awake)return s.supported?['航标已转向外海','货栈已经封门','伦敦的外门已锁好'][s.arc]:cityName(stations[s.arc][0])+'可提前'+stations[s.arc][1]
 if(s.waveState==='end')return '不会再有袭击'
 if(!s.waveState)return hours(s.pulseLeft-limits.warning)+'后有新电报'
 return ({calm:'暂时平静',blocked:['港外的黑影退去了','货箱已被扣下','外门挡住了低语'][s.arc],incoming:stations[s.arc][2]+' · '+hours(s.pulseLeft)})[s.waveState]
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
     dispatch(s,pressureText(s)+(s.waveState==='incoming'?' · '+cityName(stations[s.arc][0])+'可'+stations[s.arc][1]:''),s.waveState==='incoming'?'danger':'info')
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
     deployEnemy(s,city,1)
     text='又有深潜者攀上了码头。　韧性 '+site.enemy
   }else if(s.arc===1){
     s.ritual=Math.min(limits.ritualCap,s.ritual+1)
     text='又一箱祭品被推进火堆。　调查进度 '+s.seal+'/'+goal(s)
   }else{
     const team=s.players.filter(p=>!p.busy&&p.city===city&&alive(p)&&!p.traitor)
     const shaken=team.filter(p=>p.san>1)
     for(const p of shaken)p.san--
     text='门里有人喊出了调查员的名字。'+(shaken.length?'　'+shaken.map(p=>playerName(p)).join('、')+' 理智 −1':'')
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
    const lead=caseLead(s,i)
    if(seaFinal(s))return ['hawaii','sydney','sf']
    if(gateFinal(s))return Object.keys(posts)
    return event?[...s.targets,event.city]:lead?.open?[...s.targets,lead.city]:s.targets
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
    title:'追查异常',text:'各地的异常尚未查明来源。调查队已收到 '+s.evidence.filter(e=>e.type==="investigate").length+' 份记录。'
  }
  if(s.players[i]?.traitor){
    const next=destinations(s,i).map(cityName).join('、')
    return {title:'教团 · 祭品 '+s.deliveries+'/2',text:s.deliveries===2?'孟买礼堂已可召唤。':s.shipment?
      (next?'下一批货在'+next+'，待签收后发货。':'孟买收到第二箱后即可召唤。'):'待发 · '+next+'（两地各 1 箱送抵孟买后可召唤）'}
  }
  const todo=activeTasks(s)
  if(s.live&&isFinal(s)){
    const aux=supportEvent(s,i)
    if(seaFinal(s))return {title:(s.awake?'脱离拉莱耶':'牵回石门')+' · '+s.seal+'/'+goal(s),
      text:'主场 檀香山 · 外围 悉尼、旧金山。'+(s.sites.hawaii.enemy?'檀香山守敌未清，最后 1 点锁定。':pressureText(s))}
    if(gateFinal(s))return {title:'东京收绳闭门 · '+s.seal+'/'+goal(s),
      text:(s.sites.tokyo.enemy?'东京仍有守敌':s.lockUntil>s.tick?hours(s.lockUntil-s.tick)+'后可收绳':'东京可收绳')+' · 伦敦'+postStatus(s,'london')+' · 波士顿'+postStatus(s,'boston')+(aux?' · 伦敦'+aux.label:'')}
    return {title:todo[0].label+' · '+s.seal+'/'+goal(s),
      text:cityName(todo[0].city)+(s.sites[todo[0].city].enemy?' · 守敌阻挡':s.lockUntil>s.tick+1e-6?' · '+hours(s.lockUntil-s.tick)+'后可发起':' · 可发起')+'。'+pressureText(s)+(aux?' · '+cityName(aux.city)+(aux.gain?' +'+aux.gain:''):'')+
        (s.players.some(p=>p.traitor)?' 祭品 '+s.deliveries+'/2':'')}
  }
  const lead=caseLead(s,i)
  return {
    title:arcs[s.arc].name+' '+s.progress.length+'/'+tasks[s.arc].length,
    text:todo.map(t=>cityName(t.city)+' · '+t.label).join('，')+
      (lead?.open?'。可选 · '+cityName(lead.city)+lead.label+'（'+lead.skills+'）':'')+
      (isFinal(s)?'。终局需 '+taskNeed(s)+' 成功，同城可协查。':'')+
      (s.players.some(p=>p.traitor)?(s.deliveries===2?'。祭品已齐，教团可在孟买召唤。':'。教团送达 '+s.deliveries+'/2'):'')
  }
}

function surcharge(from,to){
 return (from==='sf'&&to==='lima'||from==='lima'&&to==='sf')?limits.offshoreExtra:0
}
// Minimize travel time first, then stops, then the length drawn on the chart.
const chartLinks=links.map(([a,b])=>[a,b,chartLength(cities,a,b)])
const paths=new Map()
export function path(from,to){
 if(from===to||!Object.hasOwn(cities,from)||!Object.hasOwn(cities,to))return []
 if(!paths.has(from)){
   const best=new Map([[from,{hours:0,distance:0,route:[]}]])
   const queue=[from]
   while(queue.length){
     queue.sort((a,b)=>best.get(a).hours-best.get(b).hours)
     const here=queue.shift(),current=best.get(here)
     for(const [a,b,length] of chartLinks){
       const next=here===a?b:here===b?a:null
       if(!next)continue
       const hours=current.hours+limits.leg+surcharge(here,next)
       const distance=current.distance+length
       const previous=best.get(next)
       if(previous&&previous.hours<hours)continue
       if(previous?.hours===hours){
         const extra=current.route.length+1-previous.route.length
         if(extra>0||extra===0&&distance>=previous.distance)continue
       }
       best.set(next,{hours,distance,route:current.route.concat(next)})
       if(!queue.includes(next))queue.push(next)
     }
   }
   paths.set(from,best)
 }
 return paths.get(from).get(to)?.route.slice()||[]
}

function legCost(s,p,from,to){
 return ex.journey(s,p,to,1)+surcharge(from,to)
}
function travelWindow(s){
 return Math.min(s.live?(s.last-s.round)*80+s.time:s.time,(s.stop??Infinity)-s.tick)
}
function journeys(s,p,route){
 const baseMax=p.role===0?2:1,far=Math.min(baseMax+2,route.length)
 const free=s.mode&&ex.level(p,'R2')===2&&p.kit.compass!==s.round
 function plan(n,pass){
   const to=route[n-1]
   const legs=route.slice(0,n).map((id,i)=>legCost(s,p,route[i-1]||p.city,id))
   const base=legs.reduce((a,b)=>a+b,0)
   const captainSaving=s.live&&!s.mode&&p.role===0&&n>=2?limits.captainSaving:0
   const duration=Math.max(2,base-captainSaving-(pass==='ticket'?limits.ticketSaving:0))
   return {to,n,legs,pass,base,captainSaving,duration,hours:durationFor(s,p,duration,true)}
 }
 const normal=plan(Math.min(route.length,baseMax))
 if(free&&far>baseMax)return [plan(far,'compass'),normal]
 if(!s.live)return far>baseMax&&p.items.includes('ticket')?[plan(far,'legacy')]:[normal]
 return far>=2&&!free&&p.items.includes('ticket')?[plan(far,'ticket'),normal]:[normal]
}

// Estimate successive departures without spending a player's real ticket or idle reserve.
export function travelHours(s,p,city){
 return estimateJourney(s,p,city).hours
}

// Keep the arrival reserve for a follow-up action, without touching the real seat.
export function estimateJourney(s,p,city){
 const q={...p,city:p.busy?.to||p.city,kit:p.kit&&{...p.kit}}
 const route=path(q.city,city)
 let elapsed=0,tickets=0
 while(route.length){
   const leg=journeys(s,q,route)[0]
   elapsed+=durationFor(s,q,leg.duration,true,true)
   if(leg.pass==='compass')q.kit.compass=s.round
   if(leg.pass==='ticket'||leg.pass==='legacy'){
     q.items=[...q.items]
     spend(q,'ticket');tickets++
   }
   q.city=leg.to
   route.splice(0,leg.n)
 }
 return {hours:elapsed,tickets,pool:q.pool}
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
    const needed=r.phase==='strength'?Math.max(site.enemy,r.foe.damage):r.cumulative&&!r.seaJob?goal(s)-s.seal:r.need
    const passed=s.live&&hits(r.dice)>=needed
    if(!s.live&&!p.bot&&!passed&&fail&&!r.assisted){
      const helper=s.players.findIndex(q=>q.bot&&q.traitor===p.traitor&&alive(q)&&!q.aid&&q.clues>0)
      if(helper>=0)add('requestAid','请'+playerName(s.players[helper])+'支援','人机消耗自己的 1 条线索，重掷首颗失败骰',null,{who:helper})
    }
    add('reroll','重掷 · 1 线索','重掷全部失败骰 · 每次检定一次',passed?'已通过':r.rerolled?'本次已重掷':!fail?'无失败骰':p.clues<1?'线索不足':null)
    if(p.items.includes('charm'))add('use','使用护符',items.charm.desc,passed?'已通过':!fail?'无失败骰':null,{item:'charm'})
    const fear=r.phase==='fear'
    add('confirm',fear?(p.san<=fearLoss(r)&&!p.items.includes('tonic')?'接受结果':'迎击'):'确认结果',r.desc)
    if(r.phase)for(const a of list)a.cmd.phase=r.phase
    return list
  }
  if(p.ready){
    if(s.live)return list
    add('ready','取消准备','继续行动')
    return list
  }
  const cost=(!s.live&&!p.ap?'行动点已用完':null)
  function check(type,label,skill,desc,disabled,extra=0){
    const bonus=assistance(s,p)
    const base=type==='fight'?ex.fightPool(s,p):role.stats[skill]+extra+(s.mode&&['investigate','close'].includes(type)?ex.bonus(p,skill):0)
    const dice=base+bonus
    add(type,label,skills[skill]+' '+dice+' 骰 · '+desc,cost||disabled)
    list.at(-1).stat=skills[skill]
    list.at(-1).pool=dice
    list.at(-1).bonus=bonus
    list.at(-1).need=type==='fight'?site.enemy:type==='task'?taskNeed(s):type==='investigate'&&s.live?clue(s,p.city).need:1
  }
  if(selected!==p.city&&ids.includes(selected)){
    const route=path(p.city,selected)
    for(const plan of journeys(s,p,route)){
      const {to,pass,duration,n,hours}=plan
      const ticket=pass==='ticket'
      const label=(ticket?'联程至':pass==='compass'?'免票至':'前往')+cityName(to)
      const via=n===1?corridor(p.city,to)[0]:'经'+route.slice(0,n-1).map(cityName).join('、')
      plan.via=via
      const desc=preview(s,p,duration,true)+(plan.captainSaving?' · 航线精通省 '+plan.captainSaving+' 小时':'')+(ticket?' · 联程票 −1':pass==='compass'?' · 罗盘免联程票':'')+(n<route.length?' · 分段抵达':'')
      add('move',label,desc,cost||(travelWindow(s)+boundary<hours?'终局前无法抵达':null),ticket?{to,item:'ticket'}:{to})
      list.at(-1).trip=plan
    }
  }
  if(s.live)s.players.forEach((q,who)=>{
    if(q.city===p.city&&needsCare(p,q)){
      const severe=!!q.down?.severe
      const hpHeal=severe?RECOVER.severeHeal+(ex.level(p,'A2')?1:0):(ex.level(p,'A2')?3:RECOVER.normalHeal)
      const sanHeal=severe?RECOVER.severeHeal:RECOVER.normalHeal
      add('rescue',(alive(q)?'照护':'救援')+playerName(q),'耗时 '+preview(s,p,ex.level(p,'A2')===2?6:8)+' · 体力 +'+hpHeal+' 理智 +'+sanHeal+(severe?' · 重伤需救助':'，可解除失能'),null,{who})
    }
  })
  if(canSwitch(s,p))
    add('betray','加入教团','公开转为敌对阵营，目标改为护送祭品并在孟买完成召唤')
  if(site.enemy){
    check('fight',site.wave?'迎击敌群':'迎战敌人',3,'每成功抵 1 点伤害并削减 1 韧性',site.wave&&p.traitor?'敌对阵营':null)
    if(s.live&&!site.wave){
      const a=list.at(-1)
      a.will=enemyAt(s,p.city).horror?role.stats[4]+ex.bonus(p,4):0
      a.desc=(a.will?'意志 '+a.will+' 骰 · ':'')+'力量 '+a.pool+' 骰'
    }
  }else{
    const task=!seaFinal(s)&&activeTasks(s).find(t=>t.city===p.city)
    if(!p.traitor)for(const c of jobsAt(s,p.city)){
      const penalty=c.loss==='delay'?'额外耽搁 2 小时':c.loss==='hp'?'体力 −1':'理智 −1'
      const blocked=s.seal+s.players.filter(q=>q.roll?.seaJob).length>=goal(s)-1&&s.sites.hawaii.enemy?'最后一点须先清除檀香山守敌':null
      check('task',c.action,c.skill,'通过推进 1 · 失败'+penalty,blocked,Math.min(1,ex.bonus(p,c.skill)))
      const a=list.at(-1)
      a.cmd.item=c.id
      Object.assign(a,{seaJob:true,cumulative:true,taskIndex:4,need:1,result:{reward:'远征进度 +1',penalty,loss:c.loss,amount:c.amount}})
    }
    const lead=caseLead(s,i)
    if(lead?.open&&lead.city===p.city){
      add('fieldwork',lead.label,preview(s,p,lead.duration)+' · '+lead.effect)
      list.at(-1).duration=lead.duration
    }
    for(const [kind,[label,effect,stats]] of availableDuties(s,i,p.city)){
      const stat=stats.reduce((a,b)=>role.stats[a]>=role.stats[b]?a:b)
      const duration=10-role.stats[stat]
      add(kind,label,skills[stat]+' · '+preview(s,p,duration)+' · '+effect,null,{item:String(s.cycle||0)})
      list.at(-1).duration=duration
    }
    if(!p.traitor&&s.shipment&&!s.shipment.attempted&&[s.shipment.from,'mumbai'].includes(p.city))
      check('intercept','拦截货箱',1,'全队限 1 次 · 成功扣货 · 失败理智 −1')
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
      check('task',task.label,task.skill,'累计 '+s.seal+'/'+goal(s)+' · '+ritualStatus(s)+' · 每颗成功骰 +1',null,taskPool(s,role,task,p)-role.stats[task.skill]+Number(s.prepared?.focus!=null))
      if(s.lockUntil>s.tick+1e-6){
        list.at(-1).disabled='下次发起还需 '+hours(s.lockUntil-s.tick)
        list.at(-1).label+=' · '+hours(s.lockUntil-s.tick)
      }
      list.at(-1).taskIndex=task.index
      list.at(-1).cumulative=true
      list.at(-1).need=1
    }else if(task){
      check('task',task.label,task.skill,'需 '+taskNeed(s)+' 成功，失败失去 1 理智',null,taskPool(s,role,task,p)-role.stats[task.skill])
      list.at(-1).taskIndex=task.index
    }
    if(s.arc===null||s.live&&!task&&!p.traitor){
      const lead=clue(s,p.city),result=findings(p,lead.card)
      check('investigate','调查',skills.indexOf(inquiries[lead.card].skill),'需 '+(s.live?lead.need:1)+' 成功 · '+result.reward+' · 失败'+result.penalty,investigationBlock(s,p.city)||(!s.live&&p.used.includes('investigate')?'已调查':null))
      list.at(-1).result=result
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
  if(win&&s.arc===0&&s.live)for(const p of s.players)p.roll=null
  s.win=win&&!heretic
  s.hereticWin=heretic
  log(s,reason,win||heretic?'success':'danger')
}

export function encounter(s,city,type,item){
  if(type==='relay'&&relay(s)?.[0]===city&&!s.end){
    return ['seaRelay','cultRelay','gateRelay'][s.arc]
  }
  if(type==='supply'&&s.live)return s.caches.find(c=>c.city===city)?.card
  if(type==='pact')return 'sponsor'
  const arc=['sea','cult','gate'][s.arc]
  if(type==='investigate')return clue(s,city).card
  if(type==='task'){
    if(seaFinal(s))return jobsAt(s,city).find(c=>c.id===item)?.id
    const t=activeTasks(s).find(t=>t.city===city)
    if(s.arc===2&&t?.index===4)return 'gateLondon'
    return t&&arc+Math.min(t.index+1,5)
  }
  if(type==='fight')return enemyAt(s,city).id
  return {close:s.sites[city]?.gateCard||'seal',supply:'crate',rest:'rest',pact:'sponsor',escort:'escort',intercept:'intercept',summon:'summon'}[type]
}
function changeDie(s,roll,reason,value){
  const index=roll.dice.findIndex(x=>x<5)
  const from=roll.dice[index]
  roll.dice[index]=value
  const text=reason+' · 第 '+(index+1)+' 颗 '+(from===value?'仍为 ':'改为 ')+value+' 点'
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
  if(s.mode&&s.players[i]){
    const p=s.players[i]
    if(type==='equip')return ex.equip(s,p,cmd,log)
    if(s.mode>=2&&['guard','build'].includes(type))return ex.defend(s,p,cmd,log)
  }
  const opt=actions(s,i,to).find(a=>!a.disabled&&a.cmd.type===type&&a.cmd.item===item&&a.cmd.who===who&&a.cmd.to===to)
  if(!opt||cmd.phase&&cmd.phase!==opt.cmd.phase)return false
  const p=s.players[i], site=s.sites[p.city], name=playerName(p)
  const card=encounter(s,p.city,type,item)
  if(type==='ready'){p.ready=!p.ready;return true}
  if(type==='requestAid')return act(s,who,{type:'aid',who:i})
  if(type==='confirm'){resolve(s,p,false);return true}
  if(type==='use'){
    if(item==='charm'){
      spend(p,item)
      changeDie(s,p.roll,name+'使用护符',6)
      if(p.roll.phase==='fear')p.roll.fearAnimation=1
      return true
    }
    log(s,name+takeMedicine(p,item),'success')
    s.logs.at(-1).medicine=i
    return true
  }
  if(type==='aid'||type==='reroll'){
    const q=type==='aid'?s.players[who]:p
    if(type==='aid'){p.aid=true;q.roll.assisted=true}
    else{
      if(q.roll.rerolled)return false
      q.roll.rerolled=true
      if(q.roll.phase==='fear')q.roll.fearAnimation=1
    }
    p.clues--
    const reason=(p.bot?'人机·':'')+name+(q!==p?'支援'+playerName(q):'重掷')+'（线索 −1）'
    if(type==='reroll'){
      const indices=[]
      q.roll.dice.forEach((x,idx)=>{
        if(x>=5)return
        const to=rand(s,6)+1
        q.roll.dice[idx]=to;indices.push(idx)
      })
      const gained=indices.filter(i=>q.roll.dice[i]>=5).length
      q.roll.changes.push({indices,text:'线索 −1 · 重掷 '+indices.length+' 颗，其中 '+gained+' 颗成功'})
    }else changeDie(s,q.roll,reason,rand(s,6)+1)
    return true
  }
  if(type==='betray'){
    p.traitor=true
    if(p.kit){
      p.kit.find=null
      for(const t of Object.values(s.sites))if(t.wave?.guard===i)t.wave.guard=-1
    }
    dispatch(s,name+'公开加入教团 · 伦敦、上海各有一箱祭品待运往孟买')
    s.logs.at(-1).type="betray"
    return true
  }
  const hp=p.hp,san=p.san
  if(!s.live)p.ap--
  else p.cool=durationFor(s,p,opt.duration??(type==='relay'&&s.awake?limits.resist:type==='rescue'&&ex.level(p,'A2')===2?6:durations[type]||0),false,true)
  p.used.push(type)
  if(type==='fieldwork'){
    const lead=caseLead(s,i)
    s.fieldwork=true
    s.fieldApplied=false
    if(s.arc===1&&s.ritual>0){s.ritual--;s.guardSpent=true}
    dispatch(s,cityName(p.city)+' · '+name+'　'+branches[s.arc].report,'success')
    Object.assign(s.logs.at(-1),{type,actor:i,city:p.city,card:lead.id})
    return true
  }else if(Object.hasOwn(duties,type)){
    s.prepared??={}
    s.prepared[type]=i
    const reply=s.arc===2?{focus:'东京收到了伦敦核对过的敲击时刻。',ward:'测绳已经系牢，松手也不会被拖进门里。',rally:'波士顿发来的底片上，重影交叠的地方已用红笔圈出。'}:
      {focus:'座椅底下的黄铜支管已用粉笔标出，孟买同伴下一次更好下手。',ward:'两侧过道有人守住，台下齐诵的应答声一时传不进后台。',rally:'核过票根座号的急电已转交孟买同伴，暗门旁的管路对上号了。'}
    log(s,name+' · '+reply[type],'success')
    return true
  }else if(type==='relay'){
    if(s.awake)s.waveState='blocked'
    s.supported=true
    dispatch(s,cityName(p.city)+' · '+name+'　'+['航标已转向外海。','货栈扣下了这批面具。','外门的锁销已经装好。'][s.arc],'success')
    Object.assign(s.logs.at(-1),{type,card,city:p.city,actor:i,wave:s.awake?s.wave+1:0})
    return true
  }
  if(type==='rescue'){
    const q=s.players[who], h=q.hp, m=q.san, severe=!!q.down?.severe
    const hpHeal=severe?RECOVER.severeHeal+(ex.level(p,'A2')?1:0):(ex.level(p,'A2')?3:RECOVER.normalHeal)
    const sanHeal=severe?RECOVER.severeHeal:RECOVER.normalHeal
    heal(q,hpHeal,sanHeal)
    q.down=null
    if(severe&&q.bot&&!s.mode)q.rescuedAt=s.tick
    ex.award(s,p,'rescue:'+who+'-'+s.round)
    if(site.wave?.attacks.includes(who))ex.contribute(site.wave,i)
    if(q.ready){q.ready=false;q.cool=0}
    log(s,cityName(p.city)+' · '+name+'救助了'+playerName(q)+(severe?'（重伤）':'')+' · 体力 +'+(q.hp-h)+' 理智 +'+(q.san-m),'success')
    Object.assign(s.logs.at(-1),{city:p.city,care:who})
    return true
  }
  if(type==='move'){
    const {pass,duration}=opt.trip
    if(pass==='compass')p.kit.compass=s.round
    else if(pass==='ticket'||pass==='legacy')spend(p,'ticket')
    const total=durationFor(s,p,duration,true,true)
    p.busy={to,total,left:total,route:path(p.city,to),legs:opt.trip.legs}
    log(s,name+(pass==='ticket'?'使用联程票前往':'前往')+cityName(to)+' · '+hours(total))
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
    const {pool,need}=opt
    let desc=type==='fight'?'每颗成功骰削减 1 韧性，未抵消的伤害扣体力，恐惧可能扣理智。':'失败失去 1 理智。'
    const r={changes:[],card,type,title:opt.label,stat:opt.stat,desc,need,base:pool-opt.bonus,bonus:opt.bonus,dice:[]}
    if(type==='intercept'){
      s.shipment.attempted=true
      r.desc='成功扣货，失败放行。到站时自动结算。'
    }
    if(type==='task'||type==='fight')r.storyBefore=s.serial+1
    if(type==='task')r.index=opt.taskIndex
    if(type==='task')r.desc='失败失去 1 理智，下次获得额外骰。'
    if(opt.seaJob){
      Object.assign(r,{repeat:s.logs.some(l=>l.card===card&&l.kind==='success'),seaJob:true,cumulative:true,result:opt.result,desc:'通过推进 1，失败'+opt.result.penalty+'。'})
    }else if(opt.cumulative){
      s.lockUntil=s.tick+limits.sealInterval
      r.cumulative=true
      r.ward=s.prepared?.ward!=null
      r.desc='每颗成功骰推进 1，'+(r.ward?'零成功也不损失理智。':'零成功失去 1 理智。')
      for(const [kind,who] of Object.entries(s.prepared||{})){
        const [label,effect]=dutiesFor(s)[kind]
        const from=s.arc===2?cityName(Object.keys(posts).find(city=>posts[city]===kind))+' · ':''
        const actor=who==='field'?'前期考察 · ':Number.isInteger(who)&&s.players[who]?playerName(s.players[who]):''
        r.changes.push({index:-1,text:from+actor+label+' · '+effect})
      }
      if(s.prepared?.rally!=null)p.clues++
      s.prepared={}
      s.cycle=(s.cycle||0)+1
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
      r.result=opt.result
      r.desc='成功'+r.result.reward+'，失败'+r.result.penalty+'。'
    }
    if(s.mode){
      r.event=s.serial+'-'+s.tick+'-'+i
      if(type==='fight'&&site.wave){
        r.wave=site.wave.id
        r.desc='每颗成功骰造成 1 伤害，溢出可击退后排。'+(site.wave.attacks.includes(i)?'本次免检恐惧。':'首次交战检定恐惧。')
      }
    }
    r.left=reaction.after
    if(type==='fight'&&s.live&&!site.wave){
      r.foe=enemyAt(s,p.city)
      r.targetId=site.encounterId||0
      r.phase='strength'
      r.desc=opt.desc
      r.need=Math.max(site.enemy,r.foe.damage)
      if(r.foe.horror){
        r.phase='fear'
        r.strength={base:r.base,bonus:r.bonus}
        r.base=opt.will
        r.bonus=0
        r.stat='意志'
        r.need=r.foe.horror
        r.fearLeft=limits.fearWindow
        r.fearAnimation=1
      }
    }
    r.dice=Array.from({length:r.base+r.bonus},()=>rand(s,6)+1)
    if(r.bonus)r.changes.push({index:-1,text:'同城协查 +'+r.bonus+' 骰'})
    r.naturalSix=r.dice.includes(6)
    p.roll=r
  }
  if(card&&!p.roll)Object.assign(s.logs.at(-1),{card,actor:i,city:p.city})
  return true
}

export const fearLoss=r=>Math.max(0,r.foe.horror-hits(r.dice))
export function fearChoice(p,r){
 return fearLoss(r)>0&&r.dice.some(d=>d<5)&&((p.clues>0&&!r.rerolled)||p.items.includes('charm'))
}
function startStrength(s,p,r){
 r.fear=r.dice
 r.panic=Math.min(p.san,fearLoss(r))
 p.san-=r.panic
 if(!p.san&&p.items.includes('tonic'))r.tonic=takeMedicine(p,'tonic')
 r.fearChanges=r.changes
 r.changes=[]
 r.rerolled=false
 r.dice=[]
 if(!p.san){r.broken=true;return}
 Object.assign(r,r.strength,{phase:'strength',stat:'力量',need:Math.max(s.sites[p.city].enemy,r.foe.damage)})
 if(r.bonus)r.changes.push({index:-1,text:'同城协查 +'+r.bonus+' 骰'})
 r.dice=Array.from({length:r.base+r.bonus},()=>rand(s,6)+1)
 r.naturalSix=r.dice.includes(6)
}
function resolve(s,p,force=true){
  const pending=p.roll, target=s.sites[p.city]
  if(pending.foe){
    if(!target.enemy||pending.targetId!==(target.encounterId||0)||target.wave){
      p.roll=null
      if(!pending.fear)p.cool=0
      log(s,playerName(p)+'的目标已被队友解决，可另选行动')
      if(pending.fear){
        const l=s.logs.at(-1)
        Object.assign(l,{type:'fight',keyFight:true,card:pending.card,city:p.city,actor:s.players.indexOf(p),fear:pending.fear,cancelled:true,changes:pending.fearChanges})
        l.text=cityName(p.city)+' · 队友已击退'+pending.foe.name+(pending.panic?' · 理智 −'+pending.panic:'')+(pending.tonic?' · '+pending.tonic:'')
      }
      return
    }
    if(pending.phase==='fear'){
      startStrength(s,p,pending)
      if(!pending.broken&&!force)return
    }
  }
  const r=p.roll, {type,dice}=r, site=s.sites[p.city], name=playerName(p)
  p.roll=null
  const keyFight=relay(s)?.[0]===p.city||s.targets.includes(p.city)||site.gate||s.shipment?.from===p.city||!!s.shipment&&p.city==="mumbai"
  const first=s.logs.length
  try { resolveRoll(s,p,r,site,name,dice,type,first) }
  finally {
    const l=s.logs[first]
    if(l&&type==='investigate'&&r.result){
      const ok=l.kind==='success'
      const effect=ok?'线索 +'+r.result.clues:r.result.loss==='-'?'':r.result.penalty
      l.receipt=[r.title+(ok?'已核实':'未核实'),effect,l.dose].filter(Boolean).join(' · ')
    }
    if(l&&r.storyBefore!=null&&l.kind!=='info')l.storyBefore=r.storyBefore
    if(l&&r.card&&l.kind!=='info')Object.assign(l,{type,index:r.index??null,keyFight,repeat:!!r.repeat,card:r.card,actor:s.players.indexOf(p),city:p.city,dice,need:r.need,find:r.find||null,fear:r.fear||null,broken:!!r.broken,changes:[...(r.fearChanges||[]).map(c=>({...c,text:"意志 · "+c.text})),...r.changes],delivered:s.deliveries})
  }
}
function resolveRoll(s,p,r,site,name,dice,type,first){
  let n=hits(dice)
  const prefix=cityName(p.city)+' · '+name+' '
  if((type==='task'&&(s.progress.includes(r.index)||s.live&&s.awake&&!r.cumulative))||(type==='close'&&!site.gate)||(type==='fight'&&!site.enemy)){
    if(!s.live)p.ap++
    p.cool=0
    log(s,name+'的目标已被队友解决，可另选行动')
    return
  }
  let protectedClose=false
  if(type==='close'&&s.mode&&n<r.need&&ex.level(p,'R1')===2&&p.kit.seal!==s.round){
    p.kit.seal=s.round
    protectedClose=true
    const idx=dice.findIndex(x=>x<5)
    if(idx>=0){
      const from=dice[idx],to=rand(s,6)+1
      dice[idx]=to
      r.changes.push({index:idx,text:'旧印自动保护 · 第 '+(idx+1)+' 颗 '+(from===to?'仍为 ':'改为 ')+to+' 点'})
    }
    n=hits(dice)
  }
  if(s.mode&&['close','investigate','task'].includes(type)){
    if(n>=r.need&&!p.traitor&&(type!=='task'||!isFinal(s)))r.find=ex.discover(s,p,type)
    ex.award(s,p,type+':'+(type==='task'?r.index:p.city+'-'+s.round),n>=r.need)
  }
  if(type==='fight'){
    if(r.broken){
      log(s,prefix+'理智 −'+r.panic,'danger')
    }else{
      // Siege waves and pre-v15 pending rolls still resolve fear at the end.
      let panic=0
      if(!r.foe&&!site.wave?.attacks.includes(s.players.indexOf(p))){
        r.fear=Array.from({length:roles[p.role].stats[4]+ex.bonus(p,4)},()=>rand(s,6)+1)
        panic=hits(r.fear)?0:1
      }
      const hurt=Math.max(0,(r.foe?.damage??Math.min(2,site.enemy))-n)
      if(s.mode)ex.battle(s,p,r,n,panic,log)
      else{
        p.hp=Math.max(0,p.hp-hurt);p.san-=panic
        const before=site.enemy
        site.enemy=Math.max(0,site.enemy-n)
        if(r.foe)log(s,prefix+battleResult(r,before,site.enemy,hurt),site.enemy?'danger':'success')
        else log(s,prefix+(site.enemy?'敌人剩 '+site.enemy+' 韧性':'敌人已清除')+' · 体力 −'+hurt+' 理智 −'+panic,site.enemy?'danger':'success')
      }
      record(s,p.city,type,1,!site.enemy,s.logs[first].id)
      if(!site.enemy)delete site.foe
      if(!site.enemy)for(const q of s.players)if(q.city===p.city&&q.roll?.foe)resolve(s,q)
    }
  }else if(r.cumulative&&n>=r.need){
    const gain=Math.min(r.seaJob?1:n,goal(s)-s.seal)
    s.seal+=gain
    log(s,prefix+r.title+'　'+(r.seaJob?'远征':'进度')+' '+s.seal+'/'+goal(s),'success')
    if(r.seaJob){
      const reply={
        seaPlate:'舵手读过悉尼的电报，把灯光压低了些，沿着石阶数到第三级，便叫轮机房等他的铃。',
        seaMail:'听说邮船已经改道，大副便叫人收起引航灯，免得再把别的船招来。',
        seaKey:'旧金山转发了避航通告，报务员这才腾出手来，替舵手接通了轮机房。',
        seaNames:'伤员说，司炉工把沿路的白圈都擦干净了，后面抬担架的人只好跟着他的咳嗽声走。'
      }[r.card]
      const firstReply=reply&&!s.logs.some(l=>l.reply&&l.card===r.card)
      if(firstReply)s.logs[first].reply=reply
      else if(reply&&s.seal===goal(s))s.logs[first].reply='报务员把最后一份电报送上驾驶台，舵手看完，伸手拉响了车钟。'
      if(firstReply&&s.seal<goal(s))log(s,reply,'success')
    }
    if(s.seal===goal(s)){
      s.progress.push(r.index);refresh(s)
      finish(s,r.seaJob?(s.awake?'远征船已脱离拉莱耶。':'石门合拢，远征船已离岸。'):arcs[s.arc].god+(s.awake?'的化身已被驱逐，调查员胜利。':'的降临被阻止，调查员胜利。'),true)
    }else s.logs[first].partial=true
  }else{
    if(type==='investigate'){
      record(s,p.city,type,r.arc,n>=r.need)
      if(n>=r.need)p.clues+=r.result?.clues??(p.role===1?2:1)
    }
    if(type==='close')record(s,p.city,type,2,n>=r.need)
    if(n<r.need){
      if(r.result){
        const {loss,amount}=r.result
        if(loss==='delay')p.cool+=amount
        if(loss==='hp'||loss==='san')p[loss]=Math.max(0,p[loss]+amount)
      }else if(!protectedClose&&!r.ward)p.san--
      if(type==='task'&&!r.seaJob)s.tries[r.index]=Math.min(4,(s.tries[r.index]||0)+1)
      log(s,prefix+r.title+' 失败'+(r.result?' · '+r.result.penalty:r.ward?'':protectedClose?' · 旧印挡住了低语':' · 理智 −1'),'danger')
      if(type==='task'&&!r.cumulative&&!r.ward)s.logs[first].sanLoss=1
      if(type==='intercept')arrive(s)
    }else{
      log(s,prefix+r.title+' 成功'+(type==='investigate'?' · 线索 +'+(p.role===1?2:1):'')+(protectedClose?' · 旧印保护':''),'success')
      if(type==='task'){
        s.progress.push(r.index); refresh(s)
        if(s.arc===2&&r.index===4)s.logs[first].stabilized=true
        if(seaFinal(s)){dispatch(s,'檀香山转远征船急电 · 大副又点了一遍名。');s.logs.at(-1).rollcall=true}
        else if(isFinal(s))log(s,gateFinal(s)?'伦敦听敲击，波士顿传底片。东京可以开始收绳了。':cityName(s.targets[0])+' · '+activeTasks(s)[0].label,'danger')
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
  if(type==='fight'&&!site.enemy&&s.threat?.city===p.city)endThreat(s,'clear')
  // A depleted stat can trigger one emergency dose before the injury check.
  for(const [item,{stat}] of Object.entries(medicines)){
    if(p[stat]===0&&p.items.includes(item)){
      s.logs[first].dose='自动'+takeMedicine(p,item)
      s.logs[first].text+=' · '+s.logs[first].dose
      s.logs[first].medicine=s.players.indexOf(p)
    }
  }
  if(!alive(p)){
    const i=s.players.indexOf(p)
    const cause=p.hp<=0&&p.san<=0?'both':p.hp<=0?'hp':'san'
    const severe=s.arc!==null
    const selfHours=severe?0:(['fight','intercept','escort','summon'].includes(type)?RECOVER.combat:RECOVER.self)
    const lost=[]
    if(severe){
      if(p.items.length){
        const pick=mix(s.origin^mix(s.serial*31+i+7))%p.items.length
        const [gone]=p.items.splice(pick,1)
        lost.push(items[gone].name)
      }
      if(p.kit){
        const ids=Object.keys(p.kit.equip)
        if(ids.length){
          const id=ids[mix(s.origin^mix(s.serial*37+i+13))%ids.length]
          delete p.kit.equip[id]
          lost.push(ex.gear[id]?.[0]||id)
        }
      }
    }
    p.ready=true
    p.down={cause,severe,until:severe?null:s.tick+selfHours,event:type}
    dispatch(s,cityName(p.city)+' · '+name+(cause==='hp'?'体力耗尽':cause==='san'?'理智耗尽':'体力与理智耗尽')+
      (severe?'，身受重伤，只能等待队友救助':'，暂时无法行动，约 '+selfHours+' 小时后可自行恢复，或等待队友救助')+
      (lost.length?' · 遗失 '+lost.join('、'):'')+(s.doom?' · 末日 −1':''))
    Object.assign(s.logs.at(-1),{city:p.city,fallen:i,fallenCause:type})
    s.doom=Math.max(0,s.doom-1)
    const canSelf=s.players.some(q=>q.down&&!q.down.severe)
    if(!s.players.some(alive)&&!canSelf)finish(s,'全体调查员失能。')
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
      deployEnemy(s,city)
    }
    log(s,s.targets.map(cityName).join('、')+'的调查受敌人阻拦','danger')
  }
  log(s,'揭幕 · '+arcs[s.arc].god+(inherited?' · 「'+firstTaskLabel(s.arc)+'」已完成':''),'reveal')
}

export function gateCount(s){
 const size=Math.max(2,s.players.length)
 if(s.round%2===0)return limits['even'+size]
 return limits['odd'+size]+(s.difficulty===2?limits.nightExtra*(size===6?2:1):0)
}

function awaken(s){
  if(s.awake||s.end)return
  if(s.arc===null)reveal(s)
  endThreat(s,'cancel')
  s.awake=true
  if(s.live){
    const parallelMissing=[0,1,2].filter(k=>!s.progress.includes(k)).length
    const midMissing=tasks[s.arc].slice(3,-1).some((_,d)=>!s.progress.includes(3+d))?1:0
    s.debt=limits.debtCost*Math.min(limits.debtCap,parallelMissing+midMissing)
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
  if(s.mode>=2)ex.deploy(s,0,log)
  const defended=[]
  if(s.live)for(const city of s.targets){
    const t=s.sites[city]
    if(t.wave)continue
    if(!t.enemy)deployEnemy(s,city)
    const reduced=s.fieldwork&&(s.arc!==0||!s.fieldApplied)
    t.enemy=Math.max(3,t.enemy)-Number(!!reduced)
    if(reduced&&s.arc===0)s.fieldSpent=s.fieldApplied=true
    if(s.marks?.length){s.marks.shift();t.enemy--;defended.push(cityName(city))}
  }
  if(s.marks)s.marks=[]
  dispatch(s,arcs[s.arc].god+'已觉醒 · 剩余 '+remaining(s)+' 小时'+(s.live?' · '+cityName(s.targets[0])+'守敌韧性 '+s.sites[s.targets[0]].enemy:'')+(defended.length?' · 守城印减免 '+defended.join('、'):''))
  s.logs.at(-1).awakening=true
}

function responders(s,city,budget=s.time){
 return s.players.map((p,i)=>({p,i,eta:Math.max(p.cool,p.busy?.left||0)+travelHours(s,p,city)}))
  .filter(x=>alive(x.p)&&!x.p.traitor&&x.eta<budget-boundary).sort((a,b)=>a.eta-b.eta)
}
function warnThreat(s,budget){
 const kind=s.arc===null?0:s.arc+1
 if(kind===2&&s.ritual>=limits.ritualCap)return
 const candidates=ids.filter(id=>{
   const t=s.sites[id]
   if(kind&&t.foe&&t.foe!==['','seafoe','cultfoe','gatefoe'][kind])return false
   if(kind===1&&(id==='hawaii'||!responders(s,id,budget).length))return false
   return t.enemy&&!t.wave&&(kind||!t.gate)&&(s.players.length>2||responders(s,id,budget).length)
 })
 const outside=candidates.filter(id=>!s.targets.includes(id))
 const pool=outside.length?outside:candidates
 if(!pool.length)return
 const city=pool[mix(s.origin^mix(s.round+1700))%pool.length]
 const w={city,kind,card:threats[kind].id}
 if(!kind)w.effect='当地将开启异界之门'
 if(kind===1){
   const target=s.sites.hawaii
   if(target.enemy>=3||target.wave)return
   w.to='hawaii'
   w.until=s.tick+budget
   if(target.enemy<2&&responders(s,city,budget/2).length)w.first=s.tick+budget/2
   s.seaWarning=s.round
   w.effect=cityName(w.to)+'的守敌将多 1 点韧性'
 }
 if(kind===2)w.effect='祭坛上会再亮一盏灯，阻止仪式所需进度 +1'
 if(kind===3){
   const gates=ids.filter(id=>s.sites[id].gate)
   const distance=p=>Math.min(...(gates.length?gates:[city]).map(id=>path(p.city,id).length))
   w.victims=s.players.map((_,i)=>i).filter(i=>alive(s.players[i])&&!s.players[i].traitor)
     .sort((i,j)=>distance(s.players[i])-distance(s.players[j])).slice(0,Math.floor(s.players.length/2))
   if(!w.victims.length)return
   w.effect=w.victims.map(i=>playerName(s.players[i])).join('、')+'将失去 1 点理智（最低留 1 点）'
 }
 s.threat=w
 dispatch(s,cityName(city)+' · '+threats[kind].title+(kind===1?(w.first?' · 敌人分两批出发，首批 ':' · 敌人将在 ')+threatRemaining(s)+' 小时后动身，'+w.effect:' · 危机时若仍有守敌，'+w.effect))
 Object.assign(s.logs.at(-1),{type:'warning',city,card:w.card})
 w.id=s.serial
}
export function threatRemaining(s){
 return Math.max(0,Math.ceil((s.threat?.first??s.threat?.until??(s.tick+s.time))-s.tick-boundary))
}
function advanceConvoy(s){
 const w=s.threat
 if(!w?.until)return
 while(s.threat&&s.tick+boundary>=(w.first??w.until))endThreat(s)
}
export function warded(s){
 return !!(s.threat?.kind&&s.fieldwork&&!s.guardSpent)
}
function endThreat(s,result){
 const w=s.threat
 if(!w)return
 const {city,kind,card}=w
 if(!result&&!s.sites[city].enemy)result='clear'
 if(!result&&kind===1&&(s.sites[w.to].wave||s.sites[w.to].enemy>=3))result='full'
 const another=w.first&&!result
 if(!result&&warded(s)){result='ward';s.guardSpent=true}
 let text
 if(result)text=({full:'货站已停运',clear:'危机解除',ward:branches[kind-1]?.guarded,cancel:'古神已醒'})[result]
 else if(!kind){
   openGate(s,city)
   text='异界之门已开'
 }else if(kind===1){
   const t=s.sites[w.to]
   if(!t.wave)deployEnemy(s,w.to,1)
   text=cityName(w.to)+' · 守敌韧性 '+t.enemy
 }else if(kind===2){
   s.ritual=Math.min(limits.ritualCap,s.ritual+1)
   text='阻止仪式　'+s.seal+'/'+goal(s)
 }else{
   const hurt=[]
   for(const i of w.victims){
     const p=s.players[i]
     if(alive(p)&&!p.traitor&&p.san>1){p.san--;hurt.push(playerName(p))}
   }
   text=hurt.length?hurt.join('、')+' 理智 −1':'电话那头只剩下杂音'
 }
 dispatch(s,cityName(city)+' · '+threats[kind].title+' · '+text,result?'success':'danger')
 Object.assign(s.logs.at(-1),{type:'threat',city,card,result:result||'hit'})
 if(another&&s.sites[w.to].enemy<3){
   delete w.first
   s.logs.at(-1).text+=' · 下一批还有 '+threatRemaining(s)+' 小时'
 }else s.threat=null
}
// Only gates already open before the crisis draw and midnight event count.
export function gatePressure(s){
  const open=ids.filter(id=>s.sites[id].gate)
  const loss=!s.awake&&(s.live||s.round%2===0)?Math.min(s.doom,open.length):0
  return {open,loss}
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
  const {open,loss}=gatePressure(s)
  s.doom-=loss
  if(loss)log(s,open.map(cityName).join('、')+'的门仍然敞着。末日 −'+loss,'danger')
  const tideBreak=!s.awake&&!s.doom&&s.fieldwork&&(s.arc!==0||!s.fieldApplied)
  if(!s.doom)awaken(s)
  advanceConvoy(s)
  if(s.threat)endThreat(s)
  if(s.round>=s.last){finish(s,s.awake?'觉醒倒计时耗尽。':'神话牌耗尽，调查失败。');return}
  let count=s.live?gateCount(s):Number(s.round%3===0)
  if(s.mode>=2)count=ex.deploy(s,Math.min(count,ids.filter(id=>!s.sites[id].gate).length),log)
  const skipped=[]
  for(let j=0;j<count;j++){
    const free=ids.filter(id=>!s.sites[id].gate&&!s.sites[id].wave&&!skipped.includes(id))
    if(!free.length)break
    const city=draw(s,0,free)
    if(s.marks?.includes(city)){skipped.push(city);log(s,cityName(city)+' · 守城印抵消开门','success');continue}
    openGate(s,city)
    log(s,cityName(city)+'出现异界之门','danger')
    s.logs.at(-1).gateArt=s.sites[city].gateCard
  }
  if(s.marks)s.marks=[]
  const candidates=(s.live&&s.targets.length?s.targets:ids).filter(id=>!s.sites[id].wave)
  const city=draw(s,0,candidates.length?candidates:ids.filter(id=>!s.sites[id].wave))
  const site=s.sites[city]
  if(!tideBreak||!s.targets.includes(city)){
    const n=s.players.length
    if(s.awake||n<3)deployEnemy(s,city)
    else{
      const bonus=n>=5?limits.crisisLarge:limits.crisisMid
      deployEnemy(s,city,site.enemy?1:enemyAt(s,city).toughness+bonus,limits.crisisCap)
    }
  }
  log(s,cityName(city)+'出现'+enemyAt(s,city).name+' · 韧性 '+site.enemy,'danger')
  s.round++; s.time=80; s.botTime=3
  if(s.live)deal(s)
  for(const p of s.players){
    if(p.kit){p.kit.done={};p.kit.earned=0}
    if(!alive(p))continue
    p.ready=false;if(!s.live)p.ap=2;p.used=[];p.aid=false
  }
}

export function bot(s,i){
  const p=s.players[i]
  if(!p||p.ready||p.busy||p.cool>0&&!p.roll)return
  const auto=q=>p.bot?q.bot:true
  const humanPlayer=q=>p.bot&&!q.bot
  const opts=actions(s,i,p.city)
  const use=type=>{
    const c=opts.find(a=>a.cmd.type===type&&!a.disabled)
    return c&&act(s,i,c.cmd)
  }
  if(p.roll){
    const reserve=p.roll.phase==='fear'&&p.clues===1&&p.san>fearLoss(p.roll)
    if(hits(p.roll.dice)<p.roll.need&&((!reserve&&use('reroll'))||use('use')))return
    use('confirm');return
  }
  if(!s.live&&!p.ap){use('ready');return}
  if(p.kit&&p.kit.bot){
    const choices=ex.catalog(s,p).filter(x=>!x.reason&&(!x.old||x.kind==='upgrade'||x.kind==='find'&&ex.level(p,x.old)===1))
    const o=choices.find(x=>x.kind==='find')||choices.find(x=>x.kind==='upgrade'&&x.id.startsWith('W'))||
      choices.find(x=>x.kind==='buy'&&(x.id==='W1'||x.id==='A1'&&ex.bonus(p,3)>=2))
    if(o)ex.equip(s,p,o.cmd,log)
  }
  if((p.hp<3||p.san<3)&&use('rest'))return
  // Only recently rescued bots reconsider fighting. Never change player action legality.
  if(s.live&&!s.mode&&p.rescuedAt!=null&&s.tick-p.rescuedAt<=20&&(p.hp<3||p.san<3)&&s.sites[p.city].enemy){
    const covered=s.players.some(q=>q!==p&&q.city===p.city&&q.traitor===p.traitor&&
      alive(q)&&!q.busy&&!q.background&&q.hp>=3&&q.san>=3)
    if(covered||(!isFinal(s)&&s.threat?.city!==p.city)){
      for(const [a,b] of links){
        const to=a===p.city?b:b===p.city?a:null
        if(!to||s.sites[to].enemy||s.threat?.city===to)continue
        const exit=actions(s,i,to).find(x=>x.cmd.type==='move'&&x.cmd.to===to&&!x.cmd.item&&!x.disabled)
        if(exit&&act(s,i,exit.cmd))return
      }
    }
    const drug=opts.find(x=>x.cmd.type==='use'&&!x.disabled&&p[medicines[x.cmd.item].stat]<3)
    if(drug&&act(s,i,drug.cmd))return
  }
  const hurtMate=s.players.find((q,j)=>j!==i&&q.traitor===p.traitor&&q.down?.severe)
  if(hurtMate){
    const able=s.players.filter(q=>q.traitor===p.traitor&&alive(q)&&!q.ready)
    able.sort((a,b)=>path(a.city,hurtMate.city).length-path(b.city,hurtMate.city).length||s.players.indexOf(a)-s.players.indexOf(b))
    if(able[0]===p){
      if(p.city===hurtMate.city){
        if(use('rescue'))return
      }else{
        const mv=actions(s,i,hurtMate.city).find(a=>a.cmd.type==='move'&&!a.disabled)
        if(mv&&act(s,i,mv.cmd))return
      }
    }
  }
  if(s.mode>=2&&!p.traitor){
    const waves=ids.filter(id=>s.sites[id].wave)
    const guard=waves.find(id=>s.sites[id].wave.guard===i)
    if(guard){
      if(p.city===guard){
        if(use('fight'))return
        ex.defend(s,p,{type:'build',to:guard,item:s.sites[guard].wave.id},log)
        return
      }
      if(!use('fight')){
        const go=actions(s,i,guard).find(x=>x.cmd.type==='move'&&!x.disabled)
        if(go)act(s,i,go.cmd)
      }
      return
    }
  }
  if(s.threat&&(!warded(s)||s.threat.first)&&!p.traitor){
    const city=s.threat.city
    const first=responders(s,city).find(x=>auto(x.p)||x.p.city===city)
    if(first?.i===i){
      if(use('fight'))return
      const mv=actions(s,i,city).find(a=>a.cmd.type==='move'&&!a.disabled)
      if(mv&&act(s,i,mv.cmd))return
    }
  }
  if(seaFinal(s)){
    if(use('fight'))return
    const crew=s.players.filter(q=>auto(q)&&!q.traitor&&alive(q))
    const guard=crew.slice().sort((a,b)=>path(a.city,'hawaii').length-path(b.city,'hawaii').length)[0]
    const mustSail=guard===p&&s.sites.hawaii.enemy
    // Send a specialist ashore only if the ship still has a crew.
    if(!mustSail&&p.city==='hawaii'&&s.seal<goal(s)/2&&s.players.filter(q=>q.city===p.city&&!q.busy&&alive(q)).length>=3){
      const stats=roles[p.role].stats
      const port=stats[1]>=4?'sydney':stats[2]>=4?'sf':null
      if(port&&!s.sites[port].enemy&&!s.players.some(q=>(q.busy?.to||q.city)===port)){
        const move=actions(s,i,port).find(a=>a.cmd.type==='move'&&!a.disabled)
        if(move&&act(s,i,move.cmd))return
      }
    }
    const best=opts.filter(a=>a.seaJob&&!a.disabled).sort((a,b)=>b.pool-a.pool)[0]
    if(!mustSail&&use('relay'))return
    if(!mustSail&&best&&act(s,i,best.cmd))return
    const target=mustSail||s.seal>=goal(s)-1?'hawaii':destinations(s,i).sort((a,b)=>path(p.city,a).length-path(p.city,b).length)[0]
    const move=actions(s,i,target).find(a=>a.cmd.type==='move'&&!a.disabled)
    if(move&&act(s,i,move.cmd))return
  }
  const gate=gateFinal(s)
  const tokyoTeam=gate?s.players.filter(q=>q!==p&&!q.background&&q.traitor===p.traitor&&alive(q)&&(q.busy?.to||q.city)==='tokyo').length:0
  const guardTokyo=gate&&!p.traitor&&s.players.length<=3&&(s.sites.tokyo.enemy>0||tokyoTeam<2)
  const handoff=isFinal(s)&&s.players.some(q=>humanPlayer(q)&&!q.background&&!q.traitor&&alive(q)&&(!gate||q.city==='tokyo'&&!q.busy))
  if(((!guardTokyo||p.city==='tokyo')&&use('fight'))||((!guardTokyo||!s.sites.tokyo.enemy||s.awake)&&use('relay'))||((!handoff||s.live&&s.seal<goal(s)-1)&&use('task'))||(s.arc===null&&use('investigate')))return
  const rescue=opts.find(a=>a.cmd.type==='rescue'&&s.players[a.cmd.who].ready)
  if(rescue){act(s,i,rescue.cmd);return}
  if(!s.awake&&s.doom<6&&use('close'))return
  if(gate&&p.city!=='tokyo'&&posts[p.city]&&use(posts[p.city]))return
  const lead=caseLead(s,i)
  if(lead?.open){
    const range=s.arc===1?3:2
    const candidates=s.players.filter(q=>auto(q)&&!q.traitor&&alive(q)&&path(q.busy?.to||q.city,lead.city).length<=range)
    const cost=q=>Math.max(q.cool,q.busy?.left||0)+travelHours(s,q,lead.city)+fieldTime(s.arc,q).duration
    if(candidates.sort((a,b)=>cost(a)-cost(b))[0]===p){
      if(use('fieldwork'))return
      if(s.doom>2){
        const mv=actions(s,i,lead.city).find(a=>a.cmd.type==='move'&&!a.disabled)
        if(mv&&act(s,i,mv.cmd))return
      }
    }
  }
  if(s.lockUntil>s.tick+1e-6&&(use('focus')||use('ward')||use('rally')))return
  const scout=relay(s)&&s.players.findIndex(q=>auto(q)&&alive(q)&&!q.traitor)===i
  const rank=gate?s.players.filter(q=>auto(q)&&alive(q)&&!q.traitor).indexOf(p):-1
  const vacant=gate&&Object.keys(posts).filter(city=>!s.players.some(q=>humanPlayer(q)&&!q.background&&!q.traitor&&alive(q)&&q.city===city&&!q.busy))
  const targets=gate?[guardTokyo?'tokyo':vacant[rank]||'tokyo']:scout?[relay(s)[0]]:s.arc!==null&&!p.traitor?s.targets:s.arc===null?ids.filter(id=>s.sites[id].checked!==s.round&&id!==p.city):destinations(s,i)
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
  const threshold=[limits.warnEasy,limits.warnNormal,limits.warnNight][s.difficulty]
  if(s.live&&!s.awake&&s.arc===0&&!s.threat&&s.seaWarning!==s.round&&s.time+boundary>=threshold)warnThreat(s,threshold)
  if(s.live&&!s.awake&&s.arc!==0&&!s.threat&&s.time>threshold+boundary&&s.time-dt<=threshold+boundary)warnThreat(s,threshold)
  s.time=Math.max(0,s.time-dt); s.tick+=dt
  for(const [i,p] of s.players.entries()){
    if(!p.down||p.down.severe||p.down.until==null||s.tick+1e-6<p.down.until)continue
    if(p.down.cause==='hp'||p.down.cause==='both')p.hp=Math.max(1,p.hp)
    if(p.down.cause==='san'||p.down.cause==='both')p.san=Math.max(1,p.san)
    p.down=null;p.ready=false;p.cool=0
    log(s,playerName(p)+'恢复行动 '+p.hp+'/'+p.san,'success')
    Object.assign(s.logs.at(-1),{city:p.city,recovered:i})
  }
  pulse(s,dt)
  for(const p of s.players){
    if(s.live&&!p.bot&&available(p)&&p.pool<s.idle.poolCap){
      const canMove=travelWindow(s)+boundary>=durationFor(s,p,ex.journey(s,p,p.city,1),true)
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
    r.left-=dt
    if(r.left<1e-6)resolve(s,p)
    else if(r.phase==='fear'){
      r.fearLeft-=dt
      r.fearAnimation-=dt
      if(r.fearLeft<1e-6||(!fearChoice(p,r)&&r.fearAnimation<1e-6))resolve(s,p,false)
    }
    if(s.end)return
  }
  if(s.time>boundary)advanceConvoy(s)
  if(s.mode>=2){
    ex.expire(s,dt,resolve,log,openGate)
    if(s.end)return
    if(s.time<=32+1e-6&&s.time+dt>32+1e-6){
      ex.warn(s,gateCount(s),path,log)
      const available=s.players.filter(p=>!p.traitor&&!p.ready)
      const bots=available.filter(p=>p.bot)
      for(const id of ids){
        const w=s.sites[id].wave
        if(!w?.warning||!bots.length||available.length<=1)continue
        bots.sort((a,b)=>path(a.city,id).length-path(b.city,id).length)
        w.guard=s.players.indexOf(bots.shift());available.pop()
      }
    }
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
