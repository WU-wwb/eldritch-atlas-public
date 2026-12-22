import {preview,durationFor} from './pace.js'
import {sockets} from './district'
import {iconPath} from './content/art'
import {dispatchText} from './content/discoveries'
import {cities,roles} from './data'
import {gear,catalog,raidArt,raids} from './expedition'
import {illustration} from './cards'
const icon=id=>'<img class="kitIcon" src="'+iconPath(id)+'" alt="">'
export function worn(p){
 if(!p.kit)return ''
 return '<div class="sockets">'+sockets(p).replaceAll('<button data-ui="armory"','<div tabindex="0"').replaceAll('</button>','</div>')+'</div>'
}
export function armory(s,p,confirm,shop=false){
 const k=p.kit,options=catalog(s,p)
 const row=({id,kind,cost,old,reason,cmd})=>{
   const replace=old&&old!==id,upgrade=kind==='upgrade'
   const label=reason||(confirm===cmd.item?'确认替换':upgrade?'强化 −'+cost:cost?'购买 −'+cost:kind==='find'?'装备':'领取')
   return '<article>'+icon(id)+'<div><b>'+(gear[id]?.[0]||'')+(cost?'　·　'+(upgrade?'强化':'购买')+cost+' 功勋':'')+'</b><small>'+(gear[id]?.[upgrade?2:1]||'')+(replace?' · 将卸下并丢弃'+gear[old][0]:'')+'</small></div>'+
     '<button data-ui="fit" data-item="'+cmd.item+'" '+(reason?'disabled':'')+'>'+label+'</button></article>'
 }
 const section=(title,kinds)=>'<h3>'+title+'</h3><div class="wares">'+options.filter(x=>kinds.includes(x.kind)).map(row).join('')+'</div>'
 const balance='<div class="ledger">'+icon('M')+'功勋 '+k.merit+'/6</div>'
 if(p.traitor||s.end)return balance+worn(p)
 if(shop)return balance+'<p>即刻交付 · 不占用行动时间。替换同槽装备会丢弃旧物。</p>'+
   section('功勋商店',['buy','upgrade'])+'<button data-ui="armory">返回整备</button>'
 return balance+worn(p)+'<button class="prime" data-ui="shop">'+icon('M')+'功勋商店</button>'+
 (k.find?section('现场发现',['find']):'')+
 '<p>调查、封门、任务、清场、协查与救助可获功勋。守城贡献者另得至多 2 功勋，每个危机周期共限 3 功勋。</p>'
}
export function fronts(s){
 return Object.entries(s.sites).filter(([,t])=>t.wave).map(([id,{wave:w}])=>
 '<button class="front" data-ui="wave'+id+'">'+icon(w.warning?'Bell':'Battle')+cities[id].name+' · '+(w.warning?'布防':'迎击')+' '+Math.ceil(w.warning?s.time:w.left)+' 时</button>').join('')
}
export function siege(s,i,id,opts,command){
 const p=s.players[i],w=s.sites[id].wave
 if(!w)return '<p>战事已结束，详情见调查记录。</p>'
 const guard=s.players[w.guard],local=p.city===id
 const action=opts.find(x=>x.cmd.type===(local?'fight':'move'))
 const button=(type,label,disabled)=>'<button data-ui="'+type+'" data-wave="'+w.id+'" '+(disabled?'disabled':'')+'>'+icon(type==='build'?'Wall':'Shield')+label+'</button>'
 return illustration('raid'+raidArt(s,!w.warning))+'<div class="report">'+raids[s.arc]+' · '+(w.warning?'来袭前 ':'失守前 ')+Math.ceil(w.warning?s.time:w.left)+' 时　韧性 '+(w.warning?w.hp:s.sites[id].enemy)+'　街垒 '+w.wall+'　'+(guard?roles[guard.role].name+'承防':'无人承防')+'</div>'+
 '<p class="prose">'+dispatchText[s.arc][w.warning?0:1]+'</p><p>'+(w.warning?'承防后需亲自赶往当地。来袭前花费 '+preview(s,p,6)+'布设街垒，可替守军抵挡 2 点体力伤害。':'敌群剩余 '+w.units.length+' 名。伤害累积，每人首次交战检定恐惧。')+
 (s.awake?'逾期残敌驻守。':'守住可避免本城开门，并保护本城至下次危机结束，失守则异界之门开启。')+'有贡献者至多得 2 功勋。</p>'+
 (p.traitor||p.ready||s.end?'': '<div class="orders">'+button('guard',w.guard===i?'取消守城':'负责守城',guard&&!guard.bot&&w.guard!==i)+
 (local&&w.warning?button('build','布设街垒',w.builder>=0||p.cool>0||p.busy):'')+
 (action?command(action,'prime'):p.busy?'赶路中':p.cool>0?'行动中':'')+'</div>')
}
