import {cities} from './data.js'
import {evidenceIndex} from './archive.js'
import {firstTaskLabel,seaFinal} from './rules.js'

export function chapterOpening(s,cards,storyHtml){
 const note=s.awake?'<div class="report finalAlert">最终期限 · 剩余 <b id="finalHours"></b></div>':
   seaFinal(s)?'':evidenceView(s,cards,true)
 return note+storyHtml
}

export function evidenceSeal(ok){
 const label=ok?'已核实':'未核实'
 // Broken ink rings and cancellation lines share the paper or archive ink.
 const mark=ok?'M9 17l5 5L25 10':'M11 12c0-7 12-7 11 0-.4 4-6 4-6 7M16 23v.3'
 return `<svg class="evidenceSeal ${ok?'verified':'pending'}" viewBox="0 0 54 34" role="img" aria-label="${label}" fill="none" stroke="currentColor">
   <g transform="rotate(-5 17 17)">
     <circle cx="17" cy="17" r="15.4" stroke-width="2.35" stroke-dasharray="7 1 3 4 13 .8 4 2 11 5 2 1 16 3.5 5 1 8 2 9"/>
     <circle cx="17" cy="17" r="12.6" stroke-width="1.35" stroke-dasharray="9 3 14 1 5 2 4 4 11 1 5 2 8 3 7"/>
     <path d="${mark}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/>
   </g>
   <path d="M32 9c7 3 11-5 21-2M34 14c7 2 11-5 19-2M34 19c7 2 11-5 18-2M32 24c7 3 11-5 19-2" stroke-width="1.65" stroke-dasharray="9 .6 16 1 12" opacity=".84"/>
 </svg>`
}

export function evidenceView(s,cards,reveal,selected){
 const {groups,total,related,highlights,inherited}=evidenceIndex(s)
 const source=inherited&&cities[inherited.city].name
 const lead=inherited&&'凭'+source+'的调查结果，首项任务「'+firstTaskLabel(s.arc)+'」已完成。'
 const row=e=>{
   const name=cards[e.card]?.title||e.name
   const change=!reveal&&e.log?.receipt?.split(' · ').slice(1).join(' · ')
   const text='<span>'+cities[e.city].name+'</span><b>'+name+'</b>'+evidenceSeal(e.ok)+(change?'<small>'+change.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</small>':'')
   return e.log?'<button data-ui="file'+e.logId+'">'+text+'</button>':'<div>'+text+'</div>'
 }
 const rows=entries=>'<div class="evidenceRows">'+entries.map(row).join('')+'</div>'
 if(reveal){
   const summary=lead||(related.length?'本案的证物尚未核实。':'此前的调查中没有同案证物。')
   return '<section class="evidence"><h3>案情初明</h3><p>'+summary+'</p>'+rows(inherited?[inherited]:highlights)+'</section>'
 }
 if(selected==='archive'){
   const rest=groups.filter((g,i)=>i!==s.arc&&g.entries.length)
   return rest.length?'<section class="evidence"><h3>旁案存档</h3>'+rest.map(g=>'<h4>'+g.name+'</h4>'+rows([...g.entries].reverse())).join('')+'</section>':''
 }
 if(selected!=null){
   const group=groups[selected]
   return '<section class="evidence"><h3>'+group.name+'</h3>'+
     (lead&&selected===s.arc?'<p>'+lead+'</p>':'')+
     (group.entries.length?rows([...group.entries].reverse()):'<p>本卷尚未收到证物。</p>')+'</section>'
 }
 if(s.arc!=null)groups.unshift(...groups.splice(s.arc,1))
 return '<section class="evidence"><h3>关键证据</h3>'+
   (lead?'<p>'+lead+'</p>':'')+
   (total?groups.map(g=>g.entries.length?'<h4>'+g.name+'</h4>'+rows([...g.entries].reverse()):'').join(''):'<p>各港尚未寄来勘误证物。</p>')+'</section>'
}
