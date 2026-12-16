import {spawnSync} from 'node:child_process'
import {existsSync,writeFileSync} from 'node:fs'
function run(cmd,...args){
 const r=spawnSync(cmd,args,{encoding:'utf8'})
 if(r.error)throw Error(`Установите ${cmd} и проверьте PATH`)
 if(r.status!==0)throw Error(r.stderr||r.stdout||`${cmd} завершился с ошибкой`)
 return r.stdout.trim()
}
const git=(...args)=>run('git',...args),gh=(...args)=>run('gh',...args)
try{
 git('--version');gh('--version')
 try{gh('auth','status','--hostname','github.com')}catch{throw Error('Выполните gh auth login и повторите npm run deploy')}
 const user=JSON.parse(gh('api','user'))
 if(!existsSync('.git'))git('init','-b','main')
 for(const [k,v] of [['user.name',user.login],['user.email',`${user.id}+${user.login}@users.noreply.github.com`]]){
   try{git('config','--get',k)}catch{git('config','--local',k,v)}
 }
 const branch=git('branch','--show-current')
 if(!branch)throw Error('Выберите ветку исходников')
 const build=spawnSync(process.execPath,[process.env.npm_execpath,'run','build'],{stdio:'inherit'})
 if(build.status!==0)throw Error('Ошибка сборки')
 writeFileSync('dist/.nojekyll','')
 git('add','--','src','public','index.html','package.json','package-lock.json','tsconfig.json','vite.config.ts','cache.mjs','deploy.mjs','deploy.ps1','deploy.sh','.gitignore','README.md','LICENSE','.github')
 if(git('diff','--cached','--name-only'))git('commit','-m','Update food diary')
 if(!git('remote').split('\n').includes('origin')){
   const name=user.login+'/food-diary'
   let exists=false
   try{gh('repo','view',name,'--json','name');exists=true}catch{}
   if(exists)git('remote','add','origin',`https://github.com/${name}.git`)
   else gh('repo','create',name,'--public','--source=.','--remote=origin')
 }
 const repo=gh('repo','view','--json','nameWithOwner','--jq','.nameWithOwner')
 const remote=(...args)=>git('-c','credential.https://github.com.helper=!gh auth git-credential',...args)
 remote('push','-u','origin',branch)
 const pages=`repos/${repo}/pages`
 let method='PUT'
 try{gh('api',pages)}catch{method='POST'}
 gh('api',pages,'-X',method,'-f','build_type=workflow')
 console.log('Исходники отправлены. GitHub Actions соберёт и опубликует сайт.')
 console.log('Прогресс: https://github.com/'+repo+'/actions')
 console.log('Адрес сайта',gh('api',pages,'--jq','.html_url'))
}catch(e){console.error(e.message);process.exitCode=1}
