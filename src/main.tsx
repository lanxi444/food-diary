import {useState,useRef,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {ask,total,blank,labels,nutrients,type Dish,type Day} from './data'
import {Review} from './Review'
import {Profile} from './Profile'
import './style.css'
import {Cards,Loading,Meter,mealNow} from './Cards'
import type {Option} from './data'
import './motion.css'
import {useAppearance} from './Appearance'
import {loadDb,saveDb,type Db} from './storage'
import {Theme,Panel,Btn,type Look} from './ui'
const meals=['Завтрак','Обед','Ужин','Перекус']
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
const key='food-diary:v1'
const initial:Db=loadDb()
const id=(d:Date)=>d.toLocaleDateString('sv-SE')
function App(){
 const [db,store]=useState(initial),[s,set]=useState(db.profile),[settings,configure]=useState(!db.ready)
 const [date,pick]=useState(new Date()),[mode,show]=useState(''),[meal,choose]=useState(0),[index,edit]=useState(-1)
 const [dish,review]=useState<Dish>({dish_name:'',items:[blank],confidence_note:''}),[text,write]=useState(''),[busy,wait]=useState(false),[error,fail]=useState('')
 const dialog=useRef<HTMLDialogElement>(null),request=useRef(0)
 useEffect(()=>{if(mode){dialog.current?.showModal();dialog.current?.scrollTo(0,0)}else dialog.current?.close()},[mode])
 const day=db.days[id(date)]||{food:[],water:0},items=day.food.flatMap(d=>d.items),eaten=total(items,'kcal')
 function shift(n:number){const d=new Date(date);d.setDate(date.getDate()+n);return d}
 const [options,setOptions]=useState<Option[]>([])
 const [closing,exit]=useState(false)
 function finish(){exit(false);wait(false);fail('');show('');write('');edit(-1);setOptions([])}
 function close(){
   request.current++
   if(dialog.current?.open&&appearance.look.motion==='full'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)exit(true)
   else finish()
 }
 function commit(next:Db){try{saveDb(next);store(next);close();configure(false)}catch{alert('Не удалось сохранить. Проверьте свободное место в браузере.')}}
 function update(patch:Partial<Day>,history=db.history){commit({...db,history,days:{...db.days,[id(date)]:{...day,...patch}}})}
 function save(){const d={...dish,items:dish.items.map(i=>({...i,name:i.name.trim()||dish.dish_name})),meal};const food=day.food.slice();food[index<0?food.length:index]=d;update({food},[d,...db.history.filter(x=>x.dish_name!==d.dish_name)])}
 function open(d:Dish,i=-1){review(d);edit(i);show('review')}
 async function ai(prompt:string,file?:File,advice=false){
   const token=++request.current
   wait(true);fail('');dialog.current?.scrollTo(0,0)
   try{
     const result=await ask(s,prompt,file,advice)
     if(token===request.current){if(Array.isArray(result))setOptions(result);else open(result,index)}
   }catch(e){if(token===request.current)fail(e instanceof TypeError?'Нет связи с API. Проверьте интернет, адрес и CORS.':String(e).replace('Error: ',''))}
   finally{if(token===request.current)wait(false)}
 }
 function suggest(){show('advice');ai(`Подбор блюд. Время ${new Date().toLocaleTimeString()}. Остаток: ${nutrients.map(k=>labels[k]+' '+(s[k]-total(items,k)).toFixed(1))}. Люблю: ${s.likes}. Исключить: ${s.avoid}`,undefined,true)}
 const appearance=useAppearance(key+':appearance',db.profile.theme)
 const style=db.ready?appearance.look.theme:s.theme
 const theme:Look=style==='ios'?'ios':style==='md'?'md':ios?'ios':'md'
 return <Theme value={theme}><div className={theme}>{theme==='ios'&&<div className="ios-wall" aria-hidden="true"><i/><i/><i/><i/></div>}<main>{settings?<><Profile appearance={appearance} s={s} set={set} first={!db.ready} done={()=>{if(!db.ready)appearance.change({theme:s.theme});commit({...db,profile:{...s,theme:style},ready:true})}}/>{db.ready&&<Btn onClick={()=>{set(db.profile);configure(false)}}>Отмена</Btn>}</>:<>
 <header className="row"><h1>Дневник питания</h1><Btn aria-label="Настройки" className="w-10 !px-0" onClick={()=>{configure(true);window.scrollTo(0,0)}}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.5"/><circle cx="15" cy="17" r="2.5"/></svg></Btn></header>
 <div><div className="row"><Btn size="md" aria-label="Предыдущая неделя" className="w-10 !px-0 text-xl" onClick={()=>pick(shift(-7))}>‹</Btn><Btn size="md" onClick={()=>pick(new Date())}>{id(date)===id(new Date())?'Сегодня, ':''}{date.toLocaleDateString('ru',{day:'numeric',month:'long'})}</Btn><Btn size="md" aria-label="Следующая неделя" className="w-10 !px-0 text-xl" onClick={()=>pick(shift(7))}>›</Btn></div>
 <nav className="grid grid-cols-7 gap-1"><i style={{transform:`translateX(${(date.getDay()+6)%7*100}%)`}}/>{['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map((v,i)=>{const d=shift(i-(date.getDay()+6)%7);return <button key={v} aria-pressed={id(d)===id(date)} onClick={()=>pick(d)}>{v}<br/><b>{d.getDate()}</b></button>})}</nav></div>
 <Panel className="summary"><div className="row pop" key={eaten}><div><span>Осталось из {s.kcal}</span><h3>{Math.round(s.kcal-eaten)} <small>ккал</small></h3></div><div className="text-right">Всего съедено<br/><b>{eaten} ккал</b></div></div><Meter label="Калории" max={s.kcal} value={eaten}/>
 <div className="grid grid-cols-2 gap-5 my-2">{nutrients.slice(1).map(k=><div key={k}><b>{labels[k].split(',')[0]}</b><p key={total(items,k)} className="pop">{total(items,k)} / {s[k]} г</p><Meter label={labels[k]} max={s[k]} value={total(items,k)}/></div>)}</div>
 <div className="row water"><div className="grow"><b>Вода</b> <span key={day.water} className="pop inline-block">{day.water/1000} / {s.water} л</span><Meter label="Вода" max={s.water*1000} value={day.water}/></div><Btn size="md" aria-label="Убрать 250 мл" className="w-10 !px-0 text-lg" disabled={!day.water} onClick={()=>update({water:day.water-250})}>−</Btn><Btn size="md" onClick={()=>update({water:day.water+250})}>+ 250 мл</Btn></div></Panel>
 <Btn variant="primary" size="xl" className="w-full" onClick={suggest}>Что съесть сейчас?</Btn>
 {meals.map((m,j)=><Panel key={m}><div className="row"><h2>{m}</h2><Btn size="md" onClick={()=>{choose(j);show('add')}}>+ Добавить</Btn></div>{day.food.map((d,i)=>d.meal===j&&<button className="row entry" key={i} onClick={()=>{choose(j);open(d,i)}}><span>{d.dish_name}<p>{total(d.items,'grams')} г</p></span><b>{total(d.items,'kcal')} ккал</b></button>)}</Panel>)}
 </>}</main>
 <dialog ref={dialog} className={closing?'closing':''} onAnimationEnd={e=>{if(closing&&e.animationName==='sheetOut')finish()}} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===dialog.current)close()}}><div className="sheet"><div className="row"><b>{mode==='advice'?'Что съесть сейчас?':meals[meal]}</b><button onClick={close}>Закрыть</button></div>
 {busy&&<Loading/>}{error&&<><p role="alert">{error}</p>{mode==='advice'&&<button onClick={suggest}>Попробовать снова</button>}</>}
 <fieldset disabled={busy||closing} style={busy?{display:'none'}:undefined}>
 {mode==='add'&&<>{['Сделать фото еды','Выбрать из галереи','Сфотографировать состав'].map((v,i)=><label className="file" key={v}>{v}<input type="file" accept="image/*" capture={i===1?undefined:'environment'} onChange={e=>{const file=e.target.files?.[0];if(file)ai(i===2?'Распознай таблицу КБЖУ и состав упаковки. Используй порцию 100 г, состав укажи в confidence_note.':'Оцени порцию блюда по фото',file);e.target.value=''}}/></label>)}<button onClick={()=>{fail('');show('text')}}>Описать текстом для ИИ</button><button onClick={()=>{fail('');show('history')}}>Из истории</button><button onClick={()=>{fail('');open({dish_name:'',items:[blank],confidence_note:''})}}>Создать самостоятельно</button></>}
 {mode==='text'&&<><textarea placeholder="Тарелка борща со сметаной и кусок хлеба" value={text} onChange={e=>write(e.target.value)}/><button className="primary" disabled={!text.trim()} onClick={()=>ai('Анализ еды: '+text)}>Рассчитать</button></>}
 {mode==='history'&&(db.history.length?db.history.map(d=><button key={d.dish_name} onClick={()=>open(d)}>{d.dish_name} · {total(d.items,'kcal')} ккал</button>):<p>Здесь появятся сохранённые блюда.</p>)}
 {mode==='review'&&<Review d={dish} set={review} meal={meals[meal]} save={save} remove={index<0?undefined:()=>update({food:day.food.filter((_,i)=>i!==index)})} refine={note=>ai(`Пересчитай блюдо ${JSON.stringify(dish)}. Уточнение: ${note}`)}/>}
 {mode==='advice'&&<Cards options={options} select={o=>{choose(mealNow());open({dish_name:o.dish_name,items:o.items,confidence_note:''})}}/>}
 </fieldset></div></dialog></div></Theme>
}
createRoot(document.getElementById('root')!).render(<App/>)
if('serviceWorker' in navigator&&location.protocol!=='file:'&&import.meta.env.PROD)navigator.serviceWorker.register('./sw.js')
