import {cards} from './cards.js'
import {badge,timerText,warningLevel} from './badges.js'
import {enemyInfo} from './enemies.js'
import {corridor} from './content/routes.js'
import {crisisWeather} from './presentation.js'
import {mapInvestigation,threatRemaining,postStatus,caseLead,supportEvent,remaining,needsCare,destinations,path} from './rules.js'
import {symbol} from './icons.js'
import topology from 'world-atlas/countries-110m.json'
import { feature, mesh } from 'topojson-client'
import { geoEquirectangular, geoPath } from 'd3-geo'
import './map.css'
import { cities, links, roles } from './data.js'

const TAU = 2 * Math.PI
let chart
// Cache the copperplate once. Coordinates are measured in degrees in the view layer.
function printAtlas() {
  if (chart) return chart
  chart = document.createElement('canvas')
  const w = chart.width = 3240, h = chart.height = w / 2
  const c = chart.getContext('2d', {willReadFrequently:true})
  const project = geoEquirectangular().translate([w/2,h/2]).scale(w/TAU)
  const path = geoPath(project,c)
  let seed = 524
  const rnd = () => (seed = Math.imul(1664525,seed)+1013904223 >>> 0)/4294967296
  const stroke = (color,weight) => {
    c.lineWidth=weight
    c.strokeStyle=color
    c.stroke()
  }
  function pigment(base,a,b) {
    c.fillStyle = base
    c.fillRect(0,0,w,h)
    for(let i=0;i<1200;i++) {
      const x=rnd()*w, y=rnd()*h, r=10+Math.pow(rnd(),4)*310
      const g=c.createRadialGradient(x,y,0,x,y,r)
      g.addColorStop(0,rnd()<.45?a:b)
      g.addColorStop(1,'rgba(0,0,0,0)')
      c.fillStyle=g
      c.fillRect(x-r,y-r,r*2,r*2)
      if(x<r||x+r>w){
        c.save(); c.translate(x<r?w:-w,0)
        c.fillRect(x-r,y-r,r*2,r*2); c.restore()
      }
    }
  }
  pigment('#154050','#83cdbb20','#020c1e49')
  for(let i=0;i<34000;i++) {
    const x=rnd()*w,y=rnd()*h
    c.fillStyle=rnd()<.5?'#9acabb18':'#01102427'
    c.fillRect(x,y,1+rnd()*27,.7+rnd())
  }
  const land=feature(topology,topology.objects.land)
  c.beginPath()
  path(land)
  c.lineJoin='round'
  for (const [r,a] of [[46,.18],[43,.09],[30,.24],[27,.16],[16,.38],[13,.4],[6,.68]]) {
    stroke(r%2?'#142c3d99':'rgba(135,202,183,'+a+')',r)
  }
  c.save()
  c.clip()
  pigment('#cfb177','#ffedbe42','#7546263e')
  c.beginPath()
  path(land)
  stroke('#8c542a40',50)
  stroke('#5734223b',18)
  stroke('#fae0a0',5)
  c.beginPath()
  path(mesh(topology,topology.objects.countries,(a,b)=>a!==b))
  stroke('#643d2e73',1.6)
  for(let i=0;i<9000;i++) {
    const x=rnd()*w,y=rnd()*h
    c.fillStyle='#55321c30'
    c.fillRect(x,y,1+rnd()*8,1.4)
  }
  // Hachures run along the major ranges, clipped to the coastline.
  for (const [a,b,d,e] of [[-145,65,-110,32],[-110,32,-90,15],[-77,8,-69,-52],[4,44,25,46],[37,42,53,40],[45,10,33,-17],[58,64,62,48],[70,37,102,27],[91,50,130,56],[110,36,123,48],[138,-22,150,-36]]) {
    for (let j=0;j<Math.hypot(a-d,b-e)*2;j++) {
      const t=rnd()
      const [x,y]=project([a*(1-t)+t*d+rnd()*7-3,b*(1-t)+t*e+rnd()*7-3])
      const r=4+rnd()*11
      c.beginPath()
      c.moveTo(x-r,y)
      c.lineTo(x,y-r)
      c.lineTo(x+r,y)
      stroke('#63432890',1.3)
      for(let k=1;k<r;k+=3) {
        c.beginPath()
        c.moveTo(x+k,y-r+k)
        c.lineTo(x+k*.4,y)
        stroke('#4f342477',1)
      }
    }
  }
  c.restore()
  c.beginPath()
  path(land)
  stroke('#31201e',2)
  for (let deg=0;deg<360;deg+=10) {
    c.beginPath()
    c.moveTo(deg*9,0)
    c.lineTo(deg*9,h)
    if(deg<180) {
      c.moveTo(0,deg*9)
      c.lineTo(w,deg*9)
    }
    stroke(deg%30?'#cab58120':'#edcb8342',deg%30?1:1.5)
  }
  const pixels=c.getImageData(0,0,w,h)
  for(let i=0;i<pixels.data.length;i+=4) {
    const n=(rnd()-.5)*35
    for(let a=i;a<i+3;a++) pixels.data[a]+=n
  }
  c.putImageData(pixels,0,0)
  const fade=c.createLinearGradient(0,0,0,h)
  fade.addColorStop(0,'#102e3a')
  fade.addColorStop(.06,'#102e3a00')
  fade.addColorStop(.82,'#102e3a00')
  fade.addColorStop(1,'#102e3a')
  c.fillStyle=fade
  c.fillRect(0,0,w,h)
  return chart
}

function compass(c,x,y,r) {
  c.save()
  c.translate(x,y)
  c.scale(r/60,r/60)
  c.fillStyle=c.strokeStyle='#edcf8f'
  c.lineWidth=1
  c.globalAlpha=.74
  for(const radius of [11,36,43,45]) {
    c.beginPath()
    c.arc(0,0,radius,0,TAU)
    c.stroke()
  }
  for(let i=0;i<96;i++) {
    c.fillRect(-.55,36,1.1,i%3?3:7)
    c.rotate(TAU/96)
  }
  for(let i=0;i<16;i++) {
    const r=i%2?26:i%4?38:57
    c.beginPath()
    c.moveTo(-6,8)
    c.lineTo(0,r)
    c.lineTo(6,8)
    c.closePath()
    c.stroke()
    c.beginPath()
    c.moveTo(-6,8)
    c.lineTo(0,r)
    c.lineTo(0,8)
    c.fill()
    c.rotate(TAU/16)
  }
  c.font='bold 13px Georgia,serif'
  c.textAlign='center'
  c.textBaseline='middle'
  c.fillText('N',0,-65)
  c.fillText('S',0,66)
  c.fillText('E',65,0)
  c.fillText('W',-65,0)
  c.restore()
}

const views=new WeakMap()
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x))
const icons=[0,1,2].map(n=>'<img class="cityPicture" alt="" src="./scene'+n+'.webp">')

function init(container) {
  container.classList.add('ea-atlas')
  container.innerHTML='<canvas></canvas><div class="ea-tokens"></div><div class="ea-zoom">'+[['minus','缩小'],['compass','回到全图'],['plus','放大']].map(([k,t])=>'<button data-tip="'+t+'" aria-label="'+t+'">'+symbol(k)+'</button>').join('')+'</div>'
  const canvas=container.firstChild,c=canvas.getContext('2d')
  const tokens=container.children[1]
  const weather=crisisWeather(tokens)
  const pins={}
  for (const [key,{name,type}] of Object.entries(cities)) {
    const btn=document.createElement('button')
    btn.className='ea-pin'
    btn.dataset.city=key
    btn.innerHTML='<span class="ea-badge">'+icons[type]+'</span><span class="ea-city">'+name+'</span><span class="ea-site"></span>'
    btn.onclick=e=>{if(!dragged) view.select(key,!!e.target.closest('.carePin'),!!e.target.closest('.relayPin'),!!e.target.closest('.foePin,.investigationPin,.fieldPin,.postPin'))}
    tokens.appendChild(btn)
    pins[key]=btn
  }
  let w=0,h=0,scale=1,x=0,y=0,zoom=1,dx=0,dy=0,unit=1,frame
  container.addEventListener('dragstart',e=>e.preventDefault())
  const repeat=(v,width)=>v-width*Math.floor(v/width+.5)
  let shifts=[0]
  // The sea repeats, but each city and party member only has one interactive marker.
  function place(el,px,py,offset=0){
    const period=360*scale
    const center=x-repeat(dx,period)
    const left=center+repeat(px-center,period)+offset
    el.hidden=left < -80||left>w+80
    if(el.dataset.pawn!=null){
      const smooth=el.dataset.moving==='yes'&&!dragged&&Math.abs(left-(el.lastX??left))<period/2
      el.style.transition=smooth?'transform 100ms linear':'none'
      el.lastX=left
    }
    el.style.transform='translate('+left+'px,'+py+'px) scale('+unit+')'
  }
  let down,dragged=false
  const view={refresh,focus}
  const X=lon=>x+lon*scale,Y=lat=>y-lat*scale
  function transform(){
    const compact=w<=1100||window.innerHeight<=570
    // Measure the fixed HUD, never the moving portraits or selected city.
    const bounds=container.getBoundingClientRect()
    const party=document.getElementById('party').getBoundingClientRect()
    const panel=document.getElementById('right').getBoundingClientRect()
    const left=compact?Math.max(0,party.right-bounds.left):202
    const right=compact?Math.max(0,bounds.right-panel.left):264
    const room=compact?Math.max(250,w-left-right-54):Math.max(w-left-right-70,485)
    const stretch=clamp((h-132)/(room/298*95),1,1.29)
    // Full atlas spans 309° from Honolulu to Sydney, 89° from Omsk to Sydney.
    scale=compact?Math.max(.7,Math.min(room/309,(h-92)/89/stretch))*zoom:
      Math.max(1.62,Math.min(room/298,(h-85)/95/stretch)*zoom)
    unit=clamp(w/1360,.78,1.1)
    if(compact)unit=Math.min(unit,clamp(scale*.55,.72,.85))
    container.style.setProperty("--pin-size",1/unit)
    x=(w+left-right)/2-(compact?0:6)+repeat(dx,360*scale)
    dy=clamp(dy,-scale*stretch*78,scale*stretch*54)
    y=h/2+scale*stretch*(compact?10.5:15)+dy
    return stretch
  }
  let stretch=1
  const latY=lat=>Y(lat*stretch)
  const point=key=>[X(cities[key].lon),latY(cities[key].lat)]
  function voyage(a,b){
    const points=[point(a),...corridor(a,b).slice(1).map(([lon,lat])=>[X(lon),latY(lat)]),point(b)]
    const period=360*scale
    for(let j=1;j<points.length;j++)points[j][0]+=period*Math.round((points[j-1][0]-points[j][0])/period)
    // Sample one spline for both the route and the moving token.
    const curve=[points[0]]
    for(let i=1;i<points.length;i++){
      const p=points[i-1],q=points[i],a=points[i-2]||p,b=points[i+1]||q
      const distance=Math.hypot(q[0]-p[0],q[1]-p[1])
      const tangent=(u,v)=>{
        const length=Math.hypot(v[0]-u[0],v[1]-u[1])||1
        return v.map((x,j)=>(x-u[j])*Math.min(.5,distance/length))
      }
      const from=tangent(a,q),to=tangent(p,b)
      for(let k=1;k<=16;k++){
        const t=k/16,u=1-t
        curve.push(p.map((v,j)=>v*u*u*(1+2*t)+q[j]*t*t*(1+2*u)+u*t*(u*from[j]-t*to[j])))
      }
    }
    return curve
  }
  const highlighted=([a,b])=>view.route?.has([a,b].sort().join("/"))
  function route(a,b,chosen){
    const points=voyage(a,b)
    const active=chosen||[a,b].includes(view.city)
    c.beginPath()
    for(const shift of shifts){
      points.forEach(([u,v],i)=>i?c.lineTo(u+shift,v):c.moveTo(u+shift,v))
    }
    c.strokeStyle='#08192291'
    c.lineWidth=chosen?5.5:active?4:2.7
    c.stroke()
    c.lineCap='round'
    c.setLineDash(chosen?[]:[3.5,4])
    c.strokeStyle=chosen?'#ffce67':active?'#fff2ba':'#f6dbabb0'
    c.lineWidth=chosen?2.7:active?2:1.3
    c.stroke()
    c.setLineDash([])
  }
  function paint() {
    frame=0
    stretch=transform()
    const ww=360*scale,hh=180*scale*stretch
    c.fillStyle='#102e3a'
    c.fillRect(0,0,w,h)
    const radius=Math.ceil(w/ww)+1
    shifts=Array.from({length:radius*2+1},(_,i)=>(i-radius)*ww)
    const tile=printAtlas()
    const ocean=c.createPattern(tile,'repeat-x')
    ocean.setTransform(new DOMMatrix().translate(x-ww/2,y-hh/2).scale(ww/tile.width,hh/tile.height))
    c.fillStyle=ocean
    c.fillRect(0,0,w,h)
    const vignette=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w*.58)
    vignette.addColorStop(.25,'#080b0c05')
    vignette.addColorStop(.69,'#080d1121')
    vignette.addColorStop(1,'#050f18b0')
    c.fillStyle=vignette
    c.fillRect(0,0,w,h)
    c.textAlign='center'
    c.textBaseline='middle'
    const size=clamp(scale*4.1,11,23)
    for (const [name,lng,lat,sea] of [
      ['北 美 洲',-105,58],['南 美 洲',-59,-5],['亚　洲',80,53],['欧 洲',24,52],
      ['非 洲',18,6],['大 洋 洲',133,-23],['南 太 平 洋',-122,-15,1],
      ['北 大 西 洋',-35,24,1],['印 度 洋',74,-24,1]
    ]) {
      c.fillStyle=sea?'#c7d6c888':'#37200ea6'
      c.font=(sea?'italic ':'600 ')+size+'px Georgia, Songti SC, serif'
      for(const offset of shifts)c.fillText(name,X(lng)+offset,latY(lat))
    }
    if(scale>2.2)for(const offset of shifts)compass(c,X(-17)+offset,latY(-31),Math.min(55,scale*12))
    for(const edge of links)if(!highlighted(edge))route(...edge,false)
    for(const edge of links)if(highlighted(edge))route(...edge,true)
    for(const [id,btn] of Object.entries(pins)) {
      const [px,py]=point(id)
      place(btn,px,py)
    }
    positionPawns()
    arrangeSignals()
  }
  // Reserve existing offsets first. A moving portrait is never a layout obstacle.
  const anchors=new WeakMap()
  function arrangeSignals(){
    const rect=el=>el.getBoundingClientRect()
    const bounds=rect(container)
    const leftEdge=rect(document.getElementById('party')).right+3
    const rightEdge=rect(document.getElementById('right')).left-3
    const blocked=[...document.querySelectorAll('#party,#right .frame,.ea-zoom,.ea-pin:not([hidden]) .ea-city,.ea-pin:not([hidden]) .ea-badge')].map(rect)
    const protectedCount=blocked.length
    for(const pin of tokens.querySelectorAll('.ea-pin:not([hidden])')){
      const r=rect(pin),cx=r.x+r.width/2,cy=r.y+r.height/2
      blocked.push({left:cx-25*unit,right:cx+25*unit,top:cy-82*unit,bottom:cy-16*unit})
    }
    const groups=[...tokens.querySelectorAll('.ea-pin:not([hidden]) .ea-site:not(:empty)')].map(el=>{
      const pin=rect(el.parentElement),label=rect(el.previousElementSibling)
      const key=[w,h,unit,scale,el.offsetWidth,el.offsetHeight].join('/')
      const cached=anchors.get(el)
      return {el,key,inline:el.parentElement===pins.omsk,fixed:cached?.key===key?cached.offset:null,x:pin.x+pin.width/2,y:pin.y+pin.height/2,bottom:label.bottom,width:el.offsetWidth*unit,height:el.offsetHeight*unit}
    }).sort((a,b)=>Number(!!b.fixed)-Number(!!a.fixed)||b.width*b.height-a.width*a.height||Number(b.inline)-Number(a.inline))
    for(const {el,key,inline,fixed,x,y,bottom,width,height} of groups){
      const a=width/2,b=height/2,side=a+28*unit,below=bottom-y+b+2
      // Omsk sits immediately above Mumbai. Align the last row beside the city,
      // clear of both portrait slots, instead of pushing it diagonally up the map.
      const level=Math.min(0,17*unit-b-2)
      const sides=[[side,level],[-side,level]]
      const under=[[0,below],[-a*.25,below],[a*.25,below],[-a*.6,below],[a*.6,below],[-a,below],[a,below]]
      const candidates=inline?[...sides,...under]:[...under,...sides,[side,-b-8],[-side,-b-8]]
      if(w<=900) candidates.push([side,-height],[-side,-height],[side,height],[-side,height],[0,below+16],[-a*.4,below+16],[side,below],[-side,below])
      if(w<=900&&!fixed){
        for(const dir of [-1,1])for(const shift of [0,12,24]){
          for(const dy of [0,-16,16,-32,32])candidates.push([dir*(side+shift),dy])
        }
      }
      let best=Infinity,pos
      // A narrow second row leaves room for a nearby city on either side.
      const rows=Array.from(el.children,row=>({half:row.offsetWidth*unit/2,top:row.offsetTop*unit,height:row.offsetHeight*unit}))
      for(const [offset,vertical] of fixed?[fixed]:candidates){
        const dy=!fixed&&zoom===1?clamp(y+vertical,bounds.top+b+4,bounds.bottom-b-4)-y:vertical
        const dx=!fixed&&zoom===1&&x>=leftEdge&&x<=rightEdge?
          clamp(x+offset,leftEdge+a,rightEdge-a)-x:offset
        const left=x+dx-a,right=left+width,top=y+dy-b,base=top+height
        let score=10*(width*height-Math.max(0,Math.min(right,bounds.right-3)-Math.max(left,bounds.left+3))*Math.max(0,Math.min(base,bounds.bottom-3)-Math.max(top,bounds.top+3)))
        // Keep a warning close to its city even when the side panel is crowded.
        if(height>40&&dy<0&&el.querySelector('.omen'))score+=width*height
        for(const [i,r] of blocked.entries()){
          if(right<r.left-1||left>r.right+1||base<r.top-1||top>r.bottom+1)continue
          for(const row of rows){
            const overlap=Math.max(0,Math.min(x+dx+row.half,r.right+1)-Math.max(x+dx-row.half,r.left-1))*Math.max(0,Math.min(top+row.top+row.height,r.bottom+1)-Math.max(top+row.top,r.top-1))
            score+=overlap*(i<protectedCount?12:r.dx!=null?3:1)
          }
        }
        if(score<best){best=score;pos={left,right,top,bottom:base,dx,dy}}
        if(score<.01)break
      }
      blocked.push(pos)
      if(fixed)continue
      anchors.set(el,{key,offset:[pos.dx,pos.dy]})
      el.style.setProperty('--sx',pos.dx/unit+'px')
      el.style.setProperty('--sy',pos.dy/unit+'px')
    }
  }
  function positionPawns(){
    const offsets={}
    for(const {city} of view.s.players)offsets[city]=(offsets[city]||0)+1
    const used={}
    view.s.players.forEach(({city,busy},i)=>{
      const pawn=tokens.querySelector('[data-pawn="'+i+'"]')
      if(!pawn)return
      let [px,py]=point(city)
      used[city]=(used[city]||0)+1
      const offset=(used[city]-(offsets[city]+1)/2)*31*unit
      if (busy?.to && cities[busy.to] && busy.total) {
        const stops=[city,...(busy.route||[busy.to])]
        const legs=busy.legs||stops.slice(1).map(()=>1)
        let elapsed=clamp(1-busy.left/busy.total,0,.99999)*legs.reduce((a,b)=>a+b,0)
        let segment=0
        while(segment<legs.length-1&&elapsed>=legs[segment])elapsed-=legs[segment++]
        const fraction=elapsed/legs[segment]
        const points=voyage(stops[segment],stops[segment+1])
        const lengths=points.slice(1).map(([u,v],i)=>Math.hypot(u-points[i][0],v-points[i][1]))
        let left=fraction*lengths.reduce((a,b)=>a+b,0),j=0
        while(j<lengths.length-1&&left>lengths[j])left-=lengths[j++]
        const t=left/(lengths[j]||1)
        px=x+repeat(points[j][0]*(1-t)+points[j+1][0]*t-x,360*scale)
        py=points[j][1]*(1-t)+points[j+1][1]*t
      }
      pawn.dataset.moving=busy?'yes':''
      place(pawn,px,py,busy?0:offset)
    })
  }
  function refresh(s,me,selected,select){
    weather(s,remaining(s))
    const trip=s.players[me]?.busy
    const target=trip?.to||selected
    const routeKey=trip?.route?.join('/')
    const repaint=target!==view.target||routeKey!==view.routeKey||!view.s||view.city!==s.players[me]?.city
    Object.assign(view,{s,me,select,city:s.players[me]?.city})
    if(repaint){
      view.target=target
      view.routeKey=routeKey
      const stops=[view.city,...(trip?.route??path(view.city,target))]
      view.route=new Set(stops.slice(1).map((id,i)=>[stops[i],id].sort().join('/')))
    }
    let changed=false
    const goals=destinations(s,me),support=supportEvent(s,me),lead=caseLead(s,me)
    for(const [id,btn] of Object.entries(pins)){
      const site=s.sites[id]||{}
      const danger=site.enemy>0||site.gate
      const freight=s.shipment&&[s.shipment.from,'mumbai'].includes(id)
      const goal=goals.includes(id)
      const event=support?.city===id?support:null
      const field=lead?.open&&lead.city===id?lead:null
      const post=!s.players[me].traitor&&postStatus(s,id)
      const target=goal&&!field&&!event&&(!post||s.targets.includes(id))
      const className='ea-pin'+(selected===id?' is-picked':'')+(view.city===id?' is-here':'')+(danger?' is-hot':'')+(target?' is-goal'+(s.awake?' awakened':''):'')

      const supply=s.live&&s.caches.find(c=>c.city===id)

      const hurt=s.players.filter(q=>q.city===id&&(!q.hp||!q.san)&&needsCare(s.players[me],q))
      const care=hurt.length?'<span class="carePin urgent" data-tip="待救助 '+hurt.length+'">'+badge('gearCare',hurt.length)+'</span>':''
      const star=target?'<span class="starPin" data-tip="核心目标">'+badge('target')+'</span>':''
      const eventTip=event?'支援 · '+event.label+' · '+event.effect:''
      const fieldTip=field?'考察 · '+field.label+' · 基础 8 小时，终局前可做':''
      const postTip=!post?'':s.arc===2
        ?'协作 · '+post+(postEffects[id]?' · '+postEffects[id]:'')
        :post.includes('✓')
          ?'协作 · '+post
          :'协作 · '+post.split('、').map(name=>name+(cultDutyEffects[name]?'（'+cultDutyEffects[name]+'）':'')).join('、')
      const special=[
        event?'<span class="signalPin specialPin relayPin" data-tip="'+eventTip+'">'+badge('gearShield')+'</span>':'',
        field?'<span class="signalPin specialPin fieldPin" data-tip="'+fieldTip+'">'+badge('gearSurvey')+'</span>':'',
        post?'<span class="signalPin specialPin postPin" data-tip="'+postTip+'">'+badge('gearPost')+'</span>':'',
        freight?'<span class="signalPin specialPin">'+badge('gearCrate',s.shipment.left)+'</span>':''
      ].filter(Boolean)
      const warning=s.threat?.city===id?s.threat:null
      const left=threatRemaining(s)
      const info=enemyInfo(s,id)
      const foeIcon=info?'<span class="foePin" data-tip="'+info+'">'+badge('enemy',site.enemy)+'</span>':site.enemy?badge('enemy',site.enemy):''
      const clue=mapInvestigation(s,me,id)
      const hint=clue?cards[clue.id].title+' · '+clue.skill+'检定':''
      const inquiry=hint?'<span class="signalPin investigationPin" data-tip="调查 · '+hint+'">'+badge('gearLens')+'</span>':''
      const stat=[info,hint?'调查 · '+hint:'',postTip,warning?'预警 · '+left+' 小时后 · '+warning.effect:'',field?'考察 · '+field.label:'',eventTip,care?'待救助 '+hurt.length:'',freight?'祭品在途 · '+Math.ceil(s.shipment.left)+' 时':'',supply?'物资 · 剩余 '+Math.ceil(supply.left)+' 时':'',site.gate?'异界之门':'',site.enemy>0&&!info?'敌 '+site.enemy:'',target?'核心目标':''].filter(Boolean).join(' · ')
      const threat=warning?'<span class="signalPin danger threatPin omen">'+(site.gate?badge('gearGate'):'')+foeIcon+badge('gearBell',left)+'</span>':
        danger?'<span class="signalPin danger threatPin">'+(site.gate?badge('gearGate'):'') +foeIcon+'</span>':''
      const supplyBubble=supply?'<span class="signalPin supplyPin" data-tip="物资 · 剩余 '+Math.ceil(supply.left)+' 时">'+badge('gearCrate',supply.left)+'</span>':''
      const signals=[threat,care,star,...special,supplyBubble,inquiry].filter(Boolean)
      const wide=warning||site.gate&&site.enemy||supply&&signals.length>2&&!!threat
      const split=wide&&signals.length>=2?1:signals.length>2?Math.ceil(signals.length/2):signals.length
      const row=items=>'<span class="signalRow">'+items.join('')+'</span>'
      const badges=signals.length?row(signals.slice(0,split))+(split<signals.length?row(signals.slice(split)):''):''
      const pin=btn
      if(pin.className!==className)pin.className=className
      pin.dataset.supply=supply?'yes':''
      if(pin.dataset.status!==stat||pin.dataset.alert!==String(!!s.awake)){
        pin.dataset.alert=String(!!s.awake)
        pin.dataset.status=stat
        pin.dataset.tip=cities[id].name+(stat?' · '+stat:'')
        pin.setAttribute('aria-label',pin.dataset.tip)
        const group=pin.lastChild
        const shape=[site.gate,site.enemy,info,!!warning,care,star,special,!!supply,hint,split].join('|')
        if(group.signalShape===shape){
          // Keep hovered icons and the warning animation alive between ticks.
          if(warning){
            const bell=group.querySelector('[data-warning]')
            bell.dataset.warning=warningLevel(left)
            bell.querySelector('.timerCount').textContent=timerText(left)
          }
          if(supply){
            const crate=group.querySelector('.supplyPin')
            crate.dataset.tip='物资 · 剩余 '+Math.ceil(supply.left)+' 时'
            crate.querySelector('.timerCount').textContent=timerText(supply.left)
          }
        }else{
          group.signalShape=shape
          group.innerHTML=badges
          changed=true
        }
      }
    }
    const players=s.players.map(p=>p.role).join('/')+'-'+me
    if(view.pawns!==players) {
      tokens.querySelectorAll('[data-pawn]').forEach(el=>el.remove())
      view.pawns=players
      s.players.forEach(({role},i)=>{
        const el=document.createElement('div')
        el.dataset.pawn=i
        el.className='ea-pawn'+(i===me?' is-me':'')
        el.innerHTML='<img src="./portraits/'+role+'.webp" alt="'+(roles[role]?.name||'')+'">'
        tokens.appendChild(el)
      })
    }
    if(repaint||!w)resize()
    else {positionPawns();if(changed)requestPaint()}
  }
  function resize() {
    if(!view.s)return
    const pixel=Math.min(2,window.devicePixelRatio||1)
    if(w!==container.clientWidth||h!==container.clientHeight) {
      w=container.clientWidth
      h=container.clientHeight
      canvas.width=w*pixel
      canvas.height=h*pixel
      c.setTransform(pixel,0,0,pixel,0,0)
    }
    requestPaint()
  }
  function requestPaint() {
    if(!frame)frame=requestAnimationFrame(paint)
  }
  function focus(id) {
    if(!cities[id])return
    dx=dy=0
    stretch=transform()
    const [a,b]=point(id)
    dx=w/2-a
    dy=h/2-b
    requestPaint()
  }
  function magnify(z,px=w/2,py=h/2) {
    z=clamp(z,1,4)
    const ratio=z/zoom
    dx=repeat(dx,360*scale)+(x-px)*(ratio-1)
    dy+=(h/2+dy-py)*(ratio-1)
    zoom=z
    stretch=transform()
    requestPaint()
  }
  const [minus,reset,plus]=container.querySelectorAll('.ea-zoom button')
  minus.onclick=()=>magnify(zoom/1.35)
  plus.onclick=()=>magnify(zoom*1.35)
  reset.onclick=()=>{zoom=1;dx=dy=0;stretch=transform();requestPaint()}
  container.addEventListener('wheel',e=>{
    e.preventDefault()
    const rect=container.getBoundingClientRect()
    if(Math.abs(e.deltaX)>Math.abs(e.deltaY)){dx=repeat(dx-e.deltaX,360*scale);requestPaint();return}
    magnify(zoom*Math.exp(-clamp(e.deltaY,-120,120)*.0025),e.clientX-rect.left,e.clientY-rect.top)
  },{passive:false})
  container.addEventListener('pointerdown',e=>{
    if(e.button!==0||e.target.closest('.ea-zoom'))return
    dragged=false
    down={x:e.clientX,y:e.clientY,dx,dy}
  })
  container.addEventListener('pointermove',e=>{
    if(!down||!e.buttons)return
    const a=e.clientX-down.x,b=e.clientY-down.y
    if(!dragged&&Math.hypot(a,b)<5)return
    dragged=true
    container.setPointerCapture(e.pointerId)
    dx=repeat(down.dx+a,360*scale)
    dy=clamp(down.dy+b,-scale*65,scale*65)
    requestPaint()
  })
  container.addEventListener('pointerup',()=>{down=null})
  container.addEventListener('pointercancel',()=>{down=null})
  new ResizeObserver(resize).observe(container)
  return view
}

const postEffects={
  london:'东京下次 +1 骰',
  boston:'东京收绳供 1 线索',
  tokyo:'本次零成功免扣理智'
}
const cultDutyEffects={
  排查铜管:'+1 骰',
  把守过道:'零成功免扣理智',
  核对票根:'供 1 线索'
}

export function renderMap(container,state,meIndex,selectedCityId,onCityClick) {
  if(!views.has(container)||!container.querySelector('.ea-tokens'))views.set(container,init(container))
  views.get(container).refresh(state,meIndex,selectedCityId,onCityClick)
}

export function focusCity(container,id) {
  views.get(container)?.focus(id)
}
