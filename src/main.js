import {experimental, playableMode} from './edition.js'
import {enemyAt,enemyInfo} from './enemies.js'
import {gatePressure,mapInvestigation,fearChoice} from './rules.js'
import {feedRows,currentAlerts,shortGoal,warningTravel} from './briefing.js'
import {archive} from './archive.js'
import {chapterOpening,evidenceView,evidenceSeal} from './evidenceView.js'
import {caseSummary,dossiers,otherRecords} from './journal.js'
import {folio,bookPosition,restoreBook,measureBook,updatePager,turnPage} from './folio.js'
let folder=null,journalTab=0
const journalOffsets=dossiers.map(()=>0)
function clearFolder(){
 folder?.background.remove()
 folder=null
}
function returnToList(){
 const {view,top,origin}=folder
 clearFolder()
 show(view)
 const el=modal.querySelector('.reading')
 if(view==='journal')restoreBook(modal,top)
 else el.scrollTop=top
 el.querySelector('[data-ui="'+origin+'"]')?.focus({preventScroll:true})
 el.onscroll?.()
}
import {music} from './music.js'
import {equipment,district} from './district.js'
import {currentBoss,gallery,weather,radar} from './presentation.js'
import {date as stamp,durations,preview,idleFields,idleRules} from './pace'

import {cards,illustration,story} from './cards'
import {encounterProse,pickEnemyVariant,taskRetryState} from './content/variants.js'
import {recap} from './recap.js'
import {loadSave,writeSave,clearSave} from './save'
import {threatRemaining,seaFinal,warded,caseLead,duties,ritualCity,ritualStatus,initialDoom,supportEvent,goal,needsCare,remaining,encounter,canSwitch,destinations} from './rules'

let endReviewed=false
let bulletins=[],lastWarning=null
let intro=true,pending='',pendingItem,seen=0,travelTimer,revealDue=false,awaiting
import './ui.css'
import './skin.css'
import './ornament.css'
import './relic.css'
import './chapter.css'
import './shared.css'
import './field.css'
import './mobile.css'
import './expedition.css'
import './signals.css'
import './roll.css'
import './menu.css'
import './folio.css'
import './paper.css'
import './controls.css'
import {gameMenu} from './menu.js'
import {createFoley,readLevels} from './foley.js'
import {rollSummary} from './rollSummary.js'
import * as ex from './expedition'
import {armory,fronts,siege,worn} from './arsenal'
import {relicText,dispatchText} from './content/discoveries'
import {odds} from './checks'
import {corridor} from './content/routes'
import {path} from './rules'
import {icon as I,seal,symbol} from './icons'
import {cities,roles,arcs,fillTeam,difficulties} from './data'
import {actions,createGame,objective,tick,act,items} from './rules'
import {renderMap,focusCity} from './map'
import {hasMultiplayer} from './netInfo'
const $=id=>document.getElementById(id)
const esc=x=>String(x).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const put=(id,html)=>{const el=$(id);if(el.dataset.prev!==html){el.innerHTML=html;el.dataset.prev=html}}
const modal=$('modal')
const rotate=$('rotate')
const rotateQuery=matchMedia('(orientation: portrait) and (max-width:820px)')
let rotateOff=false
function syncRotate(){
 if(!rotate||typeof rotate.showModal!=='function')return
 const want=!rotateOff&&rotateQuery.matches
 if(want&&!rotate.open)rotate.showModal()
 else if(!want&&rotate.open)rotate.close()
}
rotate?.addEventListener('cancel',e=>{e.preventDefault();rotateOff=true;syncRotate()})
rotateQuery.addEventListener?.('change',syncRotate)
let fullscreenOn=false
const coarsePointer=typeof matchMedia==='function'?matchMedia('(pointer:coarse)'):{matches:false}
const currentFullscreen=()=>document.fullscreenElement||document.webkitFullscreenElement||null
async function toggleFullscreen(){
 if(currentFullscreen()){
   try{await (document.exitFullscreen?.()||document.webkitExitFullscreen?.())}catch{}
   return
 }
 const el=document.documentElement
 try{
   if(el.requestFullscreen){
     try{await el.requestFullscreen({navigationUI:'hide'})}
     catch{await el.requestFullscreen()}
   }else if(el.webkitRequestFullscreen)el.webkitRequestFullscreen()
   else return showFullscreenHelp()
 }catch{return showFullscreenHelp()}
 try{await screen.orientation?.lock?.('landscape')}catch{}
}
function showFullscreenHelp(){
 if(modal.open)return show('fullscreenHelp')
 error('当前浏览器不支持网页全屏，请使用浏览器菜单或添加到主屏幕')
}
document.addEventListener('fullscreenchange',()=>{
 fullscreenOn=!!currentFullscreen()
 if(modal.open&&modal.dataset.view)show(modal.dataset.view)
})
document.addEventListener('webkitfullscreenchange',()=>{
 fullscreenOn=!!currentFullscreen()
 if(modal.open&&modal.dataset.view)show(modal.dataset.view)
})
const invite=document.querySelector('meta[name="atlas-invite"]')?.content
const openLan=document.querySelector('meta[name="atlas-lan"]')?.content==='open'
const lanEntry=openLan?location.origin+'/':invite?location.origin+'/?invite='+invite:''
const invitedCode=lanEntry&&/^#room=[0-9a-f]{16}$/i.test(location.hash)?location.hash.slice(6).toUpperCase():''
function inviteLink(code){
 return lanEntry+(code?'#room='+code:'')
}
function syncAddress(code){
 if(!lanEntry)return
 const url=inviteLink(code)
 if(location.href!==url)history.replaceState(history.state,'',url)
}
async function copyRoom(){
 const field=$('inviteLink')
 const value=field?.value||room.code
 if(!value)return error('房间码尚未生成')
 let copied=false
 try{
   if(navigator.clipboard?.writeText){
     await navigator.clipboard.writeText(value)
     copied=true
   }
 }catch{}
 if(!copied){
   if(field){field.focus();field.select()}
   else{
     const range=document.createRange()
     range.selectNodeContents(modal.querySelector('.roomHead b'))
     const selection=getSelection()
     selection.removeAllRanges()
     selection.addRange(range)
   }
   try{copied=document.execCommand('copy')}catch{}
 }
 error(copied?(field?'邀请链接已复制，已包含房间码':'房间码已复制'):'已选中，请手动复制')
}
const pic=n=>'<img alt="'+roles[n].name+'" src="./portraits/'+n+'.webp">'
const ico={fieldwork:'Search',focus:'Search',ward:'ShieldPlus',rally:'Users',relay:'Flag',rescue:'HandHeart',medkit:'ShieldPlus',ticket:'Ticket',tonic:'FlaskConical',charm:'Sun',move:'Ship',supply:'PackageOpen',rest:'Armchair',fight:'Swords',investigate:'Search',close:'DoorOpen',task:'Flag',pact:'Handshake',betray:'Skull',ready:'Hourglass',confirm:'Check',reroll:'Dices',cast:'Dices',invite:'HandHeart',assist:'HandHeart',aid:'HandHeart',use:'Sun',intercept:'Search',escort:'Shield',summon:'Eye'}
const pad=n=>String(n).padStart(2,'0')
function meter(value,max,kind,loss=0){
 return '<div class="relics">'+Array.from({length:max},(_,i)=>{
   const state=i>=value?'spent':i>=value-loss?'atRisk':'full'
   return '<img alt="" class="'+state+'" src="./'+kind+'.webp">'
 }).join('')+'</div>'
}
function gateSummary({open,loss}){
 return '异界之门 '+open.length+' 扇，本次危机预计扣 '+loss+' 格，剩余 '+(s.doom-loss)+' 格。'
}
function doomDisplay(s){
 if(s.awake){
   const left=remaining(s)
   return '<button class="doom reckoning" data-ui="journal" data-tip="倒计时结束前完成最终目标">'+I('Eye',24)+'<div>最终期限 <b>'+left+' 时</b>'+meter(Math.ceil(left*10/Math.max(1,s.awakeDuration)),10,'doom')+'</div></button>'
 }
 const gates=gatePressure(s)
 const locations=gates.open.map(id=>cities[id].name).join('、')
 const tip=gateSummary(gates)+(locations?'未封的门位于'+locations+'。':'')+'末日归零后古神觉醒。'
 return `<button class="doom" data-ui="help" aria-label="末日 ${s.doom}。${tip} 查看调查手册" data-tip="${tip}">
   ${I('Eye',24)}<div><div class="doomForecast"><span>末日 ${s.doom}</span><span class="gateTotal"><img src="./gearGate.webp" alt="">${gates.open.length}</span></div>
   ${meter(s.doom,initialDoom(s.players.length,s.difficulty),'doom',gates.loss)}</div>
 </button>`
}
function btn(id,icon,title,cls='',tip=title){
 const key=({journal:'journal',leave:'leave',quit:'quit',fullscreen:fullscreenOn?'exitFullscreen':'fullscreen'})[id]||icon
 if(cls.includes('only')||['help','menu','sound','journal','history','home','copy','leave','quit'].includes(id)||id==='online'&&online)
   return '<button class="tool '+cls+'" data-ui="'+id+'" data-tip="'+esc(tip)+'" aria-label="'+esc(title)+'">'+symbol(key)+'</button>'
 return '<button class="'+cls+'" data-ui="'+id+'" data-tip="'+esc(tip)+'" aria-label="'+esc(title)+'">'+I(icon)+'<span>'+title+'</span></button>'
}
let s,me=0,selected,started=false,screen='',muted=false,role=0,net,room,online=false,netAvailable=false,opts=[],choice=0,toastTimer,paused=false
const levels=readLevels(localStorage),foley=createFoley()
let menuTab=0,sample='press',manualReturn=false
let lastSaved=0
const storage=typeof localStorage==='undefined'?null:localStorage
function readSave(){return loadSave(storage,roles)}
function saveNow(){
 if(online||!started||!s||s.end)return
 lastSaved=performance.now()
 return writeSave(storage,{state:s,me,role:s.players[0]?.role??role,elapsed})
}
function clearProgress(){return clearSave(storage)}
let tripPending=''
let prevRound,prevArc,prevCity,prevDice,prevLog,elapsed=0
function sound(name,rate=1){
 if(name==='roll'||name==='bell')foley.stop()
 if(!levels.effects&&name!=='bell')return
 if(muted)return
 const a=new Audio('./'+name+'.ogg')
 a.playbackRate=rate;a.preservesPitch=false
 a.volume=name==='bell' ? .34 : levels.effects*.005;a.play().catch(()=>{})
}
function toast(msg){
 $('toast').innerText=msg;$('toast').classList.add('show')
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3000)
}
function dismiss(){
 foley.stop();manualReturn=false
 if(screen==='journal'){journalTab=0;journalOffsets.fill(0)}
 clearFolder()
 if(screen==='end')endReviewed=true
 if(intro&&screen!=='title'){show('title');return}
 screen='';modal.close();modal.dataset.prev=''
}
function newTeam(r,size){
 const team=fillTeam([r],size)
 return createGame(team,crypto.getRandomValues(new Uint32Array(1))[0],team.slice(1).map((_,i)=>i+1),false,true,0,settings.difficulty,playableMode(settings.mode),settings.idle,"solo")
}
function solo(r,size=2,game=newTeam(r,size)){
 role=choice=r;online=false;me=0;started=false;paused=false
 s=game
 reset()
}
function reset(){
 foley.reset()
 tripPending=''
 clearFolder();endReviewed=false;bulletins=[];elapsed=0;seen=s.serial;intro=false
 clearTimeout(travelTimer);travel.hidePopover();revealDue=!!s.awake&&!s.end
 clearTimeout(awaiting);awaiting=null
 $('toast').classList.remove('show')
 dismiss();selected=prevCity=s.players[me].city;prevDice='';prevRound=s.round;prevArc=s.arc;prevLog=s.logs.at(-1)?.text
 render()
}
function resume(rec){
 foley.reset()
 role=choice=rec.role;online=false;me=0;started=true;paused=false
 s=rec.state;elapsed=rec.elapsed
 tripPending=''
 clearFolder();endReviewed=false;bulletins=[];seen=s.serial;intro=false
 clearTimeout(travelTimer);travel.hidePopover();revealDue=!!s.awake&&!s.end
 clearTimeout(awaiting);awaiting=null
 $('toast').classList.remove('show')
 dismiss()
 selected=prevCity=s.players[me].city;prevDice='';prevRound=s.round;prevArc=s.arc;prevLog=s.logs.at(-1)?.text
 render()
}
function submit(cmd){
 started=true
 if(online)net.send(cmd)
 else act(s,me,cmd)
 render();saveNow()
}
function command(a,cls='',label=a.label){
 return '<button data-act="'+opts.indexOf(a)+'" class="command '+cls+'" data-kind="'+a.cmd.type+'" data-tip="'+esc(a.disabled||(a.cmd.type==='confirm'&&a.cmd.phase?label:a.trip?a.trip.via+' · '+a.desc:a.desc))+'" '+(a.disabled?'aria-disabled="true"':'')+'>'+(a.cmd.type==='rescue'?'<img class="kitIcon" src="./gearCare.webp" alt="">':I(ico[a.cmd.type],25))+'<span>'+label+'</span></button>'
}
function tripCommands(){
 return opts.filter(a=>a.trip).map(a=>{
   const {pass,hours}=a.trip
   const label=(pass==='ticket'?'用票 ':pass==='compass'?'免票 ':'前往')+cities[a.cmd.to].name
   return command(a,pass||!opts.some(x=>x.trip?.pass)?'prime':'',label+' '+hours+' 时')
 }).join('')
}
function logArt(l){
 return l.art!=null?'raid'+l.art:l.card||l.gateArt||(/补给|物资|使用/.test(l.text)?'crate':/货单|抵达|前往/.test(l.text)?'cargo':/之门/.test(l.text)?'seal':/教团|教徒/.test(l.text)?'fight':/深潜者/.test(l.text)?'seafoe':'logbook')
}
function dispatchRow(l){
 if(!l.ui)return logList([l])
 const title=l.urgent?(cards[l.card]?.title||'急电')+(l.more?' · 另有 '+l.more+' 项':''):stamp(l.at)
 return '<button class="log '+(l.urgent?'danger':'')+'" data-ui="'+l.ui+'">'+illustration(l.card||'logbook')+'<span><small>'+esc(title)+'</small><br>'+esc(l.text)+'</span></button>'
}
function logList(logs){
 return logs.slice().reverse().map(l=>'<button data-ui="record'+l.id+'" class="log '+l.kind+'">'+illustration(logArt(l))+'<span><small>'+stamp(l.at)+(cards[l.card]?'　'+cards[l.card].title:'')+'</small><br>'+esc(l.text)+'</span></button>').join('')
}
function telegramBook(logs){
 let day
 return logs.slice().reverse().map(l=>{
   const [date,hour]=stamp(l.at).split(' 日 ')
   const divider=date===day?'':'<h3>'+date+' 日</h3>'
   day=date
   const mark=l.type==='investigate'&&l.receipt?evidenceSeal(l.kind==='success'):l.kind==='danger'?'<strong>危</strong>':''
   const title=cards[l.card]?.title
   return divider+'<button class="telegram" data-ui="record'+l.id+'"><small>'+hour+'<br>'+esc(cities[l.city]?.name||'')+'</small><span>'+
     (title?'<b>'+esc(title)+'</b>':'')+esc(l.text)+'</span>'+mark+'</button>'
 }).join('')
}
let telegramReturn
function telegramPosition(){
 const list=modal.querySelector('.telegrams')
 const edge=list.getBoundingClientRect().top
 const row=Array.from(list.querySelectorAll('.telegram')).find(el=>el.getBoundingClientRect().bottom>edge)
 return {top:list.scrollTop,id:row?.dataset.ui,y:row?.getBoundingClientRect().top-edge,focus:modal.contains(document.activeElement)?document.activeElement.dataset.ui:null}
}
function restoreTelegrams(pos){
 const list=modal.querySelector('.telegrams')
 const row=list.querySelector('[data-ui="'+pos.id+'"]')
 if(row)list.scrollTop+=row.getBoundingClientRect().top-list.getBoundingClientRect().top-pos.y
 else list.scrollTop=pos.top
 if(pos.focus)modal.querySelector('[data-ui="'+pos.focus+'"]')?.focus({preventScroll:true})
}
function art(){return s.arc==null?'':'<div class="art" style="background-image:url(./'+(s.arc===0&&!s.awake?'scene8':'arc'+s.arc)+'.webp)"></div>'}
function overlay(name){
 const el=document.createElement('div')
 el.popover='manual';el.className=name
 document.body.append(el)
 return el
}
const travel=overlay('travel'),tip=overlay('hint')
travel.setAttribute('role','status')
function announce(lines){
 travel.classList.toggle('belowBar',!modal.open)
 travel.textContent=lines.join('　·　')
 travel.hidePopover();travel.showPopover()
 clearTimeout(travelTimer)
 travelTimer=setTimeout(()=>travel.hidePopover(),2800)
}
let hintTimer,hintTarget,hintAnchor
function hideHint(){hintTarget=hintAnchor=null;clearTimeout(hintTimer);tip.hidePopover()}
function placeHint(){
 if(!hintAnchor)return
 const rect=hintAnchor.getBoundingClientRect()
 const width=tip.offsetWidth,height=tip.offsetHeight
 const left=rect.left+(rect.width-width)/2
 const top=rect.bottom+height+12<=innerHeight?rect.bottom+6:rect.top-height-6
 tip.style.left=Math.max(6,Math.min(innerWidth-width-6,left))+'px'
 tip.style.top=Math.max(6,Math.min(innerHeight-height-6,top))+'px'
}
function showHint(target,anchor=target){
 hintTarget=target
 hintAnchor=anchor
 tip.textContent=target.dataset.tip
 tip.showPopover()
 placeHint()
}
window.addEventListener('resize',placeHint)
document.addEventListener('wheel',hideHint,{passive:true})
document.addEventListener('pointerover',e=>{
 const target=e.target.closest('[data-tip]')
 if(!target||target.contains(e.relatedTarget)||e.pointerType==='touch')return
 hideHint()
 if(target.matches('#modal[data-page=roll] :is([data-kind=reroll],[data-kind=confirm])'))return
 hintTimer=setTimeout(()=>{
   if(!target.matches(':hover'))return
   showHint(target)
 },target.ariaDisabled==='true'?140:420)
})
document.addEventListener('pointerout',e=>{
 if(!e.target.closest('[data-tip]')?.contains(e.relatedTarget))hideHint()
})
document.addEventListener('focusin',e=>{
 const pin=e.target.closest('.ea-pin')
 if(!e.target.matches(':focus-visible'))return
 const target=pin?.querySelector('.foePin,.investigationPin,.fieldPin,.relayPin,.postPin,.supplyPin')||e.target.closest('[data-tip]')
 if(!target||target.matches('#modal[data-page=roll] :is([data-kind=reroll],[data-kind=confirm])'))return
 hideHint()
 showHint(target,pin||target)
})
document.addEventListener('focusout',hideHint)
document.addEventListener('pointerdown',hideHint)
document.addEventListener('scroll',hideHint,true)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)foley.stop()
 if(online&&started)net.send({type:'background',hidden:document.hidden})
 if(document.hidden&&!online&&started&&s&&!s.end)saveNow()
})
document.addEventListener('pagehide',()=>{if(!online&&started&&s&&!s.end)saveNow()})
document.addEventListener('contextmenu',e=>{if(e.target.closest&&e.target.closest('#atlas,button'))e.preventDefault()})
const settings={track:localStorage.getItem('atlas-track')==='18'?18:17,idle:idleRules(),mode:0,practiceSize:2,fill:0,rival:0,difficulty:1}
let idleOpen=false
function idlePicker(){
 const c=settings.idle
 const controls=Object.entries(idleFields).map(([key,[label,min,max,step]])=>{
   const value=c[key],limit=key==='perActionCap'?c.poolCap:max
   const button=(delta,sign,disabled)=>'<button type="button" data-ui="adjust" data-key="'+key+'" data-step="'+delta+'" aria-label="'+label+sign+'" '+(disabled?'disabled':'')+'>'+sign+'</button>'
   return '<div><b>'+label+'</b>'+button(-step,'−',value<=min)+'<strong>'+(step<1?Math.round(value*100)+'%':value+' 时')+'</strong>'+button(step,'＋',value>=limit)+'</div>'
 }).join('')
 return '<section class="reserve"><button data-ui="expandIdle" aria-expanded="'+idleOpen+'">'+I('Hourglass')+'余暇池　'+(c.poolCap?'积累 '+Math.round(c.idleGainRate*100)+'%　上限 '+c.poolCap+' 时':'关闭')+'　'+(idleOpen?'收起':'调整')+'</button>'+
 (idleOpen?'<div class="steps">'+controls+'<div><b>旅行抵扣</b><button data-ui="toggleTrip" aria-pressed="'+c.applyTravel+'">'+(c.applyTravel?'开启':'关闭')+'</button></div></div><small>等候时攒下的余暇，可缩短下一次行动。上限设为零即可关闭。</small></section>':'</section>')
}
function difficultyPicker(){
 return '<div class="difficulty">'+segments('difficulty','调查难度',difficulties.map((v,i)=>[i,v.name]))+'<span aria-live="polite">'+difficulties[settings.difficulty].hint+'</span></div>'+
 (experimental?'<div class="difficulty">'+segments('mode','扩展规则',ex.modes.map((name,i)=>[i,name]))+'<span>'+['循着证物追查真相，赶在古神降临前完成仪式。','揭幕后，凭功勋换取武器和遗物。','备好行装，赶赴受袭的城市，守住防线。'][settings.mode]+'</span></div>':'')+
 idlePicker()
}
function segments(key,label,options){
 return '<div class="fillLabel" role="group" aria-label="'+label+'">'+label+options.map(([value,name])=>
 '<button data-ui="option" data-key="'+key+'" data-value="'+value+'" aria-pressed="'+(settings[key]===value)+'">'+name+'</button>').join('')+'</div>'
}

function freight(s,p){
 const box=s.shipment
 if(!box)return ''
 const from=cities[box.from].name
 const status=box.attempted?'扣货检定中':p.traitor?'押运中':'可在两地拦截'
 return '<div class="freight"><b>'+from+'发往孟买　'+Math.ceil(box.left)+' 时</b><br>'+status+'</div>'
}
function render(){
 const p=s.players[me];if(!p)return
 const roleData=roles[p.role], o=objective(s,me), t=Math.max(0,Math.ceil(s.time))
 if(p.city!==prevCity){prevCity=p.city;if(!['district','care','relayInfo'].includes(screen))selected=p.city}
 opts=actions(s,me,selected)
 const get=type=>opts.find(a=>a.cmd.type===type)
 const dice=p.roll?(p.roll.phase||'')+p.roll.dice.join('')+':'+p.roll.changes.length:''
 if(dice&&dice!==prevDice){sound('roll');castFrom=prevDice&&(!p.roll.phase||prevDice.startsWith(p.roll.phase))?(p.roll.changes.at(-1)?.indices??p.roll.changes.at(-1)?.index??-1):-1}
 prevDice=dice
 let bell=false
 const urgent=s.threat&&threatRemaining(s)<=8?s.threat.id:null
 if(urgent&&urgent!==lastWarning&&!intro&&!s.end)sound('bell',.65)
 lastWarning=urgent
 if(s.serial>seen){
   const fresh=s.logs.filter(l=>l.id>seen)
   seen=s.serial
   const receipt=fresh.find(l=>l.owner===me)
   if(receipt)toast(receipt.text)
   const dose=fresh.find(l=>l.medicine===me)
   if(dose&&!dose.card)announce([dose.text])
   const trips=fresh.filter(l=>s.players.some((q,i)=>i!==me&&['前往','抵达'].some(v=>l.text.startsWith(roles[q.role].name+v))))
   const alerts=fresh.filter(l=>l.broadcast)
   if(alerts.length){
     const messages=alerts.filter(l=>!['relay','fieldwork'].includes(l.type)||l.actor!==me)
     bulletins.push(...messages.filter(l=>!l.awakening&&!l.rollcall))
     if(alerts.some(l=>l.awakening||l.rollcall))revealDue=true
     const visible=p.roll?.foe?messages.filter(l=>l.type!=='warning'&&l.type!=='threat'):messages
     if((screen||p.roll)&&visible.length)announce(visible.map(l=>l.text))
     bell=true
   }else if(fresh.some(l=>l.care!=null))announce(fresh.filter(l=>l.care!=null).map(l=>l.text))
   else if(fresh.some(l=>l.reply&&l.actor!==me))announce(fresh.filter(l=>l.reply&&l.actor!==me).map(l=>l.reply))
   else if(trips.length)announce(trips.map(l=>l.text))
   // The last shore cable is read on the ending page.
   const result=fresh.find(l=>l.actor===me&&cards[l.card]||l.text===roleData.name+'的目标已被队友解决，可另选行动')
   if(result&&!(s.end&&s.win&&result.reply&&result.city!=='hawaii'))screen='outcome'+result.id
 }
 if(s.round!==prevRound){prevRound=s.round;bell=true}
 if(s.arc!==prevArc){prevArc=s.arc;bell=true;revealDue=true}
 if(bell&&!urgent)sound('bell',s.threat ? .8 : 1)
 bulletins=bulletins.filter(l=>l.type!=='warning'||l.id===s.threat?.id)
 if(screen.startsWith('bulletin')&&s.logs.find(l=>l.id===Number(screen.slice(8)))?.type==='warning'&&screen!=='bulletin'+s.threat?.id)screen=''
 if(p.roll&&['preview','menu','help'].includes(screen))screen=''
 if((screen==='relayInfo'||screen==='preview'&&pending==='relay')&&!supportEvent(s,me))screen=''
 if(screen!=='preview'){clearTimeout(awaiting);awaiting=null}
 if(!screen.startsWith('outcome')&&screen!=='roles'){
   if(s.end){if(!endReviewed&&folder?.view!=='end'){clearFolder();screen='end'}}
   else if(revealDue&&!p.roll&&!awaiting&&screen!=='preview'){clearFolder();screen='reveal';revealDue=false}
   else if(!screen&&!p.roll&&bulletins.length)screen='bulletin'+bulletins.shift().id
 }
 renderMap($('atlas'),s,me,selected,(city,care,relay,info)=>{sound('click');selected=city;if(info&&!p.roll)screen='district';if(relay)screen='relayInfo';if(care)screen='care';render()})
 if(hintTarget&&!hintTarget.isConnected)hideHint()
 else if(hintTarget?.matches('.ea-site [data-tip]')&&tip.textContent!==hintTarget.dataset.tip){
   tip.textContent=hintTarget.dataset.tip
   placeHint()
 }
 put('bar',`<div class="brand">${seal}<div>诡秘航图<small>ELDRITCH ATLAS</small></div></div>
 <div class="clock"><div class="round">${stamp(Math.floor(s.round*80-s.time))}</div>
 <div class="timer ${t<=15?'red':''} ${urgent?'urgentClock':''}"><span class="watch" style="--arc:${t*4.5}deg"><img src="./sand.webp" alt=""></span><b data-tip="距下次危机 ${t} 小时">${t} 时</b></div>
 <strong>${s.arc===null?'探索期':s.awake?'觉醒期':'追查期'}</strong></div>
 ${doomDisplay(s)}
 <nav>${(online?btn('online','Users','房间','online'):'')+btn('sound',muted?'VolumeX':'Volume2',muted?'开声':'静音','only')+btn('guide','CircleHelp','手册','only')+btn('menu','Settings','菜单','only')}</nav>`)
 put('party','<h4>'+I('Users')+'小队 '+'<em>'+s.players.length+'</em>'+'</h4>'+s.players.map((q,i)=>{
 return '<button data-ui="player'+i+'" class="member '+(q.traitor?'cult ':'')+(i===me?'self':'')+'">'+pic(q.role)+'<div><b>'+roles[q.role].name+'</b><small>'+esc((q.traitor?'教团 · ':'')+(q.bot?'人机':online?'P'+(i+1)+' · '+(i===me?'我':room?.players[i]?.name||'队友'):i===me?'我':'人机'))+'</small><p>'+I('MapPin',12)+(q.busy?cities[q.busy.to].name+' · '+Math.ceil(q.busy.left)+' 时后到':q.ready?(q.down?(q.down.severe?'重伤 · 等待救助':'休养 · '+Math.ceil(Math.max(0,q.down.until-s.tick))+' 时后自愈'):'失能'):cities[q.city].name)+'</p><small>体力 '+q.hp+'　理智 '+q.san+'</small></div></button>'
 }).join(''))
 const brief=shortGoal(s,me,o,opts)
 put('right',`<section class="frame goal"><h4>${I('Focus')}目标 ${btn('journal','BookOpen','卷宗')}</h4>
 <button class="goalbody" data-ui="journal">${freight(s,p)||art()}<b>${brief.title}</b><p>${brief.text}</p></button>${s.mode>=2?fronts(s):''}</section>
 <section class="frame feed"><h4>${I('Radio')}电报 ${btn('history','History','历史','only')+btn('fold','ChevronDown','折叠','only')}</h4>${feedRows(s).map(dispatchRow).join('')}</section>`)
 const bag=p.items.map(item=>{
   const use=opts.find(a=>a.cmd.item===item&&!a.disabled)
   const tip=use?'点击打开背包 · '+use.desc:items[item].desc
   return '<button data-ui="bag" class="slot'+(use?' usable':'')+'" data-tip="'+tip+'">'+itemArt(item)+'<span>'+items[item].name+'</span></button>'
 })
 while(bag.length<4)bag.push('<button class="slot empty" data-ui="bag">'+I('Plus')+'</button>')
 const gauge=(field,label,icon)=>'<div class="gauge '+field+'">'+I(icon,17)+'<span>'+label+'</span>'+meter(p[field],roleData[field],field)+p[field]+'/'+roleData[field]+'</div>'
 const move=get('move')
 if(p.busy||s.end)tripPending=''
 if(tripPending)for(const a of opts)if(a.trip)a.disabled='行程确认中'
 const ritual=opts.find(a=>Object.hasOwn(duties,a.cmd.type))
 const main=opts.filter(a=>!Object.hasOwn(duties,a.cmd.type)&&!['rescue','aid','assist','move','ready','use'].includes(a.cmd.type))
 const careCount=opts.filter(a=>a.cmd.type==='rescue').length
 const loc=cities[selected]
 const active=move||main.find(a=>!a.disabled)
 const details=selected===p.city?'':(s.sites[selected].enemy?' · 韧性 '+s.sites[selected].enemy:'')+(s.sites[selected].gate?' · 异界之门':'')
 put('dock',`<button class="hero" data-ui="player${me}"><div class="portrait">${pic(p.role)}</div><div><div class="name">${p.traitor?"教团 · ":""}${roleData.name} ${I('ChevronRight',15)}</div>${gauge('hp','体力','Heart')+gauge('san','理智','Brain')}<div class="clue">${I('KeyRound',15)}线索 <b>${p.clues}</b> ${s.idle.poolCap?`余暇 <b id="reserveValue"></b>`:""}</div></div></button>
 ${p.kit?equipment(p,bag):'<section class="pack"><button data-ui="bag">'+I('Backpack')+'背包 '+p.items.length+'</button><div>'+bag.slice(0,4).join('')+'</div></section>'}
 <section class="action"><div class="where">${I(['Anchor','Newspaper','Landmark'][loc.type])}<b>${loc.name}</b><span>${['港口','报社','大学'][loc.type]+details}</span>
 ${selected!==p.city?btn('home','LocateFixed','返回所在地'):''}</div>
 <div class="choices">${s.end?btn('end','BookOpen','查看结局','prime'):p.roll?'检定进行中':move?tripCommands():p.busy||p.ready||p.cool>0||selected!==p.city?district(s,me,selected).status:(s.sites[selected].wave?.warning?btn('siege','ShieldPlus','城防'):'')+(careCount?btn('care','HandHeart','救助 '+careCount,active?'':'prime'):'')+(ritual?btn('ritual','Users',s.arc===2?ritual.label:'礼堂协作','command'):'')+main.map(a=>command(a,a===active?'prime':'',a.cmd.type==='investigate'&&a.disabled?a.disabled:a.label)).join('')||'选择地图城市'}</div></section>
 ${btn("history","History","记录","archive")}`)
 if($('reserveValue'))$('reserveValue').textContent=p.pool
 if(screen)show(screen)
 else if(p.roll&&!s.end)show('roll')
 else if(modal.open)dismiss()

}

const bios=[
 '在南太平洋跑了二十年货运，早年在深海航道见过退潮露出的石阶，随身总带着旧潮汐表。',
 '曾任伦敦晚报海事专栏编辑，因总编压下几封撞期的怪信，开始同各地同行私下核对电报。',
 '辞去警职后专替失踪船员的家属查访下落，不信传闻，只认门闩划痕、票根缺口与证词破绽。',
 '常驻海外口岸的领事文书，经手过几批查无原主的过境邮袋，能凭关防与商行关系调拨物资。',
 '专治古籍校勘与碑铭考据，自馆际互借中撞见两部字序颠倒的同版刻本，便开始追查异界裂隙。',
 '随远征船与港口检疫站出诊多年，见过太多并非风浪所致的失温与梦游，擅长稳住全队心神。'
]
function roleGrid(lobby=false){
 return '<div class="grid">'+roles.map((r,i)=>{
   const other=lobby&&room.players.findIndex((q,j)=>j!==room.me&&q.picked&&q.role===i)
   const taken=lobby&&other>=0
   const tag=taken?'P'+(other+1)+' · '+esc(room.players[other].name):choice===i?'我的选择':''
   return '<button class="'+(taken?'taken':choice===i?'chosen':'')+'" '+(taken?'disabled':'')+' data-ui="choose'+i+'">'+pic(i)+'<b>'+r.name+'</b>'+(lobby?'<small>'+tag+'</small>':'')+'</button>'
 }).join('')+'</div>'+profile(choice)
}
function lobbyBody(){
 const {players,me,owner}=room
 const clash=new Set(players.map(q=>q.role)).size!==players.length
 const auto=online?s.players.slice(players.length).map(p=>p.role):fillTeam(players.map(p=>p.role),room.fill).slice(players.length)
 const extras=auto.map((r,i)=>'<div class="seat botSeat">'+pic(r)+'<div><b>P'+(players.length+i+1)+' · 人机</b><small>'+roles[r].name+'</small><small>'+(online?'调查中':'可让位')+'</small></div></div>').join('')
 const seats=players.map((q,i)=>'<div class="seat '+(i===me?'mine':'')+'">'+pic(q.role)+'<div><b>P'+(i+1)+' · '+esc(q.name)+'</b><small>'+(i===me?'我 · ':'')+(q.owner?'房主 · ':'')+roles[q.role].name+'</small><small>'+(!q.connected?'离线':online?'调查中':q.ready?'已就绪':'选角中')+'</small></div></div>').join('')
 const wait=!room.compatible?"请使用相同版本加入":players.length<2?'等待好友加入':clash?'角色重复，请改选':players.some(q=>!q.ready)?'等待队员准备':'全员就绪'
 const link=lanEntry&&room.code?'<label class="inviteRow">邀请链接<input id="inviteLink" readonly spellcheck="false" value="'+esc(inviteLink(room.code))+'"><button data-ui="copy">复制邀请</button></label>':''
 const controls=owner?btn('start','Play','开始游戏','prime').replace('<button',wait==='全员就绪'?'<button':'<button disabled'):btn('readySeat','Play',players[me]?.ready?'取消准备':'准备就绪','prime',players[me]?.ready?'取消准备':'准备就绪')
 return '<div class="roomHead">房间码 <b>'+esc(room.code||'重连席位')+'</b>'+btn('copy','Copy',link?'复制邀请链接':'复制房间码')+'<em>'+ex.modes[room.mode||0]+' · '+difficulties[room.difficulty??1].name+'　'+players.length+' 真人 · '+auto.length+' 人机　'+(room.betrayal?'允许分歧':'共同调查')+'</em>'+btn('leave','DoorOpen','离开房间')+'</div>'+link+'<section class="seats">'+seats+extras+'</section>'+(online?'':roleGrid(true)+'<div class="launch">'+wait+controls+'</div>')
}
let castFrom=null,replacing=''
function profile(n,q){
 const r=roles[n]
 // 选角时让同一格按六份文案中最高的一份排版。局内详情只显示当前队员。
 const paragraph=lines=>q?'<p>'+lines[n]+'</p>':'<p class="roleLines">'+lines.map((line,i)=>
   '<span'+(i===n?'':' aria-hidden="true"')+'>'+line+'</span>').join('')+'</p>'
 const vital=(k,label)=>'<span>'+label+'</span>'+meter(q?q[k]:r[k],q?r[k]:7,k)+'<b>'+(q?q[k]+'/':'')+r[k]+'</b>'
 return '<section class="profile">'+pic(n)+'<div><h3>'+r.name+'</h3><div class="vitals">'+vital('hp','体力')+vital('san','理智')+'</div>'+paragraph(bios)+paragraph(roles.map(role=>role.skill))+'</div>'+radar(r.stats)+'</section>'+(q?worn(q):'')
}
const itemArt=k=>'<img class="itemart" src="./'+(k==='medkit'?'gearCare':k)+'.webp" alt="'+items[k].name+'">'
function die(x,j){
 const faces=['','', 'rotateY(90deg)','rotateX(90deg)','rotateX(-90deg)','rotateY(-90deg)','rotateY(180deg)']
 const turns=['','rotateY(0deg)','rotateY(-90deg)','rotateX(-90deg)','rotateX(90deg)','rotateY(90deg)','rotateY(-180deg)']
 const dots=['',[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]]
 return '<div class="cube '+(x>=5?'hit':'')+'" aria-label="'+x+' 点" style="--turn:'+turns[x]+';--lag:'+j*45+'ms">'+faces.slice(1).map((f,k)=>'<div class="'+(k+1===x?'resultFace':'')+'" style="--face:'+f+' translateZ(23px)">'+Array.from({length:9},(_,n)=>dots[k+1].includes(n+1)?'<b></b>':'<span></span>').join('')+'</div>').join('')+'</div>'
}
function outcomePreview(a,p){
 const type=a.cmd.type
 if(a.result)return [a.result.reward,a.result.penalty]
 if(a.cumulative)return ['每颗成功骰推进 1',s.prepared?.ward!=null?'免扣理智':'理智 −1']
 if(type==='fight')return ['每颗削减 1 韧性','未抵消伤害扣体力']
 if(type==='close')return ['封闭异界之门',ex.level(p,'R1')===2&&p.kit.seal!==s.round?'旧印保护并重掷一骰':'理智 −1']
 return [{task:'完成当前任务',escort:'启运货箱',intercept:'扣下货箱',summon:'教团获胜'}[type],type==='intercept'?'放行，理智 −1':type==='task'?'理智 −1，下次加骰':'理智 −1']
}
function poolLabel(stat,pool,bonus){
 return stat+' '+pool+' 骰'+(bonus?'（个人 '+(pool-bonus)+' · 协查 '+bonus+'）':'')
}
function checkFooter(a,p){
 const type=a.cmd.type,fight=type==='fight'
 const chance=Math.round(100*odds(a.pool,a.need))
 const goalText=fight?'清敌需 '+a.need+' 颗':a.cumulative?'推进需 1 颗':'需 '+a.need+' 颗成功'
 const oddsText=a.need>a.pool?(fight?'可削弱敌人':'需同城协查'):'初掷 '+chance+'%'
 const [base,risk]=outcomePreview(a,p)
 const site=s.sites[p.city],w=site.wave
 const rewards=[base],notes=[]
 if(fight&&!w){
   const will=a.will?'意志 '+a.will+' 骰　':''
   const foe=enemyAt(s,p.city)
   const danger=foe.horror-(a.will||0)>=p.san&&!p.items.includes('tonic')?'意志全中仍会失能':
     ex.incoming(s,p,{foe},a.pool).loss>=p.hp&&!p.items.includes('medkit')?'力量全中仍会失能':''
   const credit=ex.canEarn(p,'fight:'+p.city+'-'+(site.spawn||s.round))?' · 清场功勋 +1':''
   return '<div class="testOdds"><b>'+enemyInfo(s,p.city)+'</b><br>'+will+poolLabel(a.stat,a.pool,a.bonus)+'　'+preview(s,p,durations.fight)+credit+(danger?'<br><span class="risk">'+danger+'</span>':'')+'</div>'
 }
 if(p.kit&&['investigate','close','task'].includes(type)){
   const key=type+':'+(type==='task'?a.taskIndex:p.city+'-'+s.round)
   if(ex.canEarn(p,key))rewards.push('功勋 +1')
   if(!p.traitor&&!p.kit.find&&!p.kit.found&&!a.cumulative)rewards.push('可能发现遗物')
 }
 if(fight){
   if(!w&&ex.canEarn(p,'fight:'+p.city+'-'+(site.spawn||s.round)))rewards.push('清场功勋 +1')
   if(w)notes.push('街垒 '+w.wall+' · 剩余 '+Math.ceil(w.left)+' 时')
   if(!w?.attacks.includes(me))notes.push('恐惧 · 意志 '+(roles[p.role].stats[4]+ex.bonus(p,4))+' 骰，零成功理智 −1')
 }
 if(a.cumulative)notes.push('进度 '+s.seal+'/'+goal(s)+(a.seaJob?'':' · '+ritualStatus(s)))
 if(a.disabled)notes.push(esc(a.disabled))
 const reward=rewards.join('，')
 return '<div class="testOdds"><b>'+poolLabel(a.stat,a.pool,a.bonus)+'</b> · '+goalText+' · '+oddsText+' · '+preview(s,p,durations[type])+
   '<br><span class="pass">'+(fight?'命中':'成功')+'　'+reward+'</span><span class="risk">'+(fight?'受伤':a.cumulative?'零成功':'失败')+'　'+risk+'</span>'+(notes.length?'<br>'+notes.join(' · '):'')+'</div>'
}
function receiptView(l){
 if(l.type!=='investigate')return esc(l.receipt)
 // Keep the plain-text receipt in saves and logs.
 const [heading,...effects]=l.receipt.split(' · ')
 return evidenceSeal(l.kind==='success')+esc([heading.replace(/(已核实|未核实)$/,''),...effects].join(' · '))
}
function changes(roll){
 return (roll.changes||[]).map(c=>'<div>'+esc(c.text)+'</div>').join('')
}
function threatNote(s,includeTitle=true){
 const w=s.threat
 if(!w)return ''
 const time=threatRemaining(s)+' 小时后'+(w.first?'首批出发':w.until?'敌人出发':'危机结算')
 const risk=warded(s)?'先前的考察可化解这次危险。':'若届时仍有守敌，'+w.effect+'。'
 return '<div class="report">'+cities[w.city].name+(includeTitle?' · '+cards[w.card].title:'')+' · '+time+'<br>'+risk+'</div>'
}
const nextResult={
 seaAxis:'水手打了个结，把穿过斜槽的缆绳交给下一班人。',
 seaExit:'灯光又越过一道矮墙，艇上的人伸出桨来接应。',
 seaSteam:'汽阀松动了，轮机长用油布擦亮了表盘，指针还在往上走。',
 seaRope:'水手把散开的绳头拉过栏杆，扔进了海里。',
 seaNames:'问到同舱的铺位，那人连枕头底下藏了什么都说了出来。大副在他名字旁画了个钩。',
 seaPlate:'这一页记下了两次涨潮的间隔，摄影师替你把数字抄到了电报纸上。',
 seaMail:'港务处把改道的命令重发了一遍，这回船长亲自签了收条。',
 seaKey:'署名处那两声短促的敲击一响，你便示意报务员把这封急电转发出去。'
}
const continuations={
 seaAxis:'水手把剩下的绳圈递了过来，下一段斜槽已经没入水中。',
 seaSteam:'轮机长指给你看那只锈住的汽阀，两个人得一同扳动扳手。',
 seaNames:'大副把名册翻过一页，下一副担架已经抬到了灯下。',
 seaPlate:'摄影师又取出一张底片，页边那几行铅笔字要放大了才看得清。',
 seaMail:'海事处又接到一艘船的来电，问那一带还有多少人等着救援。',
 seaKey:'又有一份急电用了远征船的呼号，你请值班员把耳机接过来。',
 seaExit:'灯光在下一个转角停住了，你俯身去找系缆环上的刻痕。',
 seaRope:'绞盘底下还缠着一根拖缆，水手用撬棒把它挑起来，好让你下斧。',
 fight:'沟边那人还在撕纸，你得先挤过巷口这堵人墙。',
 seafoe:'巡夜人把灯举高了些，墙角那东西又朝你挪了一步。',
 cultfoe:'列车已经动了，挡在过道里的两个人还紧紧抓着你的箱子。',
 gatefoe:'桌椅还在一张接一张地向后挪，管理员背靠书架，已经无处可退。'
}
function seaOpening(s){
 if(!s.awake)return story(0,'点名')+story(0,'觉醒前')
 return story(0,'觉醒')+story(0,s.progress.includes(3)?'觉醒后':'提前觉醒')
}
function seaEnding(s){
 const last=s.logs.findLast(l=>l.type==='task'&&l.index===4&&l.kind==='success')
 const cable=last?.city!=='hawaii'&&cards[last?.card]?(last.repeat?nextResult[last.card]:cards[last.card].ok)+'<br>'+(last.reply||'')+'<br>':''
 return '<p class="prose">'+cable+(s.awake?'轮机长把汽阀开到了底，船尾的浪花却已漫过栏杆。舵手猛地回舵，迎着追来的巨物撞了过去。等那一片泛着绿沫的海水重新聚拢，远征船已经驶出了石城。':'涌浪托起船身时，船尾的缆绳绷得笔直。石门沿着斜槽慢慢滑回原处，舵手趁着回流把船带出了海湾。')+'</p>'
}
function retryStory(retry,c){
 return '<div class="report">'+esc(retry.summary)+'</div><p class="prose">'+esc(retry.text)+'</p><details class="originStory"><summary>查看完整原文</summary><p class="prose">'+c.body+'</p></details>'
}
function aftermath(l,c,variant=null){
 if(l.cancelled||l.broken)return ''
 if(l.type==='warning')return ''
 if(l.result==='full')return '站长在最后一张货单上盖了停运的戳记。'
 if(l.type==='threat'&&l.result==='cancel')return '钟声止息。古神已经醒来。'
 if(l.type==='threat'&&l.result==='ward')return ({shoal:'货站的雨水里只剩几串旧脚印。利马的潮穴塌了以后，巡夜人头一回安稳地坐到了天亮。',offering:'捧灯人等到天亮，开往孟买的那节车厢里始终空无一人。',whisper:'鄂木斯克的两座钟一起敲响了正午，接线员终于听见了熟悉的忙音。'})[l.card]
 if(c?.loss&&l.type==='task'&&l.kind==='success')return (l.repeat?nextResult[l.card]:c.ok)+(l.reply?'<br>'+l.reply:'')
 if(l.partial)return ({gate5:'又一截湿绳盘在了脚边。门缝窄了些，里头那个人还在喊撤退。',sea5:'门轴转了半圈。舵手说，船已经不再往里漂了。',cult5:'后排有几位听众住了口，茫然地望着还在说话的邻座。'})[l.card]||''
 if(l.stabilized)return c?.ok||''
 if(!c)return ''
 if(l.late)return c.late
 if(l.kind==='danger')return variant?.fail||c.fail
 return (variant?.ok||c.ok).replace('{delivered}',l.delivered)
}
function recovery(l){
 const find=l.find
 return (l.fear?'<small>意志检定　'+l.fear.join('　') +'</small>':'')+
  (find?'<h3>发现 · '+ex.gear[find.id][0]+'</h3><p class="prose">'+relicText[find.type][find.id]+'</p>':'')
}

const chapterSize=new ResizeObserver(entries=>entries.forEach(({target})=>{
 if(target.closest('.folio'))measureBook(target)
 else target.onscroll?.()
}))
function show(view){
 if(view!==screen||view==='roll')foley.stop()
 if(view!=='help')manualReturn=false
 const p=s.players[me],r=p.roll,o=objective(s,me)
 let title='',body='',footer='',fixed=false,left='',notes=''
 if(!view.startsWith('record'))clearFolder()
 screen=view==='roll'?'':view
 modal.classList.toggle('preGame',intro&&view!=='title')
 modal.style.setProperty('--backdrop','url("'+new URL('./arc'+currentBoss()+'.webp',document.baseURI).href+'")')
 const ending=s.arc===null?7:s.hereticWin?6:s.arc*2+(s.win?0:1)
 const image=view==='end'?'./ending'+ending+'.webp':s.arc===0&&!s.awake?'./scene8.webp':'./arc'+s.arc+'.webp'
 const wonEnding=p.traitor?s.hereticWin:s.win
 const chapter=['reveal','end'].includes(view)
 const tabbed=view==='journal'
 if(tabbed&&modal.dataset.view!=='journal'&&!modal.dataset.view?.startsWith('record')){
   journalTab=0
   journalOffsets.fill(0)
 }
 modal.classList.toggle('chapter',chapter)
 if(tabbed&&s.arc!=null)journalTab=s.arc
 const art=image
 const outcome=view.startsWith('outcome')
 const samePage=view===modal.dataset.view
 if(modal.dataset.view==='history'&&view.startsWith('record'))telegramReturn={...telegramPosition(),focus:view}
 else if(view!=='history'&&!view.startsWith('record'))telegramReturn=null
 if(!samePage){modal.scrollTop=0;hideHint();modal.dataset.view=view}
 modal.dataset.page=view==='betray'||outcome||view.startsWith('bulletin')||view==='relayInfo'||view==='ritual'||view==='recap'||view==='fieldwork'?'preview':view.startsWith('record')?'record':view
 const relaySheet=view==='relayInfo'||view==='preview'&&pending==='relay'
 const reference=['help','fullscreenHelp','legal'].includes(view)
 const extraSheet=reference?'manual':view.startsWith('player')?'player':['discard','overwrite'].includes(view)?'confirm':''
 modal.dataset.sheet=view.startsWith('bulletin')?'urgent':outcome?'result':view.startsWith('record')?'record':view==='betray'?'invite':view==='fieldwork'?'field':relaySheet?'relay':view==='ritual'?'ritual':view==='recap'?'recap':view==='preview'?'action':['district','care','bag','roles','online'].includes(view)?view:extraSheet
 if(view==='title'){
   fixed=true;title='诡秘航图'
   const saved=readSave()
   const cont=saved?btn('continue','Play','继续调查','prime')+'<button class="saveNote" data-ui="recap">'+roles[saved.role].name+' · 第 '+saved.state.round+' 轮 · 末日 '+saved.state.doom+(saved.state.awake?' · 觉醒期':'')+'<b>回顾 ›</b></button>':''
   body='<div class="start">'+(netAvailable?btn('online','Users','联机大厅','prime'):'')+cont+btn('roles','Compass',saved?'新的调查':'单人练习')+'<section class="tools">'+btn('fullscreen','fullscreen',fullscreenOn?'退出全屏':'全屏游玩','only')+btn('help','BookOpen','调查手册')+btn('sound',muted?'VolumeX':'Volume2',muted?'打开声音':'关闭声音')+'</section></div>'
   body+='<div class="titleLegal"><span class="ageBadge">16+</span><button data-ui="legal">健康游戏忠告 · 适龄提示 · 隐私说明</button></div>'
 }else if(view==='recap'){
   const saved=readSave()
   if(!saved)return show('title')
   title='调查回顾'
   body=recap(saved.state).map(line=>'<p>'+esc(line)+'</p>').join('')
   footer=btn('dismiss','ArrowLeft','返回标题')+btn('continue','Play','继续调查','prime')
 }else if(view==='fullscreenHelp'){
   title='全屏游玩'
   body='<h3>iPhone / iPad（Safari）</h3><p>浏览器不支持网页按钮全屏。请点底部「分享」图标，选择「添加到主屏幕」，再从主屏幕的《诡秘航图》图标打开，即可无地址栏全屏游玩。</p><h3>微信 / QQ 内置浏览器</h3><p>点右上角「···」，选择「在浏览器中打开」，再按上面的方式添加到主屏幕，体验最稳定。</p><h3>Android Chrome / Edge</h3><p>在标题页点「全屏游玩」或在游戏菜单开启「全屏显示」即可自动隐藏地址栏；若仍无效，可用浏览器菜单里的「添加到主屏幕」。</p><p>添加到主屏幕后仍可正常单人游玩，进度保存在本机浏览器中。</p><div class="orders">'+btn('dismiss','Check','知道了','prime')+'</div>'
 }else if(view==='legal'){
   title='健康游戏忠告与适龄提示'
   body='<h3>健康游戏忠告</h3><p>抵制不良游戏，拒绝盗版游戏。<br>注意自我保护，谨防受骗上当。<br>适度游戏益脑，沉迷游戏伤身。<br>合理安排时间，享受健康生活。</p><h3>适龄提示：16 岁以上</h3><p>本作是克苏鲁风格的合作策略调查游戏，含悬疑、神秘学与轻度惊悚文本，不含赌博、血腥或付费抽卡内容，建议 16 岁及以上玩家体验，未成年人请在监护人指导下游玩。</p><h3>隐私说明</h3><p>本游戏不收集、不上传任何个人信息，不含第三方统计、广告或追踪 SDK。音量、乐曲偏好与单人进度仅保存在本机浏览器（localStorage），可在标题页开始新调查或清除浏览器数据时删除。联机版若启用，会通过联机服务传输昵称与房间信息，仅用于对局。</p><div class="orders">'+btn('dismiss','Check','返回标题','prime')+'</div>'
 }else if(view==='district'){
   const info=district(s,me,selected),trip=opts.find(a=>a.cmd.type==='move')
   const stops=path(p.city,selected)
   if(stops.length&&!p.busy&&!p.ready&&p.cool<=0){
     const plan=trip?.trip
     info.status=stops.map((id,i)=>corridor(stops[i-1]||p.city,id)[0]+'（至'+cities[id].name+'）').join(' ／ ')
     if(plan?.captainSaving||plan?.pass==='ticket'){
       const savings=[plan.captainSaving?'航线精通省 '+plan.captainSaving+' 小时':'',plan.pass==='ticket'?'联程票 −1':''].filter(Boolean)
       info.status+='　'+savings.join('，')+'，本程 '+plan.base+' 小时缩至 '+plan.duration+' 小时（抵扣余暇前）'
     }
   }
   const lead=mapInvestigation(s,me,selected)
   title=cities[selected].name
   if(lead)info.lead=[info.lead,p.busy||p.ready||p.cool>0?'当地事件预览':'','调查 · 《'+cards[lead.id].title+'》 · '+lead.skill+'检定'].filter(Boolean).join('　')
   const enemy=enemyInfo(s,selected)
   const warning=selected===s.threat?.city
   const eta=warning?warningTravel(s,me):''
   body=(warning?threatNote(s):'')+(enemy?'<div class="report">'+enemy+(eta?'<br>'+eta:'')+'</div>':'')+'<p>'+[info.status,info.lead].filter(Boolean).join('<br>')+'</p>'+info.rows
   footer='<div class="orders">'+
    (s.sites[selected].wave?btn('siege','ShieldPlus','查看城防'):'')+
    (s.players.some(q=>q.city===selected&&needsCare(p,q))?btn('care','HandHeart','现场救助'):'')+
    (trip?tripCommands():btn('dismiss','Check','返回海图'))+'</div>'
 }else if(view==='care'){
   title=cities[selected].name+' · 现场救助'
   const hurt=s.players.filter(q=>q.city===selected&&needsCare(p,q))
   const trip=opts.find(a=>a.cmd.type==='move')
   body=hurt.length?'':'<p>当地暂无需要救助的队友。</p>'
   for(const q of hurt){
     const who=s.players.indexOf(q), role=roles[q.role]
     const help=opts.find(a=>a.cmd.type==='rescue'&&a.cmd.who===who)
     const severe=!!q.down?.severe
     const hpHeal=severe?1+(ex.level(p,'A2')?1:0):ex.level(p,'A2')?3:2
     const sanHeal=severe?1:2
     const recovery=help?'':' · 耗时 '+preview(s,p,ex.level(p,'A2')===2?6:8)+' · 体力 +'+hpHeal+' 理智 +'+sanHeal
     body+='<div class="report">P'+(who+1)+' · '+role.name+(q.ready?(severe?' · 重伤待救':q.down?' · 暂时失能':' · 失能'):'')+'　体力 '+q.hp+'/'+role.hp+'　理智 '+q.san+'/'+role.san+recovery+(help?command(help,'prime','立即救助'):'')+'</div>'
   }
   if(hurt.length)body+=trip?'<p>'+trip.desc+'</p>'+tripCommands():p.ready?'<p>失能期间无法救助。</p>':p.busy||p.cool>0?'<p>当前行动结束后可继续。</p>':''
 }else if(view.startsWith('bulletin')){
   const l=s.logs.find(x=>x.id===Number(view.slice(8)))
   if(!l){dismiss();render();return}
   title=l.fallen!=null?'调查员失能':'紧急电报'
   body=illustration(l.fallen!=null?'sick':logArt(l))+'<div class="report">'+esc(l.text)+'</div>'
   if(l.type==='warning'||l.type==='threat'){
     const c=cards[l.card]
     title=c.title
     const warning=l.type==='warning'
     const story='<section class="omenStory">'+illustration(l.card)+'<p class="prose">'+(warning?c.body:aftermath(l,c))+'</p></section>'
     body=warning?threatNote(s,false)+story:story+'<div class="report">'+esc(l.text)+'</div>'
     if(warning)footer=btn('goto'+l.city,'MapPin','查看'+cities[l.city].name,'prime')
   }
   if(l.fallen!=null){
     const q=s.players[l.fallen]
     body+=q.ready?(q.down?.severe?'<p>重伤失能 · 需同城队友救助。</p>':'<p>暂时失能 · 约 '+(q.down?.until!=null?Math.ceil(Math.max(0,q.down.until-s.tick)):0)+' 小时后自愈（可由队友提前救助）。</p>'):'<p>已恢复行动。</p>'
     if(q.ready&&needsCare(p,q)&&!p.ready)body+=btn('assistAt'+q.city,'HandHeart','查看救援','prime')
   }
   if(s.sites[l.city]?.wave)body+=btn('wave'+l.city,'MapPin','查看城防','prime')
   if(l.at!=null)body='<small class="dispatchDate">'+stamp(l.at)+'　'+(cities[l.city]?.name||'')+'</small>'+body
   footer+=btn('dismiss','Check','收到')
 }else if(view==='ritual'){
   const choices=opts.filter(a=>Object.hasOwn(duties,a.cmd.type))
   if(!choices.length){dismiss();return}
   title=s.arc===2?choices[0].label:'礼堂筹备'
   body='<small class="dispatchDate">'+stamp(s.tick)+'　'+cities[p.city].name+' · 第 '+((s.cycle||0)+1)+' 轮</small><p class="prose">'+(s.arc===2?{
     london:'门里传出模仿队长的声音，铜牌上每一次敲击的间隔都分毫不差。',
     boston:'冲洗出来的底片上，每一圈测绳都叠着两道影子，重影交错处浮着暗淡刻度。',
     tokyo:'门缝里的撤退口令一次比一次清晰，街边铁柱上还留着紧绷的测绳。'
   }[p.city]:({
     mumbai:'台下的应答声正顺着地板里的黄铜管往回传，过道与包厢里坐满了陌生的听众。',
     shanghai:'货栈账房压着这批巡演箱的底单，封条上的座号与孟买礼堂暗暗相合。'
   }[p.city]||cities[p.city].name+'现场已可接入孟买礼堂的筹备。'))+'</p>'+
     '<div class="report">免掷骰 · 每人每轮 1 次 · '+(Object.keys(s.prepared||{}).length?'已备 ':'')+ritualStatus(s)+' · '+cities[s.targets[0]].name+' '+(s.lockUntil>s.tick?Math.ceil(s.lockUntil-s.tick)+' 小时后可再检定':'可发起检定')+'</div>'+
     choices.map(a=>'<div class="duty">'+command(a)+'<span>'+a.desc+'</span></div>').join('')
 }else if(view==='fieldwork'){
   const lead=caseLead(s,me),action=opts.find(a=>a.cmd.type==='fieldwork')
   if(!action){dismiss();return}
   title=cards[lead.id].title
   body='<small class="dispatchDate">'+stamp(s.tick)+'　'+cities[p.city].name+'</small>'+illustration(lead.id)+'<p class="prose">'+lead.story+'</p>'
   footer='<div class="testOdds"><b>'+lead.stat+' '+lead.value+' · '+preview(s,p,lead.duration)+'</b>　'+lead.skills+' · 基础 8–12 小时 · 免掷骰<br>'+esc(lead.effect)+'</div>'+btn('dismiss','Check','暂缓')+command(action,'prime')
 }else if(relaySheet){
   const event=supportEvent(s,me)
   if(!event){dismiss();render();return}
   const {city,card,effect}=event,c=cards[card]
   const local=p.city===city&&!p.busy
   const action=opts.find(a=>a.cmd.type===(local?'relay':'move'))
   const enemy=s.sites[city].enemy
   title=c.title
   body='<small class="dispatchDate">'+stamp(s.tick)+'　'+cities[city].name+'</small>'+illustration(card)+'<p class="prose">'+c.body+'</p>'
   const supportInfo='<div class="testOdds">免掷骰 · '+(local?preview(s,p,event.duration):event.duration+' 小时（基础）')+
     (enemy?' · 守敌韧性 '+enemy:'')+(s.awake?' · 下次冲击 '+Math.ceil(s.pulseLeft)+' 小时':'')+'<br>结果　'+esc(effect)+'</div>'
   if(local&&!action&&!enemy)body+='<p>当前行动结束后可支援。</p>'
   if(!local&&action?.disabled)body+='<p>'+esc(action.disabled)+'</p>'
   footer=supportInfo+(action?(local?command(action,'prime'):tripCommands()):btn('dismiss','Check','返回海图','prime'))
 }else if(view==='preview'){
   const a=opts.find(x=>x.cmd.type===pending&&x.cmd.item===pendingItem),id=encounter(s,p.city,pending,pendingItem),c=cards[id]
   if(awaiting)return
   if(!a||!c||r){dismiss();render();return}
   if(!muted)foley.enter(id,levels.ambience)
   const w=pending==='fight'&&s.sites[p.city].wave
   title=w?ex.raids[s.arc]:(a.seaJob&&p.city==='hawaii'?'拉莱耶外海 · ':'')+c.title
   const repeat=a.seaJob&&s.logs.some(l=>l.card===id&&l.kind==='success')
   const retry=pending==='task'&&!a.seaJob?taskRetryState(id,s,me,stamp,roles,cities):null
   const foeVar=pending==='fight'&&!w?pickEnemyVariant(id,p.city,s,cities):null
   const prose=w?dispatchText[s.arc][1]:encounterProse(foeVar,c.body,continuations[id],repeat)
   body='<small class="dispatchDate">'+stamp(s.tick)+'　'+cities[p.city].name+'</small>'+(w?illustration('raid'+ex.raidArt(s,true)):illustration(id))+(retry?retryStory(retry,c):'<p class="prose">'+prose+'</p>')
   const info=a.pool?checkFooter(a,p):'<div class="testOdds">'+preview(s,p,durations[pending])+' · '+esc(a.disabled||a.desc)+'</div>'
   footer=info+command(a,'prime',pending==='fight'&&!w?(a.will?'掷意志骰':'掷力量骰'):a.result?c.action:a.label)
 }else if(outcome||view.startsWith('record')){
   const l=s.logs.find(x=>x.id===Number(view.slice(outcome?7:6)))
   if(!l)return show('history')
   const siegeBattle=l.wave&&l.type!=='relay'
   const c=siegeBattle?null:cards[l.card]
   const before=l.storyBefore??l.id
   const foeVar=l.type==='fight'&&!siegeBattle&&!l.cancelled?pickEnemyVariant(l.card,l.city,s,cities,before):null
   const taskRetry=!outcome&&l.type==='task'?taskRetryState(l.card,s,me,stamp,roles,cities,before):null
   const text=siegeBattle?dispatchText[s.arc][1]:aftermath(l,c,foeVar)
   title=siegeBattle?ex.raids[s.arc]:c?.title||'调查电报'
   body='<small class="dispatchDate">'+stamp(l.at)+'　'+(cities[l.city]?.name||'')+'</small>'+illustration(logArt(l))
   if(!outcome&&c)body+=taskRetry?retryStory(taskRetry,c):'<p class="prose">'+encounterProse(foeVar,c.body,continuations[l.card],l.repeat)+'</p>'
   if(text&&text!=='-'&&!text.includes('{'))body+='<p class="prose">'+text+'</p>'

   const receipt=l.type==='fieldwork'&&s.players[l.actor]?roles[s.players[l.actor].role].name+' · '+c.title:l.text
   if(l.type==='investigate'&&l.receipt){
     if(!outcome)body+='<div class="report">'+receiptView(l)+(l.dice?.length?'<span class="receiptDice">骰面　'+l.dice.join('　')+'</span>':'')+'</div>'
     body+=changes(l)
   }else body+='<div class="report">'+esc(receipt)+(l.followup?'<br><strong>'+esc(l.followup)+'</strong>':'')+(l.dice?.length?'<br>'+(l.type==='fight'?'力量　':'骰面　')+l.dice.join('　'):'')+changes(l)+'</div>'
   body+=recovery(l)
   if(outcome&&!s.end&&!p.ready&&!revealDue&&(p.kit?.find))body+=btn('armory','Backpack','收取遗物','prime')
   if(outcome&&siegeBattle&&s.sites[p.city].wave?.id===l.wave&&!p.ready&&!s.end){
     const next=opts.find(a=>a.cmd.type==='fight')
     body+='<p>剩余 '+Math.ceil(s.sites[p.city].wave.left)+' 小时　每次迎击 8 小时</p>'+(next?command(next,'prime','继续迎击'):'整备中 · '+Math.ceil(p.cool)+' 时')
   }
   if(folder){
     const {groups,index}=folder
     const earlier=groups[index].slice(0,-1)
     if(earlier.length)body+='<h3>此前经过</h3>'+earlier.map(x=>'<p>'+stamp(x.at)+'　'+esc(x.text)+(x.dice?'<br>骰面　'+x.dice.join('　')+changes(x):'')+'</p>').join('')
     footer=(index+1<groups.length?btn('filePrev','ArrowLeft','上一篇'):'')+btn('dismiss','BookOpen','返回列表','prime')+(index?btn('fileNext','ArrowRight','下一篇'):'')
   }else footer=outcome?btn('dismiss','Check',s.end?'查看结局':revealDue?(s.awake?'查看觉醒':seaFinal(s)?'查看点名':'查看揭幕'):'继续调查','prime'):btn('history','History','全部记录','prime')
   if(outcome&&l.type==='investigate'&&l.receipt)footer='<div class="testOdds"><b>'+receiptView(l)+'</b></div>'+footer
 }else if(view==='roll'){
 fixed=true
 const {n,target,effects,next,risk}=rollSummary(s,p)
 const fear=r.phase==='fear', failed=r.dice.length-n
 const name=r.foe?.name||(r.wave?ex.raids[s.arc]:cards[r.card]?.title||r.title)
 title=name+' <small id="deadline"></small>'
 const rule=fear?'每颗成功抵消 1 点恐惧。':r.foe?'每颗成功抵消 1 点伤害，并削去 1 点韧性。':r.desc
 const prior=r.fear?'意志检定 · '+r.fear.filter(d=>d>=5).length+' 颗成功'+(r.panic?' · 理智 −'+r.panic:'')+(r.tonic?' · '+r.tonic:'')+'<br>':''
 const lines=effects.map(text=>{
   const icon=text.startsWith('体力 −')?'hp':text.startsWith('理智 −')?'san':''
   return '<span>'+(icon?'<img src="./'+icon+'.webp" alt="">':'')+esc(text)+'</span>'
 }).join('')
 body='<div class="rollHead'+(r.phase==='strength'?' strike':'')+'">'+illustration(r.foe?.id||r.card||r.type)+'<b>'+r.stat+'检定</b><span>'+target+'</span><strong aria-live="polite">已得 '+n+' 颗成功</strong></div>'+
   '<div class="dice">'+r.dice.map(die).join('')+'</div>'+
   '<div class="rollResult'+(risk?' critical':'')+'" aria-live="polite">'+lines+'</div>'+
   '<details class="rollDetails"><summary>检定详情　·　线索 '+p.clues+'</summary>'+prior+
   r.stat+' '+r.dice.length+' 骰 · 5 或 6 计为成功。'+esc(rule)+'<br>每次检定可花 1 条线索重掷全部失败骰一次。'+changes(r)+'</details>'
 footer=opts.filter(a=>!a.disabled&&a.cmd.type!=='aid').map(a=>command(a,a.cmd.type==='confirm'?'prime':'',
   a.cmd.type==='confirm'?next:a.cmd.type==='reroll'?'重掷 '+failed+' 颗 · 1 线索':a.label)).join('')
 }else if(view==='help'){
 title='调查手册'
 const introText='各港寄往伦敦的「海事勘误副页」里，接连夹进对不上的水深、重号的讲演票与落款超前的电报。赶在末日降临前查清异象来源，完成卷宗里的专案任务。练习可选 1–5 名人机队友；联机需至少两位真人，房主可安排人机队友同行。'
 body='<p>'+introText+'</p>'+
  '<h3>01 · 探索与行动</h3>'+
  '<p><b>航行与联程</b>　点击地图城市后选择前往，通常每段 4 小时，利马与旧金山之间的外海直航为 6 小时。途中遇上危机仍会继续赶路。普通职业一次走 1 段，船长可走 2 段。两段起可用联程票，最多多走 2 段，整程省 2 小时。船长一次走 2 段及以上时，航线精通再省 2 小时，无票也生效。两项优惠各算一次，最后抵扣余暇。'+(experimental?'高级罗盘免票时不叠加联程优惠。':'')+'</p>'+
  '<p><b>物资与余暇</b>　绿色标记处有物资，先到先得。空闲时积累余暇，自动缩短自己的行动，可在菜单关闭抵扣。处理检定也计入耗时。</p>'+
  '<p><b>危机与末日</b>　每 80 小时发生一次危机，每座未封闭的异界之门扣 1 格末日。红色标出将失去的刻度，灰色表示已失去的刻度。新开的门下次才计入。未确认的骰子届时自动结算。</p>'+
  '<h3>02 · 检定、迎战与救助</h3>'+
  '<p><b>掷骰与协查</b>　骰面 5、6 算成功。同城有空闲的友方调查员时，1–2 人帮你多掷 1 颗骰子，3 人以上多掷 2 颗，协查不占用队友时间。初始有 2 条线索。在倒计时结束前可花 1 条线索重掷全部失败骰，每次检定限一次，意志和力量分开计算。危机或事件到期提前结算。护符可将失败骰改为 6。</p>'+
  '<p><b>调查与取证</b>　放大镜标出尚可调查的事件。每座城市在两次危机之间只供全队调查一次，开始调查即占用。调查基础耗时 10 小时，抵达下一座城市后可继续调查。按卡面属性掷骰，成功获得线索（记者额外多得 1 条）；失败按卡面结算，可能耽搁 2 小时、损失 1 体力或 1 理智，也可能没有额外损失。</p>'+
  '<p><b>迎战与恐惧</b>　敌人阻挡当地行动，须先迎战。将鼠标移到敌人气泡上或轻点气泡可查看属性。普通迎战基础耗时 8 小时，先以意志抵抗恐惧，再以力量迎击；恐惧为零时直接迎击，意志不受协查加成。每颗意志成功抵消 1 点恐惧，余下的扣理智；每颗力量成功抵消 1 点伤害并削去 1 点韧性，余下伤害扣体力。两次检定共用 12 小时的确认时限，其中恐惧检定最多占前 5 小时。噩梦下，教团信使的恐惧为 1，深潜者为 2；四人及以上的噩梦队伍遭遇的普通敌人基础韧性比标准高 1。</p>'+
  '<p><b>药品与失能</b>　点击背包可使用镇静剂或急救箱，赶路和休整时也能用；理智或体力归零时会先自动使用一份对应药品。体力或理智耗尽会倒下并减少 1 格末日：揭幕前多数情况暂时无法行动，约 24 小时（战斗 40 小时）后可自行恢复到 1 点，也可由队友提前救助；揭幕后为重伤，只能等待队友救助，且会遗失一件道具'+(experimental?'或装备':'')+'，救助只恢复 1 点体力和理智。倒下不会在危机后自动恢复，脱险后需要休整。点击地图上的急救箱前往救助。</p>'+
  '<h3>03 · 揭幕与末日</h3>'+
  '<p><b>揭幕承接</b>　调查记录收在卷宗里。若已核实本案的调查证物，第一项任务便算完成。揭幕后，按卷宗所列地点追查，五角星标出核心目标。</p>'+
  '<p><b>终局与觉醒</b>　海案终局三地可同时检定，每次通过推进 1 点；其他两案按成功骰累计，可在觉醒前获胜。末日归零直接进入终局，未完成的前置任务每项追加 2 点目标，最多 6 点，终局地点的守敌韧性不足 3 时补至 3，再结算考察'+(experimental?'与守城印':'')+'减免。标准与噩梦最多 64 小时，轻松最多 112 小时，前置未清时轻松最多 100 小时。</p>'+
  '<p><b>终局协作与支援</b>　火漆信封标出终局协作（免掷骰，每人每轮一次）：门案在伦敦核对敲击可令东京下次闭门加 1 骰、波士顿传送底片可令收绳人获 1 条线索、东京固定测绳可令本次零成功免扣理智；教团案在孟买与上海均可任选排查铜管（孟买下次加 1 骰）、核对票根（孟买动手获 1 线索）或把守过道（本次零成功免扣理智）。盾牌标出终局支援（免掷骰）：觉醒前耗时 10 小时提前布防抵挡首波，觉醒后第 24 小时起每隔 32 小时可能受到冲击（提前 16 小时预警），耗时 8 小时可抵御本波袭击；三案支援均只抵挡冲击，不增加终局进度。终局时伦敦与上海可能同时出现盾牌支援与火漆信封协作，两者独立并行、互不冲突。</p>'+
  '<h3>04 · 发现与风险</h3><p>危机前留意红色预警。清除标记处的敌人，可阻止集会开门、深潜者登岸、教团献祭或异界低语。轻松、标准、噩梦各提前 32、24、16 小时预告。海案敌情可提前出现，分批出发时以警铃倒计时为准。揭幕后至终局前，红旗地图标出可选考察。两项属性取较高值，4 点及以上、3 点、2 点及以下分别耗时 8、10、12 小时，免掷骰，可抵扣余暇。考察能拦截一次对应敌情。利马考察使檀香山守敌在初入终局或觉醒时少 1 点韧性，仅生效一次。里约和鄂木斯克考察为终局首轮备妥加骰与理智保护，觉醒时主场守敌韧性减 1。古神醒来后，敌情预警由古神冲击取代。</p><p>觉醒前，危机中出现的新敌人按队伍人数增加韧性，3–4 人加 1，5–6 人加 2。当地已有敌人时只加 1，双人上限 3，三人以上上限 4。每颗成功骰削去敌人 1 点韧性。即使没能一举消灭敌人，队友也能接着迎战。钟盘显示距下次危机还剩多少小时。</p><h3>05 · 阵营分歧</h3><p>至少三名真人且房主允许分歧时，接受资助者可在教团案揭幕后加入教团。仅一人能转投。伦敦和上海各有一箱祭品，发车后 24 小时内，调查员可在发车地或孟买扣货。每箱限全队尝试一次。两箱送达后，先完成召唤或破坏仪式的一方获胜。</p>'+(experimental?'<h3>06 · 远征</h3><p>点装备栏打开整备。揭幕后可用功勋在商店购买或强化装备，不消耗行动时间。调查、封门和非终局任务成功时有机会发现旧印或航海罗盘，每人每局至多发现一件。远征模式下，揭幕后留意城防预警。认领防区后，赶到当地布防。危机时敌群到达，32 小时内清场可免开一座门，并保护该城至下次危机结束。</p>':'')+'<p>空格返回所在地 · Esc 菜单 · 单人阅读时暂停，联机不中断计时。</p>'
 }else if((view==='armory'||view==='shop')&&p.kit){
 title=view==='shop'?'功勋商店':'整备 · '+ex.modes[s.mode]
 body=armory(s,p,replacing,view==='shop')
 }else if(view==='siege'){
 title=cities[selected].name+' · 城防'
 body=siege(s,me,selected,opts,command)
 }else if(view==='bag'){
 title='背包 · '+p.items.length
 body=(p.kit?btn('armory','Backpack','远征整备','prime')+worn(p):'')+'<p>体力 '+p.hp+'/'+roles[p.role].hp+'　·　理智 '+p.san+'/'+roles[p.role].san+'</p>'+([...new Set(p.items)].map(k=>{
 const use=opts.find(a=>a.cmd.item===k)
 const reason=k==='ticket'?'两段起可选用':k==='charm'?'掷骰后使用':p.ready?'失能中':p.roll?'检定中':s.end?'调查结束':'暂不可用'
 const hint=use?use.disabled||use.desc:reason
 return '<div class="entry">'+itemArt(k)+'<div><b>'+items[k].name+' × '+p.items.filter(x=>x===k).length+'</b><p>'+items[k].desc+'</p><strong>'+hint+'</strong></div>'+(use&&!use.disabled?command(use,'prime'):'')+'</div>'
 }).join('')||'尚未携带物品')
 }else if(view==='history'){
 title='电报簿'
 const entries=currentAlerts(s).map(l=>dispatchRow({...l,urgent:true})).join('')+telegramBook(s.logs)
 body='<section class="telegrams" tabindex="0">'+(entries||'<p>暂无电报</p>')+'</section>'
 }else if(view==='journal'||view==='reveal'||view==='end'){
 fixed=view==='end'
 if(fixed)title=(p.traitor?'教团':'调查')+(wonEnding?'胜利':'失败')
 if(tabbed){
   if(s.arc==null){
     body='<p class="caseNote">'+esc(dossiers[journalTab].intro)+'</p>'
   }else{
     const summary=caseSummary(s,me)
     const deadline=summary.deadline==null?'':'<span class="caseDeadline">最终期限 · 剩余 <b id="finalHours"></b></span>'
     const rows=items=>items.map(text=>'<p>'+esc(text)+'</p>').join('')
     body='<h3 class="caseProgress"><span>'+esc(summary.title||o.title)+'</span>'+deadline+'</h3>'+
       rows(summary.facts)
     if(s.threat)body+=threatNote(s)+btn('goto'+s.threat.city,'MapPin','查看敌情')
     if(canSwitch(s,p))body+='<div class="report">巡演社派人送回了当初签下的收条。下次危机前，可选择加入教团。逾期仍属调查队。</div>'+(opts.some(a=>a.cmd.type==='betray')?btn('betray','Skull','查看邀约'):'')
     const stops=s.shipment?[s.shipment.from,'mumbai']:[]
     const places=new Set([...stops,...destinations(s,me)])
     if(summary.station)places.add(summary.station)
     body+='<div class="casePlaces">'+[...places].map(id=>btn('goto'+id,'Flag',cities[id].name)).join('')+'</div>'
     if(summary.note)body+='<p class="caseNote">'+esc(summary.note)+'</p>'
     if(summary.details.length)notes='<h3>案情补记</h3>'+rows(summary.details)
   }
   left=body
   body=evidenceView(s,cards,false,journalTab)
 }else if(view==='reveal'){
   const opening=seaFinal(s)?seaOpening(s):story(s.arc,s.awake?'觉醒':'揭幕')
   body=chapterOpening(s,cards,opening)
 }
 if(fixed){
   const rival=s.players.find(q=>q.traitor)
   const result=s.hereticWin?'教团胜利':s.win?(s.awake?s.arc===0?'脱离拉莱耶':'驱逐化身':'阻止降临'):'全员败北'
   const recap=rival?'　·　'+roles[rival.role].name+'转投教团　·　送达 '+s.deliveries+'/2　·　拦截 '+s.seized+' 次':''
   body='<div class="report">'+result+'　·　'+stamp(Math.floor(s.round*80-s.time))+recap+'<br>'+esc(s.end)+'</div>'+(s.win&&s.arc===0&&s.live?seaEnding(s):'')+story(s.arc,s.hereticWin?'教团胜利':s.win?'胜利':'失败')
   if(s.arc===null)body+='<h3>失联</h3><p class="prose">各站收到的最后一封电报，只列了下一站的地址。接站的人等到末班车开走，也没见到调查队。</p>'
 }
 if(view==='reveal'&&canSwitch(s,p))body+='<div class="report">巡演社的邀约将在下次危机时失效。</div>'+(opts.some(a=>a.cmd.type==='betray')?btn('betray','Skull','查看邀约'):'')
 if(view==='reveal')footer='<button data-ui="journal">翻阅卷宗</button>'+btn('dismiss','Check','返回海图','prime')
 if(fixed)body+='<p>'+difficulties[s.difficulty??1].name+' · '+s.evidence.filter(e=>e.type==="investigate").length+' 条发现 · '+(p.traitor?'教团':'调查员')+'阵营</p>'
 if(fixed)footer=(online?(room.owner?btn('restart','RotateCcw','重开','prime'):'等待房主重新开始')+btn('leave','DoorOpen','离开房间'):btn('roles','RotateCcw','重新组队','prime'))
 const files=tabbed||fixed?otherRecords(s,view,journalTab):[]
 if(files.length){
   body+='<h3>'+(fixed?'关键记录':'事件')+' · '+files.length+'</h3><div class="files">'+files.map(group=>{
     const l=group.at(-1)
     const result=l.receipt||(l.kind==='danger'?'失败':l.kind==='success'?'成功':'详情')
     return '<button data-ui="file'+l.id+'"><small>'+stamp(l.at)+'　'+(cities[l.city]?.name||'')+'</small><b>'+esc(cards[l.card]?.title||l.text)+(group.length>1?' · '+group.length+' 次':'')+'</b><span>'+(l.receipt?receiptView(l):esc(result))+' ›</span></button>'
   }).join('')+'</div>'
 }
 if(tabbed&&s.arc!=null){
   body+=notes+evidenceView(s,cards,false,'archive')
   body+=seaFinal(s)?seaOpening(s):story(s.arc,s.awake?'觉醒':'揭幕')
 }
 }else if(view==='roles'){
 title='组建调查小队';body=roleGrid()+difficultyPicker()
 footer=segments('practiceSize','人机队友',[[2,'1 名'],[3,'2 名'],[4,'3 名'],[5,'4 名'],[6,'5 名']])+btn('newgame','Play','开始新调查','prime')
 }else if(view.startsWith('player')){
 const i=Number(view.slice(6)),q=s.players[i]
 const name=q.bot?'人机':online?esc(room?.players[i]?.name||'调查员'):'调查员'
 title='P'+(i+1)+' · '+name+(i===me?'（我）':'')+(q.traitor?' · 教团':'')
 const location=q.busy?cities[q.busy.to].name+' · '+Math.ceil(q.busy.left)+' 时后到':cities[q.city].name
 const status=q.ready?(q.down?(q.down.severe?'重伤 · 等待救助':'休养 · '+Math.ceil(Math.max(0,q.down.until-s.tick))+' 时后自愈'):'失能'):q.roll?'检定中':q.cool>0&&!q.busy?(q.used.at(-1)==='rest'?'休整中':'整理现场'):''
 body=profile(q.role,q)+'<div class="fieldInfo"><span>'+location+'　'+status+'</span><b>线索 '+q.clues+'</b>'+btn('goto'+q.city,'LocateFixed','定位')+'</div>'
 body+='<div class="fieldItems">'+(q.items.map(k=>'<span data-tip="'+items[k].desc+'">'+itemArt(k)+items[k].name+'</span>').join('')||'未携带物品')+'</div>'
 }else if(view==='discard'||view==='overwrite'){
 const abandon=view==='discard'
 const old=abandon?s:readSave()?.state
 title=abandon?'放弃本次调查？':'覆盖上次调查？'
 const summary=old?roles[old.players[0].role].name+' · '+cities[old.players[0].city].name+' · 第 '+old.round+' 轮':''
 body='<p>'+summary+'</p><p>'+(abandon?'这份进度将被删除，无法恢复。':'开始新调查后，原来的进度将被替换。')+'</p>'
 footer=btn('cancelSave','ArrowLeft','取消','prime')+btn(abandon?'discardNow':'overwriteNow','X',abandon?'放弃并删除':'覆盖并开始')
 }else if(view==='menu'){
 body=gameMenu({tab:menuTab,online,muted,full:fullscreenOn,auto:s.idle.poolCap?p.autoSpend:null,
   track:settings.track,levels,sample,role:roles[p.role].name,city:cities[p.city].name,
   portrait:pic(p.role),when:online?'':stamp(elapsed),difficulty:difficulties[s.difficulty??1].name})
 }else if(view==='betray'){
 title='巡演社的邀约'
 body=illustration('sponsor')+'<p class="prose">信使把存根压在桌上。伦敦和上海各有一箱货，孟买礼堂只认签收人的笔迹。</p>'
 footer='<div class="testOdds">身份公开 · 不可撤销<br>目标　两地各送 1 箱至孟买并召唤 · 途中可被扣货</div>'+btn('dismiss','Users','暂不答复')+(opts.some(a=>a.cmd.type==='betray')?btn('traitor','Skull','加入教团','prime'):'<p>邀约已失效。</p>')
 }else if(view==='online'){
 const seated=room?.me>=0&&room.players.length>0
 title=seated?(online?'调查小队':'调查员集结 · P'+(room.me+1)):'联机大厅'
 if(seated){
 body=lobbyBody()
 fixed=!online
 }else{
 body='<section class="lobbyFields">'+difficultyPicker()+segments('fill','队伍人数',[[0,'仅真人'],[3,'补至 3 人'],[4,'补至 4 人'],[5,'补至 5 人'],[6,'补至 6 人']])+'<small>至少两位真人到场才能出发。'+(settings.fill?'空位由人机队友补齐。':'')+'</small><div class="row"><input autocomplete="off" id="nickname" placeholder="调查员昵称（最多 12 字）" maxlength="12"><button data-ui="option" data-key="rival" aria-pressed="'+!!settings.rival+'">允许分歧（3 名真人起）</button>'+btn('create','Users','创建房间','prime')+'</div><div class="row"><input autocomplete="off" id="code" placeholder="输入 16 位房间码">'+btn('reconnect','History','重连')+btn('join','Users','加入房间')+'</div></section>'
 }
 }
 if(!modal.open)modal.showModal()
 

 const fields=['nickname','code'].map(id=>$(id))
 const content=(!fixed?btn('dismiss','X','关闭','only cross'):'')+'<h2>'+title+'</h2>'+body+'<div id="error"></div>'
 let page=view==='menu'?body+'<div id="error" role="alert"></div>':content
 if(extraSheet||['preview','record','roll','district','roles','bag','online'].includes(modal.dataset.page)){
   const seal={district:'情报',urgent:'加急',record:'存档',result:'回执',invite:'密函',action:'现场',field:'可选考察',relay:'终局支援',ritual:'协作',recap:'存档'}[modal.dataset.sheet]
   const mark=seal?'<span class="sheetStamp">'+seal+'</span>':''
   page=(!fixed?btn('dismiss','X','关闭','only cross'):'')+'<h2>'+title+mark+'</h2><div class="pageBody">'+body+'<div id="error"></div></div>'+(footer?'<footer class="pageActions">'+footer+'</footer>':'')
 }
 if(chapter){
   const phase=fixed?'终章':s.awake?'末日归零':seaFinal(s)?'终局':'剧本揭幕'
   const headline=fixed?title:s.arc==null?'异常调查':seaFinal(s)&&!s.awake?'点名':arcs[s.arc].god+(s.awake?'觉醒':'')
   const tone=fixed?(wonEnding?'victory':'defeat'):s.awake?'danger':'normal'
   const label=s.arc==null?'异常调查':arcs[s.arc].name
   const station=tone==='danger'&&s.live&&s.targets.length?' · 主场 '+cities[s.targets[0]].name:''
   page=`<div class="panorama" data-tone="${tone}">
     ${btn('dismiss','X','关闭','only cross')}
     <div class="vista"><img src="${art}" alt=""></div>
     <header><div class="chapterLabel">${label}${station}</div><h2>${headline}<span class="sheetStamp">${phase}</span></h2></header>
     <section class="reading" tabindex="0">${body}<div id="error"></div></section>
     <footer>${footer}${btn('readMore','ChevronDown','继续阅读','only readMore')}</footer>
   </div>`
 }
 if(tabbed)page=folio(s,journalTab,left,body)
 const html=(view==='title'?gallery():'')+'<div class="inner">'+page+'</div>'
 const oldBook=tabbed&&modal.dataset.prev&&modal.dataset.prev!==html&&modal.querySelector('.folio')
 const focus=oldBook&&modal.contains(document.activeElement)?document.activeElement.dataset.ui:null
 const position=oldBook&&Number(oldBook.dataset.case)===journalTab?bookPosition(modal):journalOffsets[journalTab]
 const offset=modal.querySelector('.reading,.pageBody,.menuContent')?.scrollTop||0
 // Network ticks must not replace the range input under a pointer.
 if(view==='menu'&&samePage&&online&&modal.querySelector('input[type=range]:active')){
   $('menuClock').textContent=stamp(s.tick)
   return
 }
 const positionInBook=view==='history'&&(samePage&&modal.dataset.prev!==html?telegramPosition():telegramReturn)
 put('modal',html)
 if(positionInBook){restoreTelegrams(positionInBook);telegramReturn=null}
 if(samePage&&view==='menu')modal.querySelector('.menuContent').scrollTop=offset
 if(samePage&&modal.querySelector('.pageBody'))modal.querySelector('.pageBody').scrollTop=offset
 if(tabbed){
   const list=modal.querySelector('.reading')
   if(!list.onscroll){
     restoreBook(modal,position)
     list.onscroll=()=>updatePager(list)
     chapterSize.disconnect()
     chapterSize.observe(list)
     measureBook(list)
     if(focus&&focus!=='caseTab')modal.querySelector('[data-ui="'+focus+'"]')?.focus({preventScroll:true})
   }
 }
 const reading=chapter?modal.querySelector('.reading'):modal.dataset.sheet&&modal.querySelector('.pageBody')
 if(reading&&!reading.onscroll){
   const more=modal.querySelector('.readMore')
   const sync=()=>{
     const overflow=reading.scrollTop+reading.clientHeight<reading.scrollHeight-2
     reading.classList.toggle('moreBelow',overflow)
     if(more)more.style.display=overflow?'':'none'
   }
   reading.onscroll=sync
   reading.addEventListener('toggle',sync,true)
   reading.addEventListener('load',sync,true)
   if(samePage)reading.scrollTop=offset
   chapterSize.disconnect()
   chapterSize.observe(reading)
   sync()
 }else if(!reading&&!tabbed)chapterSize.disconnect()
 if(view==='roll'&&castFrom!==null){
   modal.querySelectorAll('.cube').forEach((el,i)=>{
     if(castFrom===-1||castFrom===i||Array.isArray(castFrom)&&castFrom.includes(i)){
       el.classList.add('cast')
       el.addEventListener('animationend',()=>el.classList.remove('cast'),{once:true})
     }
   })
   castFrom=null
 }
 if(view==='title')weather(modal)
 if(view==='menu'&&online)$('menuClock').textContent=stamp(s.tick)
 const clock=$('finalHours')
 if(clock&&clock.textContent!==remaining(s)+' 小时')clock.textContent=remaining(s)+' 小时'
 if($('deadline')&&r){
   const deadlines=[[r.left,'自动结算'],[s.time,'危机结算'],[remaining(s),'最终期限']]
   if(r.phase==='fear')deadlines.push([fearChoice(p,r)?r.fearLeft:Math.min(r.fearAnimation,r.fearLeft),'意志结算'])
   if(r.type==='intercept'&&s.shipment)deadlines.push([s.shipment.left,'货箱抵达'])
   const [left,reason]=deadlines.sort((a,b)=>a[0]-b[0])[0]
   $('deadline').dataset.tip=reason
   $('deadline').innerText=reason+' · '+Math.ceil(left)+' 时'
 }
 fields.forEach(el=>{if(el&&$(el.id)&&el!==$(el.id)){$(el.id).value=el.value}})
 syncRotate()
}
function error(msg){if(modal.open&&$('error'))$('error').textContent=msg;else toast(msg)}
function update(data){
 if(online&&room?.status!==data.status)error(({closed:'房间连接已关闭',reconnecting:'正在恢复联机…',connected:'已连接',error:'连接异常'})[data.status]||'连接中')
 room=data
 if(data.code&&data.me>=0)syncAddress(data.code)
 if(!data.game&&data.me>=0&&data.players[data.me]?.picked){
   const mine=data.players[data.me].role
   const occupied=data.players.filter((q,i)=>i!==data.me&&q.picked).map(q=>q.role)
   choice=mine
   if(data.players.slice(0,data.me).some(q=>q.picked&&q.role===mine)){
     const free=roles.findIndex((_,i)=>!occupied.includes(i))
     if(free>=0){net.select(free);return}
   }
 }
 if(data.game&&data.me>=0&&data.game.players[data.me]){
 const first=!online||s.end&&!data.game.end
 s=data.game;me=data.me;online=true;started=true
 if(first&&!!s.players[me].background!==document.hidden)net.send({type:"background",hidden:document.hidden})
 if(first){intro=false;reset()}else render()
 }else if(screen==='online')show(screen)
}
modal.addEventListener('input',e=>{
 const key=e.target.dataset.level
 if(!Object.hasOwn(levels,key))return
 const value=e.target.valueAsNumber
 levels[key]=value
 e.target.style.setProperty('--fill',value+'%')
 e.target.nextElementSibling.value=value
 localStorage.setItem('atlas-'+key,String(value))
 if(key==='ambience'){
   foley.volume(value)
   modal.querySelector('[data-ui=listen]').disabled=!value
 }
})
modal.addEventListener('change',e=>{
 if(e.target.id==='sceneSample')sample=e.target.value
 if(e.target.dataset.level==='effects')sound('page')
})
document.addEventListener('click',async e=>{
 if(e.target.id==='inviteLink'){e.target.select();return}
 const b=e.target.closest('button[data-ui],button[data-act]')
 if(!b||b.ariaDisabled==='true')return
 if(b.dataset.ui!=='listen'&&b.dataset.ui!=='sound')sound(b.closest('.log')||b.dataset.act!=null?'page':'click')
 if(b.dataset.act!=null){
 const a=opts[+b.dataset.act]
 if(!a||a.disabled)return
 if(a.cmd.type==='move'&&online){
   if(tripPending)return
   const request=tripPending=a.cmd.to
   setTimeout(()=>{if(tripPending===request){tripPending='';render()}},1600)
 }
 if(a.cmd.type==='betray')return show('betray')
 if(a.cmd.type==='fieldwork'&&screen!=='fieldwork')return show('fieldwork')
 if(screen==='ritual'||screen==='fieldwork')dismiss()
 if(screen!=='preview'&&screen!=='relayInfo'&&encounter(s,s.players[me].city,a.cmd.type,a.cmd.item)){pending=a.cmd.type;pendingItem=a.cmd.item;return show('preview')}
 if(screen==='relayInfo'){
   if(a.cmd.type==='relay'){screen='preview';pending='relay'}
   else dismiss()
 }
 if(screen==='district'||screen==='bag'||screen==='care')dismiss()
 if(screen==='preview'&&online){
   if(awaiting)return
   b.disabled=true
   awaiting=setTimeout(()=>{awaiting=null;render();error('尚未收到行动结果，请检查连接')},5000)
 }
 submit(a.cmd);return
 }
 const id=b.dataset.ui
 if(id==='menu'||id==='guide'||id==='menuTab'){
   foley.stop()
   menuTab=id==='menu'?0:id==='guide'?2:Number(b.dataset.index)
   show('menu')
   modal.querySelector('.menuContent').scrollTop=0
   return
 }
 if(id==='readManual'){manualReturn=true;return show('help')}
 if(id==='listen'){if(!muted)foley.preview(sample,levels.ambience);return}
 if(id==='dismiss'&&manualReturn)return show('menu')
 if(id!=='fit')replacing=''
 if(id==='fit'){
   const o=ex.catalog(s,s.players[me]).find(x=>x.cmd.item===b.dataset.item)
   if(!o||o.reason)return
   if(o.old&&o.old!==o.id&&replacing!==o.cmd.item){replacing=o.cmd.item;show(screen);return}
   replacing='';submit(o.cmd);return
 }
 if(id.startsWith('wave')){selected=id.slice(4);focusCity($('atlas'),selected);screen='siege';render();return}
 if(id==='guard'||id==='build'){submit({type:id,to:selected,item:b.dataset.wave});return}
 if(telegramReturn&&id==='dismiss'&&screen.startsWith('record'))return show('history')
 if(folder&&id==='dismiss')return returnToList()
 if(id?.startsWith('file')){
   if(!folder){
     let groups=archive(s,screen)
     if(screen==='journal'||screen==='reveal'){
       const byId=new Map(groups.map(g=>[g.at(-1).id,g]))
       groups=Array.from(modal.querySelectorAll('.reading [data-ui^="file"]'),el=>byId.get(Number(el.dataset.ui.slice(4)))).filter(Boolean)
     }
     const top=screen==='journal'?bookPosition(modal):modal.querySelector('.reading').scrollTop
     const background=modal.cloneNode(true)
     background.id='journalBackdrop'
     background.inert=true
     background.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'))
     document.body.append(background)
     if(screen==='journal')restoreBook(background,top)
     else background.querySelector('.reading').scrollTop=top
     const index=groups.findIndex(g=>g.at(-1).id===Number(id.slice(4)))
     if(index<0){background.remove();return}
     folder={view:screen,background,top,groups,index,origin:id}
   }else folder.index+=id==='filePrev'?1:-1
   return show('record'+folder.groups[folder.index].at(-1).id)
 }
 if((id==='roles'&&online)||(['roles','online'].includes(id)&&!online&&started&&!s.end))return
 if(id==='alertCity'){
   if(!s.threat)return show('history')
   selected=s.threat.city;screen='district';render();return
 }
 if(id==='caseTab'){
   if(s.arc!=null)return
   journalOffsets[journalTab]=bookPosition(modal)
   journalTab=Number(b.dataset.index)
   show('journal')
   modal.querySelector('.caseTabs [aria-pressed=true]').focus({preventScroll:true})
   return
 }
 if(id==='bookUp'||id==='bookDown'){
   const list=modal.querySelector('.reading')
   turnPage(list,id==='bookDown')
   return
 }
 if(id==='readMore'){
   const reading=modal.querySelector('.reading')
   reading.scrollBy(0,Math.max(48,reading.clientHeight-36))
   return
 }
 if(['expandIdle','adjust','toggleTrip'].includes(id)){
   const c=settings.idle,key=b.dataset.key
   if(id==='expandIdle')idleOpen=!idleOpen
   if(id==='toggleTrip')c.applyTravel=!c.applyTravel
   if(id==='adjust')settings.idle=idleRules({...c,[key]:c[key]+Number(b.dataset.step)})
   const area=modal.querySelector('.reserve')
   area.outerHTML=idlePicker()
   return
 }
 if(id==='option'){
   const key=b.dataset.key
   settings[key]=key==='rival'?1-settings[key]:Number(b.dataset.value)
   if(key==='track')localStorage.setItem('atlas-'+key,String(settings[key]))
   show(screen)
   modal.querySelector('[data-key="'+key+'"]'+(key==='rival'?'':'[aria-pressed=true]'))?.focus()
   return
 }
 if(id.startsWith('assistAt')){selected=id.slice(8);focusCity($('atlas'),selected);screen='care';render();return}
 if(id==='auto'){submit({type:'auto'});return}
 if(id==='cancelSave')return show(screen==='overwrite'?'roles':'menu')
 if(id==='continue'){const rec=readSave();if(!rec){toast('存档已失效，请开始新调查');show('title');return}if(coarsePointer.matches&&!currentFullscreen())toggleFullscreen();resume(rec);return}
 else if(!online&&started&&!s.end&&(id==='saveBack'||id==='discardNow'&&screen==='discard')){
   const saving=id==='saveBack'
   if(!(saving?saveNow():clearProgress()))return error(saving?'保存失败，调查仍在进行。请检查浏览器存储空间。':'无法删除存档，已保留本次调查。')
   solo(role);intro=true;show('title')
 }
 else if(id==='dismiss'){
   if(screen==='overwrite'||screen==='discard')return show(screen==='overwrite'?'roles':'menu')
   dismiss();render()
 }
 else if(id==='fold')$('right').classList.toggle('folded')
 else if(id==='sound'){muted=!muted;foley.stop();render()}
 else if(id==='fullscreen'){toggleFullscreen();return}
 else if(id==='home'||id.startsWith('goto')){
 dismiss();selected=id==='home'?s.players[me].city:id.slice(4);focusCity($('atlas'),selected);render()
 }else if(id.startsWith('choose')){if(online||started&&!s.end)return;choice=Number(id.slice(6));if(room?.code||room?.me>=0)net.select(choice);show(screen)}
 else if((id==='newgame'||id==='overwriteNow'&&screen==='overwrite')&&!online&&(!started||s.end)){
   if(id==='newgame'&&readSave())return show('overwrite')
   const next=newTeam(choice,settings.practiceSize)
   const saved=writeSave(storage,{state:next,me:0,role:choice,elapsed:0})
   if(!saved&&id==='overwriteNow')return error('保存失败，原进度未被覆盖。')
   if(coarsePointer.matches&&!currentFullscreen())toggleFullscreen()
   solo(choice,settings.practiceSize,next);started=true
   if(!saved)toast('浏览器存储不可用，本局暂时无法保存。')
 }
 else if(id==='traitor'){dismiss();submit({type:'betray'})}
 else if(['create','join','reconnect'].includes(id)){
 const nick=$('nickname').value.trim(),code=$('code').value.trim().toUpperCase(),rival=!!settings.rival,fill=settings.fill
 if(id!=='reconnect'&&!nick)return error('请先填写调查员昵称')
 if(id==='join'&&!/^[A-F0-9]{16}$/.test(code))return error('请填写 16 位房间码')
 try{
 document.querySelectorAll('#modal .row button').forEach(el=>el.disabled=true)
 if(!net){const {openNet}=await import('./net.js');net=await openNet(update,error)}
 if(id==='join')await net.join(code,nick,choice)
 else if(id==='create')await net.create(nick,choice,rival,fill,settings.difficulty,playableMode(settings.mode),settings.idle)
 else await net.reconnect()
 }catch(e){error(e.message)}finally{document.querySelectorAll('#modal .row button').forEach(el=>el.disabled=false)}
 }else if(id==='readySeat'){net.ready()}
 else if(id==='start'){if(!room.compatible)return error('请使用相同版本加入');if(room.players.length<2)return error('至少需要两名调查员');if(room.players.some(p=>!p.ready))return error('等待队友准备');if(new Set(room.players.map(p=>p.role)).size<room.players.length)return error('调查员重复，请改选其他角色');net.start()}
 else if(id==='restart')net.restart()
 else if(id==='copy')await copyRoom()
 else if(id==='leave'){await net.leave();room=null;syncAddress();solo(role);intro=true;show('title')}
 else show(id)
})
modal.addEventListener('cancel',e=>{
 e.preventDefault()
 if(telegramReturn&&screen.startsWith('record'))return show('history')
 if(folder)return returnToList()
 if(screen==='overwrite'||screen==='discard')return show(screen==='overwrite'?'roles':'menu')
 if(manualReturn)return show('menu')
 if(intro&&screen==='title')return
 if(screen.startsWith('outcome')){dismiss();render();return}
 if(screen==='end'){dismiss();render();return}
 if((!s.end&&s.players[me].roll)||(!online&&room?.code))return
 dismiss()
})
document.addEventListener('keydown',e=>{
 if(modal.open&&folder&&e.key==='Escape'){
   e.preventDefault()
   return returnToList()
 }
 if(modal.open)return
 if(e.key==='Escape'&&started&&!s.end){menuTab=0;show('menu')}
 if(e.code==='Space'){e.preventDefault();selected=s.players[me].city;focusCity($('atlas'),selected);render()}
})
solo(0)
intro=true
$('rotateDismiss')?.addEventListener('click',()=>{rotateOff=true;syncRotate()})
syncAddress(invitedCode)
show(openLan||invitedCode?'online':'title')


hasMultiplayer().then(ok=>{
 netAvailable=ok
 if(screen==='title'&&intro&&modal.open)show('title')
})
if(invitedCode){
 $('code').value=invitedCode
 $('nickname').focus()
}
let last=performance.now()
setInterval(()=>{
 music(s,me,intro,screen,muted,settings.track,levels.music/100)
 const now=performance.now(),dt=Math.min(.5,(now-last)/1000);last=now
 if(!online&&started&&!s.end&&!screen&&!document.hidden){elapsed+=dt;tick(s,dt);render()}
 if(!online&&started&&s.end&&readSave())clearProgress()
 if(!online&&started&&!s.end&&now-lastSaved>1500)saveNow()
},120)
