import {battleResult} from './enemies.js'
import {durationFor} from './pace.js'
import {cities,roles} from './data.js'

import {modes,gear,raids} from './content/gear.js'
import {finds,workshop,siegeRules} from './content/balance.js'
export {modes,gear,raids}
export const modeId=n=>Number.isInteger(n)&&modes[n]?n:0
export const raidArt=(s,active)=>s.arc===0?(active?5:1):s.arc===1?2:3
export function initialize(s,mode){
 if(!modeId(mode))return
 s.mode=mode;s.marks=[];s.battles=0
 for(const p of s.players)p.kit={bot:p.bot,equip:{},merit:0,earned:0,searches:0,find:null,found:false,done:{},seal:null,armor:null,compass:null,nonce:0}
}
export const level=(p,id)=>p.kit?.equip[id]||0
export function bonus(p,k){
 return [Number(!!level(p,'R1')),Number(level(p,'A2')===2),Number(!!level(p,'R2')),
   level(p,'W1')+level(p,'W2')+level(p,'W3'),Number(level(p,'A1')===2)][k]||0
}
export function fightPool(s,p){
 return Math.min(7,roles[p.role].stats[3]+Number(p.role===2)+bonus(p,3)+Number(s.arc===0&&!!level(p,'W3')))
}
export function journey(s,p,to,n){
 const lv=level(p,'R2')
 return (lv===2?2:lv===1?3:4)*n
}
// A personal, independent draw. Reading a card or rerolling never advances it.
export function discover(s,p,type){
 const k=p.kit
 if(!k||p.traitor||k.find||k.found||!finds[type])return null
 k.searches++
 let x=(s.origin^Math.imul(s.players.indexOf(p)+1,0x9e3779b1)^Math.imul(k.searches,0x85ebca6b))>>>0
 x=Math.imul(x^(x>>>16),0x7feb352d)
 x=Math.imul(x^(x>>>15),0x846ca68b)
 x=(x^(x>>>16))>>>0
 if(k.searches<finds.guarantee&&x%100>=finds[type])return null
 k.found=true
 k.find=level(p,'R1')?'R2':level(p,'R2')?'R1':(x&256)?'R1':'R2'
 return {id:k.find,type}
}
export function canEarn(p,key){
 const k=p.kit
 return !!k&&!p.traitor&&k.earned<workshop.income&&k.merit<workshop.cap&&!k.done[key]
}
export function award(s,p,key,success=true){
 const k=p.kit
 if(!k||p.traitor)return
 if(success&&canEarn(p,key)){
   k.done[key]=1;k.merit++;k.earned++
 }
}
export function catalog(s,p){
 const k=p.kit
 if(!k||p.traitor||s.end)return []
 const result=[]
 function option(kind,id,cost=0){
   const old=Object.keys(k.equip).find(x=>x[0]===id[0])
   if(kind==='buy'&&result.some(o=>o.id===id))return
   const reason=p.ready?'失能中':p.busy?'正在赶路':p.roll?'检定中':cost&&(s.arc===null?'揭幕后开放':cost>k.merit?'功勋不足':'')
   result.push({kind,id,cost,old,reason,cmd:{type:'equip',item:[kind,id,k.nonce].join('.')}})
 }
 if(k.find)option('find',k.find)
 for(const id of Object.keys(gear)){
   if(level(p,id)===1)option('upgrade',id,workshop.upgrade)
   else if(!level(p,id)&&(id!=='W3'||s.arc===0&&s.battles))option('buy',id,workshop.buy)
 }
 return result
}
export function equip(s,p,cmd,log){
 const o=catalog(s,p).find(x=>!x.reason&&x.cmd.item===cmd.item)
 if(!o)return false
 const {kind,id,old,cost}=o,k=p.kit
 if(kind==='find')k.find=null
 if(old)delete k.equip[old]
 k.equip[id]=kind==='upgrade'?2:1
 k.nonce++;k.merit-=cost
 log(s,roles[p.role].name+(kind==='upgrade'?'强化':'装备')+gear[id][0]+(cost?' · 功勋 −'+cost:''),'success')
 Object.assign(s.logs.at(-1),{art:cost?0:null,owner:s.players.indexOf(p)})
 return true
}
function report(s,city,text,art,log,kind='danger'){
 log(s,cities[city].name+' · '+text,kind)
 Object.assign(s.logs.at(-1),{city,art,broadcast:true})
}
function capacity(s){return s.players.length===6?2:1}
export function warn(s,gates,path,log){
 if(s.awake||s.arc===null||s.players.length===2&&s.round%2)return
 const sites=Object.keys(s.sites).filter(id=>{
   const t=s.sites[id]
   return !t.gate&&!t.enemy&&!t.wave&&!s.marks.includes(id)&&!s.targets.includes(id)
 })
 const scored=sites.map(id=>{
   const close=s.players.some(p=>!p.traitor&&path(p.city,id).length<=2)
   let x=s.origin^Math.imul(s.round,7919)
   for(const c of id)x=Math.imul(x^c.charCodeAt(0),16777619)
   const unit=(Math.imul(x^(x>>>16),0x45d9f3b)>>>0)/4294967296
   return {id,key:(close?0:1)+unit}
 })
 scored.sort((a,b)=>a.key-b.key||(a.id<b.id?-1:a.id>b.id?1:0))
 for(const {id:city} of scored.slice(0,Math.min(gates,capacity(s)))){
   const site=s.sites[city],hp=siegeRules.hp[s.difficulty]
   site.wave={id:s.round+'-'+city,warning:true,hp,guard:-1,wall:0,builder:-1,help:[],attacks:[]}
   report(s,city,raids[s.arc]+'将在危机时抵达 · 韧性 '+hp+' · 可提前布防',raidArt(s,false),log)
 }
}
export function deploy(s,gates,log){
 for(const [city,t] of Object.entries(s.sites)){
   const w=t.wave
   if(!w?.warning)continue
   if(s.awake||t.enemy||s.targets.includes(city)||!gates){
     if(w.builder>=0){
       const p=s.players[w.builder]
       if(p.build===w.id)p.cool=0
     }
     delete t.wave
     report(s,city,'警报解除，撤销布防',4,log,'info')
     continue
   }
   gates--;s.battles++
   w.warning=false;w.left=siegeRules.window;t.enemy=w.hp
   w.units=[1,1]
   for(let hp=w.hp-2;hp>0;hp-=2)w.units.push(Math.min(2,hp))
   report(s,city,raids[s.arc]+' · 32 小时内击退敌群，否则形成异界之门',raidArt(s,true),log)
 }
 return s.awake?0:gates
}
export function contribute(w,i){
 if(w&&!w.warning&&!w.help.includes(i))w.help.push(i)
}
export function defend(s,p,cmd,log){
 const t=s.sites[cmd.to],w=t?.wave,i=s.players.indexOf(p)
 if(!w||w.id!==cmd.item||s.end||p.traitor||p.ready||p.roll)return false
 if(cmd.type==='guard'){
   if(w.guard!==-1&&w.guard!==i&&!s.players[w.guard]?.bot)return false
   const cancel=w.guard===i
   for(const x of Object.values(s.sites))if(x.wave?.guard===i)x.wave.guard=-1
   if(!cancel)w.guard=i
   log(s,roles[p.role].name+(cancel?'取消承防':'承防')+cities[cmd.to].name)
 }else{
   if(!w.warning||p.city!==cmd.to||p.busy||p.cool>0||w.builder!==-1)return false
   const hours=durationFor(s,p,6,false,true)
   if(s.time+1e-6<hours)return false
   w.builder=i;w.wall=siegeRules.wall;p.cool=hours;p.build=w.id
   log(s,roles[p.role].name+'在'+cities[cmd.to].name+'布设街垒 · 掩护 2','success')
   s.logs.at(-1).art=4
 }
 return true
}
export function incoming(s,p,r,n){
 const t=s.sites[p.city],w=t.wave
 const hurt=Math.max(0,(r.foe?.damage??Math.min(2,t.enemy))-n)
 const block=Math.min(w?.wall||0,hurt)
 const key=w?.id||p.city+'-'+(t.spawn||s.round)
 const armor=Number(hurt>block&&!!level(p,'A1')&&p.kit.armor!==key)
 return {loss:hurt-block-armor,block,armor,key}
}
export function battle(s,p,r,n,panic,log){
 const city=p.city,t=s.sites[city],w=t.wave,i=s.players.indexOf(p)
 const first=!w?.attacks.includes(i)
 let damage=n+Number(!!w&&first&&level(p,'W2')>0&&r.naturalSix)
 const {loss,block,armor,key}=incoming(s,p,r,n)
 if(block){w.wall-=block;contribute(w,w.builder)}
 if(armor)p.kit.armor=key
 p.hp=Math.max(0,p.hp-loss);p.san=Math.max(0,p.san-panic)
 const hit=Math.min(t.enemy,damage)
 t.enemy-=hit
 let kills=0
 if(w){
   if(first)w.attacks.push(i)
   if(hit)contribute(w,i)
   while(damage-->0&&w.units.length)if(--w.units[0]===0){w.units.shift();kills++}
 }else if(!t.enemy)award(s,p,'fight:'+key)
 if(r.foe)log(s,cities[city].name+' · '+roles[p.role].name+' '+battleResult(r,t.enemy+hit,t.enemy,loss),t.enemy?'danger':'success')
 else log(s,cities[city].name+' · '+roles[p.role].name+' 造成 '+hit+' 伤害'+(w?' · 击退 '+kills+' 名':'')+
   (t.enemy?' · 剩余韧性 '+t.enemy:' · 清场')+(loss?' · 体力 −'+loss:'')+(panic?' · 理智 −'+panic:'')+
   (block+armor?' · 减伤 '+(block+armor):''),t.enemy?'danger':'success')
 if(!w)return
 Object.assign(s.logs.at(-1),{art:raidArt(s,true),wave:w.id})
 if(t.enemy)return
 const winners=w.help.filter(j=>!s.players[j].traitor)
 for(const j of winners){
   const q=s.players[j]
   for(let n=0;n<siegeRules.merit;n++)award(s,q,'defense:'+w.id+':'+n)
 }
 if(!s.awake){s.marks.push(city);if(s.marks.length>capacity(s))s.marks.shift()}
 delete t.wave
 report(s,city,'守城成功 · 功勋最多 +2'+(s.awake?'':' · 获得守城印')+' · 参与者 '+winners.map(j=>roles[s.players[j].role].name).join('、'),6,log,'success')
}
export function expire(s,dt,resolve,log,openGate){
 for(const [city,t] of Object.entries(s.sites)){
   const w=t.wave
   if(!w||w.warning||(w.left-=dt)>1e-6)continue
   for(const p of s.players)if(!s.end&&p.city===city&&p.roll?.wave===w.id)resolve(s,p)
   if(!t.wave||s.end)continue
   delete t.wave
   if(s.awake)t.enemy=Math.min(3,t.enemy)
   else{t.enemy=0;openGate?openGate(s,city):t.gate=true}
   report(s,city,s.awake?'防线失守 · 残敌驻守':'防线失守 · 异界之门开启',7,log)
 }
}
