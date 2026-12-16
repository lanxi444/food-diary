import {defaults,type Day,type Dish,type Plan,type Settings,type Template} from './data'

const legacyKey='diary:'+location.pathname.replace(/index.html$/,'')
export const dbKey='food-diary:v1'
export const aiKey=dbKey+':ai'
export type Db={profile:Settings,days:Record<string,Day>,history:Dish[],templates:Template[],plan:Plan|null,ready:boolean}
const aiFields=['url','key','text','vision'] as const
const read=(k:string)=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}}

// AI settings live under their own stable key so they survive layout changes and always stay in sync with the profile.
export function loadAI():Partial<Settings>{
 const saved=read(aiKey),out:Partial<Settings>={}
 if(saved&&typeof saved==='object')for(const k of aiFields)if(typeof saved[k]==='string')out[k]=saved[k]
 return out
}
export function saveAI(profile:Settings){
 try{localStorage.setItem(aiKey,JSON.stringify(Object.fromEntries(aiFields.map(k=>[k,profile[k]]))))}catch{}
}
export function loadDb():Db{
 const raw=read(dbKey)||read(legacyKey)
 const db:Db=raw&&typeof raw==='object'?{profile:{...defaults,...raw.profile},days:raw.days||{},history:Array.isArray(raw.history)?raw.history:[],templates:Array.isArray(raw.templates)?raw.templates:[],plan:raw.plan&&Array.isArray(raw.plan.days)?raw.plan:null,ready:!!raw.ready}:{profile:{...defaults},days:{},history:[],templates:[],plan:null,ready:false}
 db.profile={...db.profile,...loadAI()}
 return db
}
export function saveDb(db:Db){
 localStorage.setItem(dbKey,JSON.stringify(db))
 saveAI(db.profile)
}
export function downloadBackup(db:Db){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'}))
 a.href=url;a.download=`food-diary-${new Date().toLocaleDateString('sv-SE')}.json`;a.click()
 setTimeout(()=>URL.revokeObjectURL(url),1000)
}
export async function readBackup(file:File):Promise<Db>{
 let raw:unknown
 try{raw=JSON.parse(await file.text())}catch{throw Error('Не удалось прочитать файл: это не JSON')}
 const r=raw as Partial<Db>
 if(!r||typeof r!=='object'||!r.profile||typeof r.profile!=='object'||Array.isArray(r.profile)||!r.days||typeof r.days!=='object'||Array.isArray(r.days))throw Error('Файл не похож на резервную копию дневника')
 const db:Db={profile:{...defaults,...r.profile},days:r.days,history:Array.isArray(r.history)?r.history:[],templates:Array.isArray(r.templates)?r.templates:[],plan:r.plan&&Array.isArray(r.plan.days)?r.plan:null,ready:true}
 saveDb(db)
 return db
}
