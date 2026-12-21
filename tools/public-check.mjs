import fs from 'node:fs'
import path from 'node:path'

const root=path.resolve('dist')
const errors=[]
const notes=[]
const fail=message=>errors.push(message)

if(!fs.existsSync(path.join(root,'index.html')))fail('缺少 dist/index.html，请先运行 npm run build:public')

const manifestPath=path.join(root,'manifest.json')
if(!fs.existsSync(manifestPath))fail('缺少 dist/manifest.json')
else{
  let manifest
  try{manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'))}
  catch{fail('dist/manifest.json 不是有效的 JSON')}
  if(manifest){
    if(manifest.version!==1)fail('dist/manifest.json 的 version 必须为 1')
    const raw=JSON.stringify(manifest)
    if(/127\.0\.0\.1|localhost|\[::1\]/.test(raw))fail('dist/manifest.json 仍包含本机回环地址，公开部署会连接失败')
    const urls=[manifest.multiplayer?.serverUrl,manifest.cloud?.serverUrl,manifest.account?.issuer].filter(Boolean)
    for(const url of urls){
      let parsed
      try{parsed=new URL(url)}
      catch{fail(`manifest 地址无效：${url}`);continue}
      if(parsed.protocol!=='https:')fail(`manifest 地址必须使用 https：${url}`)
    }
    if(manifest.multiplayer){
      if(manifest.multiplayer.gameId!==manifest.cloud?.gameId&&manifest.cloud)fail('multiplayer.gameId 与 cloud.gameId 不一致')
      notes.push(`联机服务：${manifest.multiplayer.serverUrl}（${manifest.multiplayer.roomPolicy}，${manifest.multiplayer.maxClients} 人）`)
    }else notes.push('未配置联机服务：公开构建仅提供单人练习')
    if(manifest.cloud)notes.push(`云存档/排行榜：${manifest.cloud.serverUrl}`)
    else notes.push('未配置云存档与排行榜：进度保存在浏览器本地')
  }
}

const index=fs.existsSync(path.join(root,'index.html'))?fs.readFileSync(path.join(root,'index.html'),'utf8'):''
if(/(?:src|href)="\/(?!\/)/.test(index))fail('dist/index.html 含根绝对路径资源，子路径托管会 404')

let files=0,total=0,largest={size:0,path:''}
const forbidden=[/\/Users\/[^/\s]+/,/\/home\/[^/\s]+/,/C:\\\\Users\\\\/i]
function walk(dir){
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
    const file=path.join(dir,entry.name)
    if(entry.isDirectory()){walk(file);continue}
    const stat=fs.statSync(file)
    files++;total+=stat.size
    if(stat.size>largest.size)largest={size:stat.size,path:path.relative(root,file)}
    if(/\.(?:html|css|js|json|txt|xml|svg)$/i.test(file)){
      const text=fs.readFileSync(file,'utf8')
      for(const pattern of forbidden){
        if(pattern.test(text))fail(`${path.relative(root,file)} 含本机绝对路径`)
      }
    }
  }
}
if(fs.existsSync(root))walk(root)

const MB=size=>(size/1024/1024).toFixed(1)
if(largest.size>25*1024*1024)fail(`${largest.path} 超过 25 MiB（Cloudflare Pages 单文件上限）`)
if(total>500*1024*1024)notes.push(`构建体积 ${MB(total)} MB 较大，建议发布前检查静态托管配额`)
if(total>1024*1024*1024-1)fail('构建体积超过 GitHub Pages 1 GB 限制')

for(const note of notes)console.log('· '+note)
console.log(`· 构建文件 ${files} 个，共 ${MB(total)} MB，最大文件 ${largest.path}（${MB(largest.size)} MB）`)
if(errors.length){
  console.error('\n公开构建检查未通过：')
  for(const error of errors)console.error('  - '+error)
  process.exit(1)
}
console.log('公开构建检查通过。')
