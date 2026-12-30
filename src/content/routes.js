// Map coordinates for transfer stops. Only endpoints are playable cities.
export const corridors={
 'sf-boston':['铁路 · 芝加哥',[-120,39],[-112,41],[-88,42],[-79,43]],
 'sf-hawaii':['邮轮',[-141,34]],
 'sf-lima':['外海直航 · 卡亚俄',[-124,34],[-122,21],[-113,6],[-99,-5],[-86,-11]],
 'boston-london':['邮轮 · 英吉利海峡',[-43,51],[-10,48],[-5,49],[1,51]],
 'boston-rio':['邮轮 · 伯南布哥',[-50,28],[-35,12],[-30,-2],[-32,-9],[-32,-15],[-36,-22]],
 'lima-rio':['海运 · 巴拿马运河',[-81.9,-5],[-81.8,3],[-79.5,8.8],[-80,9.5],[-75,15],[-58,11],[-47,4],[-36,-1],[-33,-8],[-36,-16],[-40,-21]],
 'rio-cape':['南大西洋航线',[-13,-37]],
 'london-cairo':['海陆联运 · 塞得港',[1,51],[-5,49],[-11,43],[-10,36],[-5.5,36],[5,38],[11,38],[15,36],[27,33],[32,31]],
 'london-cape':['直航 · 西非外海',[1,51],[-6,49],[-18,41],[-28,22],[-26,8],[-12,-14],[3,-26],[16,-32]],
 'cairo-cape':['海陆联运 · 苏伊士、亚丁',[32.5,30],[34,27],[39,19],[43.3,12.5],[51,13],[53,10],[51,2],[43,-10],[41,-16],[37,-24],[33,-30],[27,-35],[20,-36]],
 'cairo-mumbai':['海陆联运 · 苏伊士、亚丁',[32.5,30],[34,27],[39,19],[43.3,12.5],[51,13],[59,16]],
 'cape-mumbai':['邮轮 · 德班',[20,-36],[27,-35],[31.5,-30],[42,-28],[50,-27],[60,-10]],
 'mumbai-shanghai':['邮轮 · 科伦坡、新加坡',[74,12],[77,6],[81,5],[94,7],[98,5],[101,2.5],[104,1],[109,6],[116,17],[119,23],[122,27],[122.5,30]],
 'shanghai-tokyo':['轮船 · 横滨',[123,31],[129,30],[133,32],[139,34]],
 'shanghai-sydney':['轮船 · 南洋群岛',[124,30],[126,25],[130,10],[143,2],[153,-2],[156,-7],[154,-23],[153,-32]],
 'mumbai-sydney':['邮轮 · 科伦坡、澳洲南岸',[74,12],[77,6],[81,5],[89,-6],[107,-33],[114,-36],[133,-38],[145,-39.5],[150,-39],[152,-36]],
 'tokyo-hawaii':['邮轮 · 横滨',[159,39],[-177,34]],
 'sydney-hawaii':['邮轮 · 苏瓦',[165,-23],[178,-18],[-163,5]],
 'mexico-sf':['铁路 · 美墨边境',[-103,25],[-106,32],[-118,34]],
 'mexico-boston':['铁路 · 拉雷多、圣路易斯',[-99,27],[-90,39],[-80,41]],
 'mexico-lima':['沿岸换乘 · 阿卡普尔科',[-100,16],[-92,11],[-88,6],[-85,-2],[-83.5,-8]],
 'dakar-rio':['邮轮 · 伯南布哥',[-21,4],[-29,-9],[-29,-17],[-34,-24]],
 'dakar-london':['邮轮 · 西非海岸',[-19,27],[-14,42],[-6,49],[1,51]],
 'dakar-cape':['邮轮 · 西非海岸',[-18,6],[4,-4],[10,-19],[15,-32]],
 'omsk-london':['铁路及渡轮 · 莫斯科、柏林',[61,56],[38,56],[24,52],[13,52],[3,51]],
 'omsk-shanghai':['海陆联运 · 哈尔滨、大连',[90,56],[104,52],[108,51],[114,52],[117,49],[127,46],[122,39],[122,36],[124,33],[122.5,31.5]]
}
export const links=Object.keys(corridors).map(k=>k.split('-'))
export function corridor(a,b){
 const direct=corridors[a+'-'+b]
 if(direct)return direct
 const [name,...points]=corridors[b+'-'+a]
 return [name,...points.reverse()]
}

// Fixed chart proportions keep routing independent of screen size and zoom.
// Wrap the date line just as the map does. Units are hundredths of a chart degree.
export function chartLength(cities,a,b){
 const point=id=>[cities[id].lon,cities[id].lat]
 const points=[point(a),...corridor(a,b).slice(1),point(b)]
 let length=0
 for(let i=1;i<points.length;i++){
   const dx=Math.abs(points[i][0]-points[i-1][0])
   length+=Math.hypot(Math.min(dx,360-dx),1.2*(points[i][1]-points[i-1][1]))
 }
 return Math.round(length*100)
}
