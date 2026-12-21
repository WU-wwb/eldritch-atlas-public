// 判断当前部署是否提供联机服务：只有 manifest.json 声明了可用的 multiplayer 配置才显示联机入口。
export async function hasMultiplayer(){
  try{
    const response=await fetch(new URL('./manifest.json',document.baseURI),{cache:'no-store'})
    if(!response.ok)return false
    const manifest=await response.json()
    return !!(manifest?.multiplayer&&manifest.multiplayer.enabled===true&&typeof manifest.multiplayer.serverUrl==='string')
  }catch{
    return false
  }
}
