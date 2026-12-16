import {useState} from 'react'
import {loadReminders,saveReminders,remindersSupported,notificationPermission,requestNotifications,type RemindersConfig} from './reminders'
import {Btn,useLook} from './ui'
import {Switch} from './components/liquid-glass/controls/Switch'

export function RemindersPanel(){
 const ios=useLook()==='ios'
 const [c,setC]=useState<RemindersConfig>(loadReminders)
 const [perm,setPerm]=useState(notificationPermission())
 const update=(patch:Partial<RemindersConfig>)=>{const next={...c,...patch};setC(next);saveReminders(next)}
 const ask=async()=>{setPerm(await requestNotifications())}
 const toggle=(onChange:((v:boolean)=>void),checked:boolean,label:string)=>ios
  ?<Switch label={label} checked={checked} onChange={onChange} color="#195740"/>
  :<label className="row"><span>{label}</span><input type="checkbox" checked={checked} onChange={e=>onChange(e.target.checked)} style={{width:24,height:24}}/></label>
 const time=(k:'breakfast'|'lunch'|'dinner',title:string)=><label>{title}<input type="time" value={c[k]} onChange={e=>update({[k]:e.target.value})}/></label>
 return <div className="flex flex-col gap-3">
  <p>Уведомления работают, пока приложение открыто или живёт в фоне. Полностью закрытую вкладку телефон разбудить не сможет.</p>
  {toggle(v=>update({enabled:v}),c.enabled,'Включить напоминания')}
  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
   {time('breakfast','Завтрак')}{time('lunch','Обед')}{time('dinner','Ужин')}
  </div>
  {toggle(v=>update({water:v}),c.water,'Напоминать про воду')}
  {c.water&&<label>Интервал воды<select value={c.waterEvery} onChange={e=>update({waterEvery:Number(e.target.value)})}><option value={60}>Каждый час</option><option value={90}>Каждые 1,5 часа</option><option value={120}>Каждые 2 часа</option><option value={180}>Каждые 3 часа</option></select></label>}
  {remindersSupported()
   ?perm==='granted'?<p>Системные уведомления разрешены.</p>:perm==='denied'?<p>Уведомления запрещены в настройках браузера — показываю внутри приложения.</p>:<Btn onClick={()=>{void ask()}}>Разрешить уведомления</Btn>
   :<p>Браузер не поддерживает системные уведомления — показываю внутри приложения.</p>}
 </div>
}
