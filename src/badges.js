export function warningLevel(hours){
  return hours<=4?'critical':hours<=8?'soon':'normal'
}

export function timerText(hours){
  return String(Math.ceil(hours)).padStart(2,'0')
}

export function badge(icon,value=''){
  const warning=icon==='gearBell'
  const timer=warning||icon==='gearCrate'
  const level=warning?' data-warning="'+warningLevel(value)+'"':''
  const label=value===''?'':timer
    ?'<span class="timePlate"><span class="timerCount">'+timerText(value)+'</span><small>h</small></span>'
    :'<span class="signalCount">'+value+'</span>'
  return '<span class="atlasBadge"'+level+'><img alt="" src="./'+icon+'.webp">'+label+'</span>'
}
