export type RemindersConfig={enabled:boolean,breakfast:string,lunch:string,dinner:string,water:boolean,waterEvery:number}
const key='food-diary:v1:reminders',firedKey=key+':fired'
export const remindersDefault:RemindersConfig={enabled:false,breakfast:'09:00',lunch:'13:00',dinner:'19:00',water:false,waterEvery:120}
export function loadReminders():RemindersConfig{
 try{return {...remindersDefault,...JSON.parse(localStorage.getItem(key)||'{}')}}catch{return {...remindersDefault}}
}
export function saveReminders(c:RemindersConfig){localStorage.setItem(key,JSON.stringify(c))}
export function remindersSupported(){return typeof window!=='undefined'&&'Notification' in window}
export function notificationPermission():NotificationPermission|'unsupported'{return remindersSupported()?Notification.permission:'unsupported'}
export async function requestNotifications(){if(!remindersSupported())return 'unsupported';try{return await Notification.requestPermission()}catch{return 'denied'}}
const MEALS:[string,string,string][]=[['breakfast','Пора завтракать','Запишите завтрак в дневник питания'],['lunch','Время обеда','Не забудьте записать обед'],['dinner','Пора ужинать','Запишите ужин в дневник питания']]
export function startReminders(inApp:(title:string,body:string)=>void){
 const tick=()=>{
  const c=loadReminders();if(!c.enabled)return
  const now=new Date(),hm=now.toTimeString().slice(0,5),today=now.toLocaleDateString('sv-SE')
  let fired:Record<string,string>={}
  try{fired=JSON.parse(localStorage.getItem(firedKey)||'{}')}catch{}
  const notify=(id:string,title:string,body:string)=>{
   if(fired[id]===today)return
   fired[id]=today
   try{localStorage.setItem(firedKey,JSON.stringify(fired))}catch{}
   if(remindersSupported()&&Notification.permission==='granted'){
    try{const n=new Notification(title,{body,tag:id,icon:'./192.png'});n.onclick=()=>{window.focus();n.close()};return}catch{}
   }
   inApp(title,body)
  }
  if(hm===c.breakfast)notify('breakfast',MEALS[0][1],MEALS[0][2])
  if(hm===c.lunch)notify('lunch',MEALS[1][1],MEALS[1][2])
  if(hm===c.dinner)notify('dinner',MEALS[2][1],MEALS[2][2])
  if(c.water){
   const start=9*60,end=21*60,step=Math.max(30,c.waterEvery),m=now.getHours()*60+now.getMinutes()
   if(m>=start&&m<=end&&(m-start)%step===0)notify('water-'+(m-start)+'-'+step,'Пора выпить воды','Стакан воды — и дальше по делам')
  }
 }
 const timer=window.setInterval(tick,20000)
 tick()
 return ()=>window.clearInterval(timer)
}
