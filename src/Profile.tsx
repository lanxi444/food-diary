import {useState} from 'react'
import {labels,nutrients,type Settings} from './data'
import {Appearance,type useAppearance} from './Appearance'
import {downloadBackup,loadDb,readBackup} from './storage'
import {Panel,Btn,Pick,useLook} from './ui'
import {GlassInput} from './components/liquid-glass/glass-input'
import {GlassSelect} from './components/liquid-glass/glass-select'
import {RemindersPanel} from './RemindersPanel'
export function Profile({s,set,first,done,appearance}:{s:Settings,set:(v:Settings)=>void,first:boolean,done:()=>void,appearance:ReturnType<typeof useAppearance>}){
 const [step,go]=useState(0)
 const ios=useLook()==='ios'
 function field(k:keyof Settings,title:string,choices?:Record<string,string>){
  const numeric=typeof s[k]==='number'
  const update=(x:string)=>set({...s,[k]:numeric?Number(x):x})
  if(ios){
   if(choices)return <GlassSelect key={k} label={title} className="w-full" options={Object.entries(choices).map(([value,label])=>({value,label}))} value={String(s[k])} onValueChange={v=>{if(v!==null)update(v)}}/>
   return <div key={k} className="flex flex-col gap-2"><span className="text-sm font-medium">{title}</span><GlassInput key={k} size="lg" className="w-full" type={numeric?'number':'text'} autoComplete="off" clearable={false} value={numeric&&!s[k]?'':String(s[k])} onValueChange={v=>update(v)}/></div>
  }
  return <label key={k}>{title}{choices?<select value={s[k]} onChange={e=>update(e.target.value)}>{Object.entries(choices).map(([v,t])=><option key={v} value={v}>{t}</option>)}</select>:<input type={numeric?'number':k==='key'?'password':'text'} autoComplete="off" step="any" min="0" value={numeric&&!s[k]?'':s[k]} onChange={e=>update(e.target.value)}/>}</label>
 }
 function calculate(){const kcal=Math.round((10*s.weight+6.25*s.height-5*s.age+(s.sex==='f'?-161:5))*Number(s.activity));set({...s,kcal,protein:Math.round(kcal*.05),fat:Math.round(kcal/30),carbs:Math.round(kcal/8),fiber:Math.round(kcal*.014),water:Math.round(s.weight*.3)/10})}
 const pages=[first?<Panel key="look"><h2>Внешний вид</h2>{field('theme','Оформление',{auto:'Автоопределение (iOS / Android)',ios:'Liquid Glass (iOS)',md:'Material 3 (Android)'})}<p>Дневник хранится в этом браузере. Для ручного ввода интернет не нужен.</p></Panel>:<Appearance key="look" {...appearance}/>,
 <Panel key="goals"><h2>Норма на день</h2><details><summary>Рассчитать по профилю</summary><div className="grid grid-cols-2 gap-3">{field('sex','Пол',{f:'Женский',m:'Мужской'})}{field('age','Возраст, лет')}{field('weight','Вес, кг')}{field('height','Рост, см')}</div>{field('activity','Активность',{'1.2':'Минимальная','1.375':'Лёгкая','1.55':'Средняя','1.725':'Высокая','1.9':'Очень высокая'})}<Btn size="md" disabled={s.age<18||s.height<100||s.weight<25} onClick={calculate}>Рассчитать для поддержания веса</Btn><p>Оценка для взрослых по формуле Миффлина — Сан Жеора.</p></details><div className="grid grid-cols-2 gap-3">{([...nutrients,'water'] as const).map(k=>field(k,labels[k]))}</div></Panel>,
 <Panel key="pref"><h2>Предпочтения</h2>{field('likes','Что люблю есть')}{field('avoid','Что не ем / аллергии / ограничения')}</Panel>,
 <Panel key="ai"><h2>Подключение ИИ</h2><p>Можно заполнить позже. Ключ хранится в браузере и отправляется с запросами на указанный адрес.</p>{field('url','Base URL')}{field('key','API-ключ')}{field('text','Модель текста и советов')}{field('vision','Модель для фото (vision)')}</Panel>,
 ...(!first?[<Panel key="reminders"><h2>Напоминания</h2><RemindersPanel/></Panel>,<Panel key="backup"><h2>Резервная копия</h2><p>Настройки ИИ и дневник хранятся только в этом браузере. Сохраните файл, чтобы перенести их на другое устройство или восстановить после очистки браузера.</p><div className="flex gap-3 flex-wrap"><Btn onClick={()=>downloadBackup(loadDb())}>Скачать копию</Btn><Pick accept="application/json,.json" onFile={async f=>{try{await readBackup(f);location.reload()}catch(err){alert(err instanceof Error?err.message:'Не удалось загрузить файл')}}}>Загрузить копию</Pick></div></Panel>]:[])]
 return <><h1>{first?`Настройка · ${step+1} из 4`:'Настройки'}</h1>{first?pages[step]:pages}<div className="flex gap-3">{first&&step>0&&<Btn onClick={()=>go(step-1)}>Назад</Btn>}<Btn variant="primary" className="grow" disabled={(!first||step===1)&&![...nutrients,'water' as const].every(k=>s[k]>0)} onClick={()=>first&&step<3?go(step+1):done()}>{first&&step<3?'Далее':'Сохранить'}</Btn></div></>
}
