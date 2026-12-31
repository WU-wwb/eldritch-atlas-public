import {actions,caseLead} from './rules.js'
import {cities} from './data.js'
import {preview,durations} from './pace.js'

// Build a read-only arrival preview. Actual commands always come from the live action list.
export function district(s,i,id,{lead="",details=[],notices=[]}={}){
 const p=s.players[i],site=s.sites[id]
 const players=s.players.slice()
 players[i]={...p,city:id,cool:0,ready:false,hp:Math.max(1,p.hp),san:Math.max(1,p.san),busy:null,roll:null}
 const list=actions({...s,players},i,id).filter(a=>!['use','assist','aid','ready','betray'].includes(a.cmd.type))
 const labels=[...details,...list.map(a=>a.label)]
 const describe=a=>{
   const type=a.cmd.type,h=['rescue','relay'].includes(type)?0:durations[type]
   const left=type==='supply'?s.caches.find(c=>c.city===id)?.left:null
   if(type==='investigate'&&s.live&&a.disabled)return '<div class="intelRow"><b>调查</b><span>'+a.disabled+' · 下次危机刷新</span></div>'
   if(type==='fieldwork'){
     const field=caseLead(s,i)
     const fastest=field.fastest<field.duration?' · 队内最快基础 '+field.fastest+' 小时':''
     return '<div class="intelRow"><b>考察 · '+field.label+'</b><span>'+field.skills+'（本人'+field.stat+' '+field.value+' · '+preview(s,p,field.duration)+fastest+'） · 免掷骰 · '+field.effect+'</span></div>'
   }
   const tag={focus:'协作 · ',ward:'协作 · ',rally:'协作 · ',relay:'支援 · '}[type]||''
   return '<div class="intelRow"><b>'+tag+a.label+'</b><span>'+(h?preview(s,p,h)+' · ':'')+a.desc+(left!=null?' · 剩余 '+Math.ceil(left)+' 时':'')+(a.disabled?' · '+a.disabled:'')+'</span></div>'
 }
 const rows=[...notices,...list.map(describe)]
 if(site.enemy){
   const sites={...s.sites,[id]:{...site,enemy:0}}
   const later=actions({...s,players,sites},i,id).filter(a=>
     ['relay','fieldwork','focus','ward','rally','task','close','supply','rest','investigate','escort','intercept','summon','pact'].includes(a.cmd.type))
   if(later.length){
     labels.push('清敌后可'+later.map(a=>a.label).join('、'))
     rows.push('<h3>清敌后可进行</h3>',...later.map(describe))
   }
 }
 const status=p.roll?'检定中':p.busy?'前往'+cities[p.busy.to].name+' '+Math.ceil(p.busy.left)+' 时':p.ready?'等待救援':p.cool>0?'行动中 '+Math.ceil(p.cool)+' 时':p.city!==id?'异地':''
 return {lead,status,investigation:list.find(a=>a.cmd.type==='investigate'&&!a.disabled)?.stat,summary:[lead,...labels].filter(Boolean).join(' · '),rows:rows.join('')}
}
