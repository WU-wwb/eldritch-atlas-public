import {preview as timePreview} from './pace.js'
import {iconPath} from './content/art.js'
import {gear,raids} from './expedition'
import {district as preview} from './cityIntel.js'

export function sockets(p){
 const k=p.kit
 return ['武器','护具','遗物'].map((name,i)=>{
   const id=Object.keys(k.equip).find(key=>key[0]==='WAR'[i])
   const title=id?gear[id][0]:name
   const tip=id?title+(k.equip[id]===2?' Ⅱ':'')+' · '+(k.equip[id]===2&&id[0]==='W'?gear[id][2]:gear[id].slice(1,k.equip[id]+1).join(' · ')):name+' · 尚未装备'
   return '<button data-ui="armory" data-tip="'+tip+'" aria-label="'+tip+'" class="'+(id?(k.equip[id]===2?'wield enhanced':'wield'):'vacant')+'"><img src="'+iconPath(id||['W1','A1','R1'][i])+'" alt=""><span>'+title+'</span>'+(k.equip[id]===2?'<b>Ⅱ</b>':'')+'</button>'
 }).join('')
}
export function equipment(p,bag){
 const k=p.kit
 const label=k.find?'收取遗物':'整备 · '+k.merit
 return '<section class="belt"><div><button data-ui="armory" class="supplyDesk">'+label+'</button>'+sockets(p)+'</div><div><button data-ui="bag">随身物品 · '+p.items.length+'</button>'+bag.slice(0,4).join('')+'</div></section>'
}
export function district(s,i,id){
 const w=s.sites[id].wave
 const details=[],notices=[]
 if(w?.warning)details.unshift(w.builder<0?'布设街垒':'街垒已就位')
 if(w?.warning)notices.unshift('<div class="intelRow"><b>布设街垒</b><span>'+(w.builder>=0?'已布设':timePreview(s,s.players[i],6)+' · 可抵消 2 点体力伤害')+'</span></div>')
 if(s.marks?.includes(id))notices.unshift('<p>守城印生效至下次危机结束。</p>')
 const lead=w?raids[s.arc]+' · '+(w.warning?'来袭前 ':'失守前 ')+Math.ceil(w.warning?s.time:w.left)+' 时':''
 return preview(s,i,id,{lead,details,notices})
}
