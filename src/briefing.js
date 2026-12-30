import {cities,roles} from './data.js'
import {isFinal,estimateJourney,threatRemaining,pressureText,goal,ritualCity} from './rules.js'
import {durationFor,durations} from './pace.js'

export function warningTravel(s,i){
 const w=s.threat,p=s.players[i]
 if(!w||s.end||p.ready||p.roll)return ''
 const deadline=w.first??w.until??(s.tick+s.time)
 const wait=Math.max(p.cool,p.busy?.left||0)
 const {hours,tickets,pool}=estimateJourney(s,p,w.city)
 const arrival=wait+hours
 const margin=deadline-s.tick-arrival
 const fight=durationFor(s,{...p,pool},durations.fight)
 const start=arrival?'预计 '+Math.ceil(arrival)+' 时后到站'+(tickets?'（用票 '+tickets+' 张）':''):'已在当地'
 const window=margin<=1e-5?'赶不上本批':margin+1e-5<fight?'能赶上，余时不足一场迎战':'余时够一场迎战'
 return start+' · '+window+(margin<=1e-5?'':'（迎战 '+fight+' 时）')
}

export function shortGoal(s,i,objective,opts){
 const p=s.players[i]
 if(s.end||p.traitor)return objective
 if(s.arc===null){
   const found=s.evidence.filter(e=>e.type==='investigate')
   const ok=found.filter(e=>e.ok).length
   return {title:'追查异常',text:found.length?'调查 '+found.length+' 次 · 核实 '+ok+' 份':'暂无调查记录'}
 }
 if(!s.live||!isFinal(s))return objective
 const main=s.arc===0?'hawaii':s.targets[0]
 const urgent=s.waveState==='incoming'?pressureText(s):
   s.sites[main].enemy?cities[main].name+'守敌 '+s.sites[main].enemy:
   s.arc!==0&&s.lockUntil>s.tick?Math.ceil(s.lockUntil-s.tick)+' 时后可再检定':
   goal(s)-s.seal===1&&s.arc!==0?'最后 1 点在'+cities[main].name:''
 const action=opts.find(a=>!a.disabled&&['task','relay','fight','focus','rally','ward'].includes(a.cmd.type))
 const local=p.busy?'前往'+cities[p.busy.to].name:p.ready?'等待救援':p.cool?'行动中':
   action?cities[p.city].name+' · '+action.label:'主场 · '+cities[main].name
 return {title:objective.title,text:[urgent,local].filter(Boolean).join('　')}
}

export function currentAlerts(s){
 if(s.end)return []
 const alerts=[]
 if(s.threat)alerts.push({ui:'alertCity',card:s.threat.card,text:cities[s.threat.city].name+' · '+threatRemaining(s)+' 时后'+(s.threat.first?'首批出发':s.threat.until?'敌人出发':'危机结算')})
 if(s.awake&&s.waveState==='incoming')alerts.push({ui:'journal',text:cities[ritualCity(s)].name+' · '+pressureText(s)})
 s.players.forEach((p,i)=>{
   if(p.down&&p.ready)alerts.push({ui:'player'+i,text:cities[p.city].name+' · '+roles[p.role].name+(p.down.severe?'重伤待救':'失能')})
 })
 return alerts
}

const tripPattern=new RegExp('^(?:'+roles.map(r=>r.name).join('|')+')(?:使用联程票)?(前往|抵达)')
export function feedRows(s){
 const alerts=currentAlerts(s)
 const rows=alerts.length?[{...alerts[0],urgent:true,more:alerts.length-1}]:[]
 let important=null
 const recent=[]
 for(let j=s.logs.length-1;j>=0&&recent.length<12;j--){
   const l=s.logs[j]
   if(l.type==='warning'||l.fallen!=null||l.broadcast&&/ · \d+ 小时 · /.test(l.text))continue
   if(!important&&s.tick-l.at<=20&&(l.type||l.care!=null||l.kind==='reveal'))important=l
   recent.push(l)
 }
 if(important)rows.push(important)
 for(const l of recent){
   if(rows.length===3)break
   if(l===important)continue
   const trip=l.text.match(tripPattern)
   const group=trip&&recent.filter(x=>x!==important&&x.at===l.at&&x.text.match(tripPattern)?.[1]===trip[1])
   if(group?.length>1){
     if(group[0]===l)rows.push({...l,ui:'history',text:group.length+' 名调查员'+(trip[1]==='前往'?'动身':'抵达')+' · '+[...new Set(group.map(x=>x.text.split(trip[1])[1].split(' · ')[0]))].join('、')})
   }else rows.push(l)
 }
 return rows
}
