import {cities,roles} from './data.js'
import {cards} from './cards.js'
import {objective} from './rules.js'

function recentFact(s,evidence){
 // Evidence stops accumulating at reveal. Later investigations live in the log.
 const known=e=>e?.type==='investigate'&&cities[e.city]&&cards[e.card]?.title
 const fact=e=>cities[e.city].name+' · 《'+cards[e.card].title+'》已核实'
 for(let i=s.logs.length-1;i>=0;i--){
   const l=s.logs[i],city=cities[l?.city]?.name
   if(!city||l.cancelled||l.broken)continue
   if(known(l)&&l.kind==='success')return fact(l)
   if(l.care!=null||l.fallen!=null){
     const name=roles[s.players[l.care??l.fallen]?.role]?.name
     if(name)return city+' · '+name+(l.care!=null?'获得救助':'失能')
   }
   if(l.kind==='success'&&l.type==='close')return city+' · 异界之门已封闭'
   if(s.arc!=null&&l.type==='task'&&cards[l.card]?.title&&['success','danger'].includes(l.kind))
     return city+' · 《'+cards[l.card].title+'》检定'+(l.kind==='success'?'成功':'失败')
 }
 const old=evidence.findLast(e=>known(e)&&e.ok)
 if(old)return fact(old)
}

// Only read the saved player's public information. Never run a turn or resolve a roll.
export function recap(s){
 const p=s.players[0],trip=p.busy,city=cities[trip?trip.to:p.city]?.name
 const place=trip&&city?'前往'+city+(Number.isFinite(trip.left)?'（剩 '+Math.ceil(trip.left)+' 小时）':''):city
 const location=[roles[p.role]?.name,place].filter(Boolean).join(' · ')
 const evidence=Array.isArray(s.evidence)?s.evidence:[]
 let current
 if(p.roll)current=(p.roll.stat||'')+'检定 · 结果待确认'
 else if(s.arc==null)current='追查异常'+(Array.isArray(s.evidence)?' · 已收记录 '+evidence.filter(e=>e?.type==='investigate').length+' 份':'')
 else if([0,1,2].includes(s.arc)&&Array.isArray(s.progress)&&Array.isArray(s.targets)&&s.sites)current=objective(s,0).title
 return [location,recentFact(s,evidence),current].filter(Boolean)
}
