import {corridor} from './content/routes.js'
import {crisisWeather} from './presentation.js'
import {threatRemaining,postStatus,caseLead,supportEvent,remaining,needsCare,destinations,path} from './rules.js'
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
    btn.onclick=e=>{if(!dragged) view.select(key,!!e.target.closest('.carePin'),!!e.target.closest('.relayPin'))}
    tokens.appendChild(btn)
    pins[key]=btn
  }
  let w=0,h=0,scale=1,x=0,y=0,zoom=1,dx=0,dy=0,unit=1,frame
  container.addEventListener('dragstart',e=>e.preventDefault())
  const repeat=(v,width)=>v-width*Math.floor(v/width+.5)
  let shifts=[0]
  // One logical pin, additional clickable views only where the world repeats.
  function place(el,px,py){
    const copies=el.copies??=[el]
    const period=360*scale
    const center=repeat(px-w/2,period)+w/2
    let n=0
    for(let left=center;left<=w+80;left+=period)if(left>=-80)draw(left)
    for(let left=center-period;left>=-80;left-=period)if(left<=w+80)draw(left)
    function draw(left){
      if(!copies[n]){
        const copy=el.cloneNode(true)
        copy.onclick=el.onclick
        tokens.append(copy);copies.push(copy)
      }
      const item=copies[n++]
      item.hidden=false
      if(el.dataset.pawn!=null){
        const smooth=el.dataset.moving==='yes'&&!dragged&&Math.abs(left-(item.lastX??left))<period/2
        item.style.transition=smooth?'transform 100ms linear':'none'
        item.lastX=left
      }
      item.style.transform='translate('+left+'px,'+py+'px) scale('+unit+')'
    }
    for(;n<copies.length;n++)copies[n].hidden=true
  }
  let down,dragged=false
  const view={refresh,focus}
  const X=lon=>x+lon*scale,Y=lat=>y-lat*scale
  function transform(){
    const left=w>1100&&h>500?202:w>780?116:80
    const right=w>1100&&h>500?264:w>780?198:114
    const compact=w<=1100||h<=500
    const room=Math.max(w-left-right-(compact?58:0),485)
    const stretch=clamp((h-132)/(room/298*95),1,1.29)
    scale=Math.min(room/298,(h-85)/95/stretch)*zoom
    scale=Math.max(scale,1.62)
    unit=clamp(w/1360,.78,1.1)
    container.style.setProperty("--pin-size",1/unit)
    x=(w+left-right)/2-(compact?0:12)+repeat(dx,360*scale)
    dy=clamp(dy,-scale*stretch*78,scale*stretch*54)
    y=h/2+scale*stretch*15+dy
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
  function route(a,b){
    const points=voyage(a,b)
    const chosen=view.route?.has([a,b].sort().join("/"))
    const active=chosen||[a,b].includes(view.city)
    c.beginPath()
    for(const shift of shifts){
      points.forEach(([u,v],i)=>i?c.lineTo(u+shift,v):c.moveTo(u+shift,v))
    }
    c.strokeStyle='#08192291'
    c.lineWidth=active?4:2.7
    c.stroke()
    c.lineCap='round'
    c.setLineDash(chosen?[]:[3.5,4])
    c.strokeStyle=chosen?'#ffce67':active?'#fff2ba':'#f6dbabb0'
    c.lineWidth=active?2:1.3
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
    for(const [a,b] of links)route(a,b)
    for(const [id,btn] of Object.entries(pins)) {
      const [px,py]=point(id)
      place(btn,px,py)
    }
    positionPawns()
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
      px+=(used[city]-(offsets[city]+1)/2)*31*unit
      if (busy?.to && cities[busy.to] && busy.total) {
        const stops=[city,...(busy.route||[busy.to])]
        const progress=clamp(1-busy.left/busy.total,0,.99999)*(stops.length-1)
        const segment=Math.floor(progress)
        const points=voyage(stops[segment],stops[segment+1])
        const lengths=points.slice(1).map(([u,v],i)=>Math.hypot(u-points[i][0],v-points[i][1]))
        let left=(progress-segment)*lengths.reduce((a,b)=>a+b,0),j=0
        while(j<lengths.length-1&&left>lengths[j])left-=lengths[j++]
        const t=left/(lengths[j]||1)
        px=x+repeat(points[j][0]*(1-t)+points[j+1][0]*t-x,360*scale)
        py=points[j][1]*(1-t)+points[j+1][1]*t
      }
      pawn.dataset.moving=busy?'yes':''
      place(pawn,px,py)
    })
  }
  function refresh(s,me,selected,select){
    weather(s,remaining(s))
    const target=s.players[me]?.busy?.to||selected
    const repaint=target!==view.target||!view.s||view.city!==s.players[me]?.city
    Object.assign(view,{s,me,select,city:s.players[me]?.city})
    if(repaint){
      view.target=target
      const stops=[view.city,...path(view.city,target)]
      view.route=new Set(stops.slice(1).map((id,i)=>[stops[i],id].sort().join('/')))
    }
    const goals=destinations(s,me),support=supportEvent(s,me),lead=caseLead(s,me)
    for(const [id,btn] of Object.entries(pins)){
      const site=s.sites[id]||{}
      const danger=site.enemy>0||site.gate
      const freight=s.shipment&&[s.shipment.from,'mumbai'].includes(id)
      const target=goals.includes(id)||freight
      const className='ea-pin'+(selected===id?' is-picked':'')+(view.city===id?' is-here':'')+(danger?' is-hot':'')+(target?' is-goal'+(s.awake?' awakened':''):'')

      const supply=s.live&&s.caches.find(c=>c.city===id)

      const hurt=s.players.filter(q=>q.city===id&&(!q.hp||!q.san)&&needsCare(s.players[me],q))
      const care=hurt.length?'<span class="carePin urgent"><img alt="" src="./gearCare.webp">'+hurt.length+'</span>':''
      const event=support?.city===id?support:null
      const badge=(id,n='')=>'<img alt="" src="./'+id+'.webp">'+n
      const star='<img class="goalStar" alt="" src="./target.webp">'
      const post=target&&postStatus(s,id)
      const field=lead?.open&&lead.city===id?lead:null
      const extra=event?badge('gearShield'):field||post&&id==='boston'?badge('gearLens'):post&&id==='london'?badge('gearShield'):
        freight?badge('gearCrate',Math.ceil(s.shipment.left)):''
      const bubble=target?'<span class="signalPin'+(event?' relayPin'+(s.awake?' warning':''):'')+'">'+star+extra+'</span>':''
      const warning=s.threat?.city===id?s.threat:null
      const left=threatRemaining(s)
      const stat=[post,warning?left+' 小时后 · '+warning.effect:'',field?.label,event?'支援 · '+event.label+' · '+event.effect:'',care?'待救助 '+hurt.length:'',freight?'祭品在途 · '+Math.ceil(s.shipment.left)+' 时':'',supply?'补给 '+Math.ceil(supply.left)+'时':'',site.gate?'门':'',site.enemy>0?'敌 '+site.enemy:'',target?'目标':''].filter(Boolean).join(' · ')
      const threat=warning?'<span class="signalPin danger threatPin omen'+(left<=8?' imminent':'')+'">'+(site.gate?badge('gearGate'):'')+badge('enemy',site.enemy)+badge('gearBell',left)+'</span>':
        danger?'<span class="signalPin danger threatPin">'+(site.gate?badge('gearGate'):'')+(site.enemy?badge('enemy',site.enemy):'')+'</span>':''
      const showSupply=supply&&!(care&&bubble&&threat)
      const supplyBubble=showSupply?'<span class="signalPin supplyPin">'+badge('gearCrate',Math.ceil(supply.left))+'</span>':''
      const badges=id==='london'&&target?supplyBubble+care+threat+bubble:care+threat+bubble+supplyBubble
      for(const pin of btn.copies||[btn]){
        if(pin.className!==className)pin.className=className
        pin.dataset.supply=showSupply?'yes':''
        if(pin.dataset.status!==stat||pin.dataset.alert!==String(!!s.awake)){
          pin.dataset.alert=String(!!s.awake)
          pin.dataset.status=stat
          pin.dataset.tip=cities[id].name+(stat?' · '+stat:'')
          pin.setAttribute('aria-label',pin.dataset.tip)
          pin.lastChild.innerHTML=badges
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
    if(repaint||!tokens.querySelector('[data-pawn]')?.copies)resize()
    else positionPawns()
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

export function renderMap(container,state,meIndex,selectedCityId,onCityClick) {
  if(!views.has(container)||!container.querySelector('.ea-tokens'))views.set(container,init(container))
  views.get(container).refresh(state,meIndex,selectedCityId,onCityClick)
}

export function focusCity(container,id) {
  views.get(container)?.focus(id)
}
