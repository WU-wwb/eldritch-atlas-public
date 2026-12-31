import {samples} from './foley.js'
import {badge} from './badges.js'
const guide=[
 ['target','核心目标','当前主线目标所在'],
 ['gearLens','调查','每城每个危机周期一次'],
 ['gearSurvey','考察','揭幕后终局前可做，对口属性更省时'],
 ['gearPost','协作','为终局检定加骰、供线索或零成功免扣理智'],
 ['gearShield','支援','终局布防或抵御冲击，可与同城协作并行'],
 ['gearGate','异界之门','未封的门会消耗末日刻度'],
 ['enemy','敌人','角标为韧性，轻点查看属性',3],
 ['gearCare','救助','角标为待救助人数',2],
 ['gearCrate','物资','剩余领取时间（小时）',24],
 ['gearBell','预警','剩余应对时间（小时）',8]
]
const button=(id,text,attr='')=>'<button data-ui="'+id+'" '+attr+'>'+text+'</button>'
const toggle=(id,state)=>button(id,state?'开':'关','class="toggle" aria-label="'+({auto:'余暇自动抵扣',fullscreen:'全屏显示',sound:'总静音'})[id]+'" aria-pressed="'+!!state+'"')
export function gameMenu({tab,online,muted,full,auto,track,levels,sample,role,city,portrait,when,difficulty}){
 const tabs=['本局','声音','手册'].map((title,i)=>button('menuTab','<span class="tabNum" aria-hidden="true">'+['Ⅰ','Ⅱ','Ⅲ'][i]+'</span>'+title,'data-index="'+i+'" aria-pressed="'+(tab===i)+'"')).join('')
 const row=(name,control)=>'<div class="pref"><b>'+name+'</b>'+control+'</div>'
 const slider=(key,label)=>row(label,'<input type="range" style="--fill:'+levels[key]+'%" aria-label="'+label+'" data-level="'+key+'" min="0" max="100" value="'+levels[key]+'"><output>'+levels[key]+'</output>')
 let panel
 if(tab===0){
   panel='<div class="session">'+portrait+'<div>'+role+'<small>'+city+'</small></div></div>'+
    (auto==null?'':row('余暇自动抵扣',toggle('auto',auto)))+
    row('全屏显示',toggle('fullscreen',full))+
    (online?row('调查小队',button('online','查看房间')):'<div class="pref">'+button('discard','放弃调查','class="abandon"')+button('saveBack','保存并返回标题')+'</div>')
 }else if(tab===1){
   panel=row('总静音',toggle('sound',muted))+'<fieldset '+(muted?'disabled':'')+'>'+
    slider('music','音乐音量')+row('探索乐曲','<div>'+[17,18].map(id=>button('option',id===17?'空城':'执念','data-key="track" data-value="'+id+'" aria-pressed="'+(track===id)+'"')).join('')+'</div>')+
    slider('effects','操作音效')+slider('ambience','场景短音')+
    row('场景试听','<div><select aria-label="试听场景" id="sceneSample">'+Object.entries(samples).map(([id,name])=>'<option value="'+id+'" '+(sample===id?'selected':'')+'>'+name+'</option>').join('')+'</select>'+button('listen','试听',levels.ambience?'':'disabled')+'</div>')+'</fieldset>'
 }else{
   panel='<div class="symbolGuide">'+guide.map(([icon,name,note,value])=>'<div>'+badge(icon,value)+'<div><b>'+name+'</b><small>'+note+'</small></div></div>').join('')+'</div>'
 }
 return '<div class="pauseHead"><h2>'+(online?'联机调查 · 计时中':'调查暂停')+'</h2><small><span id="menuClock">'+when+'</span>　·　'+difficulty+'</small>'+button('dismiss','×','aria-label="关闭"')+'</div>'+
 '<div class="menuTabs">'+tabs+'</div><div class="menuContent">'+panel+'</div><footer>'+(tab===2?button('readManual','完整调查手册'):'')+button('dismiss','继续调查','class="resume"')+'</footer>'
}
