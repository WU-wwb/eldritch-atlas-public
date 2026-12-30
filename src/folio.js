import {arcs} from './data.js'
import {caseTabs,dossiers} from './journal.js'

export function folio(s,index,left,right){
 const status=s.awake?'已觉醒':s.arc==null?'调查中':'已揭幕'
 return `<div class="folio ${s.arc==null?'':'revealed'}" data-case="${index}">
   ${caseTabs(s.arc,index)}
   <button class="bookClose" data-ui="dismiss">×　返回海图</button>
   <section class="bookLeft" tabindex="0" aria-label="案情"><div>
     <small>第 ${'一二三'[index]} 卷　·　${s.arc==null?'调查卷宗':arcs[index].god}</small>
     <h2>${arcs[index].name}</h2>
     <figure><img src="${dossiers[index].cover}" alt=""></figure>
     ${left}
   </div></section>
   <section class="bookRight">
     <header><h2>调查记录</h2><strong>${status}</strong></header>
     <div class="reading" tabindex="0" aria-label="证物与记录">${right}<div id="error"></div></div>
     <footer><button data-ui="bookUp">‹ 上一页</button><span></span><button data-ui="bookDown">下一页 ›</button></footer>
   </section>
 </div>`
}

export function anchorKey(datasetUi,tag,text){
 if(datasetUi?.startsWith('file'))return 'ui:'+datasetUi
 return tag+':'+(text||'').trim().slice(0,24)
}

function findAnchor(reading,id){
 if(!id)return null
 if(id.startsWith('ui:'))return reading.querySelector('[data-ui="'+id.slice(3)+'"]')
 if(id.startsWith('file'))return reading.querySelector('[data-ui="'+id+'"]')
 const split=id.indexOf(':')
 if(split<0)return null
 const tag=id.slice(0,split),prefix=id.slice(split+1)
 return Array.from(reading.querySelectorAll(tag)).find(el=>el.textContent.trim().slice(0,24)===prefix)||null
}

// Keep the first visible entry, heading, or passage stationary when new logs arrive above it.
export function bookPosition(root){
 const reading=root.querySelector('.reading')
 const edge=reading.getBoundingClientRect().top
 const row=reading.scrollTop&&Array.from(reading.querySelectorAll('[data-ui^="file"],h3,h4,p')).find(el=>{
   const r=el.getBoundingClientRect()
   return r.bottom>edge&&r.top<edge+reading.clientHeight
 })
 return {left:root.querySelector('.bookLeft').scrollTop,top:reading.scrollTop,
   id:row?anchorKey(row.dataset?.ui,row.tagName,row.textContent):undefined,
   delta:row?row.getBoundingClientRect().top-edge:0}
}

export function restoreBook(root,pos){
 const reading=root.querySelector('.reading')
 root.querySelector('.bookLeft').scrollTop=pos?.left||0
 const row=findAnchor(reading,pos?.id)
 reading.scrollTop=row?reading.scrollTop+row.getBoundingClientRect().top-reading.getBoundingClientRect().top-pos.delta:pos?.top||0
}

// Include all consecutive leading h3/h4 headings that fit with the block in one page.
export function blockStartWithHeadings(top,bottom,height,headings){
 let start=top
 for(const h of headings){
   if(bottom-h.top>height)break
   start=h.top
 }
 return start
}

// The arrows follow record boundaries. Native scrolling remains available
// between stops, including inside unusually long entries.
export function pageStops(height,total,blocks){
 const stops=[0]
 if(height<=0)return stops
 const last=total-height
 let i=0
 while(stops.at(-1)<last){
   const here=stops.at(-1),limit=here+height
   while(i<blocks.length&&blocks[i].bottom<=limit)i++
   const edge=blocks[i]?.top
   stops.push(edge>here&&edge<=limit&&edge<=last?edge:Math.min(last,limit))
 }
 return stops
}

const pages=new WeakMap()
export function measureBook(reading){
 const origin=reading.getBoundingClientRect().top-reading.scrollTop
 const blocks=Array.from(reading.querySelectorAll('.evidenceRows>*,.files>*,p'),el=>{
   const rect=el.getBoundingClientRect()
   const headings=[]
   let prev=el.previousElementSibling||el.parentElement.previousElementSibling
   while(prev?.matches('h3,h4')){
     const hr=prev.getBoundingClientRect()
     headings.push({top:hr.top})
     prev=prev.previousElementSibling
   }
   const start=blockStartWithHeadings(rect.top,rect.bottom,reading.clientHeight,headings)
   return {top:Math.round(start-origin),bottom:Math.round(rect.bottom-origin)}
 })
 pages.set(reading,{stops:pageStops(reading.clientHeight,reading.scrollHeight,blocks)})
 updatePager(reading)
}
export function updatePager(reading){
 const {stops}=pages.get(reading)||{}
 if(!stops)return
 const bar=reading.nextElementSibling
 const index=stops.findLastIndex(top=>top<=reading.scrollTop+1)
 bar.classList.toggle('single',stops.length<=1)
 bar.firstElementChild.disabled=reading.scrollTop<1
 bar.lastElementChild.disabled=reading.scrollTop>=stops.at(-1)-1
 const label=(Math.max(index,0)+1)+' / '+stops.length
 if(bar.querySelector('span').textContent!==label)bar.querySelector('span').textContent=label
}
export function turnPage(reading,forward){
 const {stops}=pages.get(reading)
 const top=forward?stops.find(y=>y>reading.scrollTop+1):stops.findLast(y=>y<reading.scrollTop-1)
 if(top!=null)reading.scrollTo({top,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
}
