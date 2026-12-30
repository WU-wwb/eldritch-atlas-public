import {arcs,cities} from './data.js'
import {activeTasks,caseLead,goal,isFinal,postStatus,pressureText,remaining,ritualCity,ritualStatus} from './rules.js'
import {archive} from './archive.js'

// Keep unrevealed case art separate from the awakening portraits.
export const dossiers=[
 {cover:'./folio-0.webp',intro:'船运单上，几艘失踪的船在同一天报了平安。'},
 {cover:'./folio-1.webp',intro:'几家素无往来的剧院，都收到过同一笔匿名捐款。'},
 {cover:'./folio-2.webp',intro:'两张相隔半个世纪的地图上，铅笔描出了同一道门。'}
]

export function caseTabs(arc,selected){
 return '<nav class="caseTabs" aria-label="案件卷宗">'+dossiers.map((_,i)=>
   '<button data-ui="caseTab" data-index="'+i+'" aria-pressed="'+(i===(arc??selected))+'"'+(arc!=null&&i!==arc?' disabled':'')+'>'+
   '<span>'+arcs[i].name+'</span></button>').join('')+'</nav>'
}

function caseNote(s,final,rival){
 if(rival)return s.deliveries>=2?'两张签收单已送到孟买礼堂。':'巡演社的存根上，朱印尚未干透。'
 const notes=[
   [
     '三份搁浅报告都指向同一处退潮石阶，各处异象正顺着航道汇向深海。',
     '远征船已抵石门外海，三地线索与行动汇入同一场点名。',
     '海水退至防波堤外，克苏鲁已苏醒，远征船正赶在期限前驶出石城。'
   ],
   [
     '各地寄来的重号讲演票切口分毫不差，背后的巡演网络正在显形。',
     '孟买礼堂的银幕已经架起，仪式的筹备正步步收紧。',
     '奈亚拉托提普已现身讲台，孟买礼堂与外围影院同时响起齐诵。'
   ],
   [
     '字序颠倒的两部刻本与超前落款的电报指向同一道门隙。',
     '东京的门框已经合拢一半，外围电报与门内测绳正同时牵制着裂隙。',
     '砌死的窗缝里透出异光，时间正在收窄。'
   ]
 ]
 return notes[s.arc]?.[final?(s.awake?2:1):0]||''
}

function fieldworkFact(s,lead){
 if(!lead||(!lead.open&&!s.fieldwork))return ''
 const prefix=cities[lead.city].name+'考察 · '
 if(!s.fieldwork)return prefix+'尚未完成（'+lead.label+'，终局前可选）'
 if(s.arc===0){
   return s.awake
     ?prefix+'已完成（檀香山觉醒守敌韧性已 −1'+(s.guardSpent?'，曾截断 1 批增援':'')+'）'
     :prefix+'已完成（'+(s.guardSpent?'已截断 1 批增援':'待拦 1 批增援')+'，觉醒时守敌韧性 −1）'
 }
 const label=s.arc===1?['献祭','祭品']:['串线','低语']
 const verb=s.arc===1?'化解':'截断'
 const guardText=s.guardSpent?'已'+verb+' 1 次'+label[0]:'待'+verb+' 1 次'+label[0]
 if(s.guardSpent&&s.fieldSpent)return prefix+'已完成（'+guardText+'与觉醒首波漏防'+label[1]+'）'
 if(s.guardSpent)return prefix+'已完成（'+guardText+'，待挡觉醒首波漏防'+label[1]+'）'
 if(s.fieldSpent)return prefix+'已完成（已'+(s.arc===1?'化解':'挡下')+'觉醒首波漏防'+label[1]+'）'
 return prefix+'已完成（'+(s.awake?'待挡觉醒首波漏防'+label[1]:'待'+verb+' 1 次'+label[0]+'，并挡觉醒首波漏防'+label[1])+'）'
}

export function caseSummary(s,i){
 const final=isFinal(s),rival=s.players[i].traitor
 const main=['hawaii','mumbai','tokyo'][s.arc]
 const name=cities[main].name
 const lead=caseLead(s,i)
 const facts=[],details=[]
 const deadline=s.awake?remaining(s):null
 const enemy=s.sites[main].enemy
 if(!rival&&final){
   if(enemy)facts.push(name+'守敌韧性 '+enemy+'，'+['最后 1 点暂时锁定','仪式检定受阻','闭门检定受阻'][s.arc])
   else if(s.arc!==0&&s.lockUntil>s.tick)facts.push(name+' · '+Math.ceil(s.lockUntil-s.tick)+' 小时后可再次检定')
   if(s.waveState==='incoming')facts.push(pressureText(s))
   if(s.arc!==0&&goal(s)-s.seal===1)facts.push('最后 1 点仅在'+name+'结算')
   if(s.arc===0)details.push('主场 · 檀香山　外围 · 悉尼、旧金山（三地均可推进）')
   if(s.arc===1)details.push('主场 · 孟买　外围 · 上海（支援与协作）'+(Object.keys(s.prepared||{}).length?' · 本轮已备 '+ritualStatus(s):''))
   if(s.arc===2)details.push('主场 · 东京'+(s.prepared?.ward!=null?'（固定测绳 ✓）':'')+'　外围 · 伦敦（'+postStatus(s,'london')+'）、波士顿（'+postStatus(s,'boston')+'）')
   if(!s.awake&&s.supported)details.push(pressureText(s))
   if(s.debt)details.push('未完成的调查 · 目标增加 '+s.debt+' 点')
 }else if(!rival){
   facts.push(activeTasks(s).map(t=>cities[t.city].name+' · '+t.label+(s.sites[t.city].enemy?'（守敌 '+s.sites[t.city].enemy+'）':'')).join('　'))
 }
 if(!rival&&s.ritual)details.push('献祭 · 目标增加 '+s.ritual+' 点')
 if(s.players.some(p=>p.traitor)){
   const progress=rival?'':'教团祭品 · 已送达 '+s.deliveries+'/2'
   if(s.deliveries>=2){
     const blocked=s.sites.mumbai.enemy
     const status=blocked?(!rival&&final?'召唤受阻':'孟买守敌韧性 '+blocked+'，召唤受阻'):'教团可在孟买发起召唤'
     facts.push((rival?'祭品已齐':progress)+' · '+status)
   }else{
     if(progress)details.push(progress)
     if(s.shipment){
       const box=s.shipment
       facts.push(cities[box.from].name+'货箱 · '+Math.ceil(box.left)+' 小时后抵孟买'+(box.attempted?'（扣货检定中）':''))
       if(!rival&&!box.attempted)details.push('起讫两地全队共 1 次扣货机会')
     }
     if(rival){
       const pending=['london','shanghai'].filter(id=>!s.received.includes(id)&&id!==s.shipment?.from)
       if(pending.length)facts.push('待发祭品 · '+pending.map(id=>cities[id].name).join('、'))
     }
     details.push('两地祭品送达、孟买无守敌时，教团可发起召唤')
   }
   if(!rival)details.push('破坏仪式则调查队胜')
 }
 const fieldLine=fieldworkFact(s,lead)
 if(fieldLine)details.push(fieldLine)
 const title=final&&!rival?[s.awake?'脱离拉莱耶':'牵回石门','孟买 · 破坏仪式','东京 · 收绳闭门'][s.arc]:''
 return {title:title&&title+'　'+s.seal+'/'+goal(s),note:caseNote(s,final,rival),deadline,facts,details,station:lead&&final?ritualCity(s):null}
}

export function otherRecords(s,view,selected){
 const indexed=new Set(s.evidence.filter(e=>e.type==='investigate').map(e=>e.logId))
 const byCase=view==='journal'&&s.arc==null&&selected!=null
 const cases=new Map(s.evidence.map(e=>[e.logId,e.arc]))
 return archive(s,view).filter(g=>{
   const id=g.at(-1).id
   return view==='end'||(!indexed.has(id)&&(!byCase||cases.get(id)==null||cases.get(id)===selected))
 })
}
