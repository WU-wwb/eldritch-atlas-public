import {experimental} from './src/edition.js'
import fs from 'node:fs'
import path from 'node:path'
import {defineConfig, loadEnv} from 'vite'

const IDENTIFIER = /^[A-Za-z0-9_-]{1,100}$/
const ROOM_POLICIES = new Set(['invite-or-public','public','invite-only','drop-in'])

function httpsOrigin(name, value){
  let url
  try{url=new URL(value)}
  catch{throw new Error(`${name} 必须是有效的 https 地址`)}
  if(url.protocol!=='https:'||url.username||url.password||url.pathname!=='/'||url.search||url.hash)
    throw new Error(`${name} 必须是不含凭据、路径、查询或片段的 https 源，例如 https://game.example.com`)
  return url.origin
}

function publicManifest(env, outDir, publicDir){
  return {
    name:'atlas-public-manifest',
    apply:'build',
    closeBundle(){
      let manifest={version:1}
      const serverUrl=(env.ATLAS_MULTIPLAYER_SERVER_URL||'').trim()
      if(serverUrl){
        const local=JSON.parse(fs.readFileSync(path.join(publicDir,'manifest.json'),'utf8'))
        const gameId=(env.ATLAS_GAME_ID||local.multiplayer.gameId).trim()
        const deploymentId=(env.ATLAS_DEPLOYMENT_ID||local.multiplayer.deploymentId).trim()
        const roomPolicy=(env.ATLAS_ROOM_POLICY||local.multiplayer.roomPolicy).trim()
        if(!IDENTIFIER.test(gameId))throw new Error('ATLAS_GAME_ID 只能包含字母、数字、下划线和连字符')
        if(!IDENTIFIER.test(deploymentId))throw new Error('ATLAS_DEPLOYMENT_ID 只能包含字母、数字、下划线和连字符')
        if(!ROOM_POLICIES.has(roomPolicy))throw new Error('ATLAS_ROOM_POLICY 必须是 invite-or-public、public、invite-only 或 drop-in')
        const origin=httpsOrigin('ATLAS_MULTIPLAYER_SERVER_URL',serverUrl)
        manifest.multiplayer={...local.multiplayer,gameId,deploymentId,roomPolicy,serverUrl:origin}
        const cloudUrl=(env.ATLAS_CLOUD_SERVER_URL||'').trim()
        if(cloudUrl){
          const cloudOrigin=httpsOrigin('ATLAS_CLOUD_SERVER_URL',cloudUrl)
          manifest.cloud={serverUrl:cloudOrigin+'/',gameId}
        }
        const issuer=(env.ATLAS_ACCOUNT_ISSUER||'').trim()
        if(issuer)manifest.account={issuer:httpsOrigin('ATLAS_ACCOUNT_ISSUER',issuer)}
      }
      fs.mkdirSync(outDir,{recursive:true})
      fs.writeFileSync(path.join(outDir,'manifest.json'),JSON.stringify(manifest,null,2)+'\n')
      console.log(serverUrl
        ? `[atlas-public] 联机服务：${manifest.multiplayer.serverUrl}`
        : '[atlas-public] 未配置联机服务：公开构建将只显示单人练习')
    }
  }
}

export default defineConfig(({mode,command})=>{
  if(experimental && command==='build' && (mode==='public'||mode==='ohmygame'))throw new Error('远征开发版仅供内部试玩，请从 main 构建发行版')
  const env={...loadEnv(mode,process.cwd(),''),...process.env}
  const publicBuild=mode==='public'&&command==='build'
  return {
    base:'./',
    plugins:publicBuild?[publicManifest(env,'dist',path.resolve('public'))]:[]
  }
})
