import {useState,useRef} from 'react'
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
import {Theme,Panel,Btn,Pick,type Look} from './ui'
import {GlassActionButton} from './components/liquid-glass/glass-action-button'
import {GlassButtonGroup,GlassButtonGroupItem} from './components/liquid-glass/glass-button-group'
import {GlassDialog,GlassDialogClose,GlassDialogContent,GlassDialogTitle} from './components/liquid-glass/glass-dialog'
import {GlassToaster,toast} from './components/liquid-glass/glass-toast'
import {GlassAccordion,GlassAccordionContent,GlassAccordionItem,GlassAccordionList,GlassAccordionTrigger} from './components/liquid-glass/glass-accordion'
import {GlassLens} from './components/liquid-glass/glass-lens'
const meals=['Завтрак','Обед','Ужин','Перекус']
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
const key='food-diary:v1'
const initial:Db=loadDb()
const id=(d:Date)=>d.toLocaleDateString('sv-SE')
function App(){
 const [db,store]=useState(initial),[s,set]=useState(db.profile),[settings,configure]=useState(!db.ready)
 const [date,pick]=useState(new Date()),[mode,show]=useState(''),[meal,choose]=useState(0),[index,edit]=useState(-1)
 const [dish,review]=useState<Dish>({dish_name:'',items:[blank],confidence_note:''}),[text,write]=useState(''),[busy,wait]=useState(false),[error,fail]=useState('')
 const request=useRef(0)
 const day=db.days[id(date)]||{food:[],water:0},items=day.food.flatMap(d=>d.items),eaten=total(items,'kcal')
 function shift(n:number){const d=new Date(date);d.setDate(date.getDate()+n);return d}
 const [options,setOptions]=useState<Option[]>([])
 function finish(){wait(false);fail('');show('');write('');edit(-1);setOptions([])}
 function close(){request.current++;finish()}
 function commit(next:Db){try{saveDb(next);store(next);close();configure(false)}catch{alert('Не удалось сохранить. Проверьте свободное место в браузере.')}}
 function update(patch:Partial<Day>,history=db.history){commit({...db,history,days:{...db.days,[id(date)]:{...day,...patch}}})}
 function save(){const d={...dish,items:dish.items.map(i=>({...i,name:i.name.trim()||dish.dish_name})),meal};const food=day.food.slice();food[index<0?food.length:index]=d;update({food},[d,...db.history.filter(x=>x.dish_name!==d.dish_name)]);toast.success('Сохранено в дневник',{description:d.dish_name})}
 function remove(){update({food:day.food.filter((_,i)=>i!==index)});toast.info('Блюдо удалено')}
 function open(d:Dish,i=-1){review(d);edit(i);show('review')}
 async function ai(prompt:string,file?:File,advice=false):Promise<boolean>{
   const token=++request.current
   wait(true);fail('')
   try{
     const result=await ask(s,prompt,file,advice)
     if(token===request.current){if(Array.isArray(result))setOptions(result);else open(result,index);return true}
     return false
   }catch(e){if(token===request.current)fail(e instanceof TypeError?'Нет связи с API. Проверьте интернет, адрес и CORS.':String(e).replace('Error: ',''))}
   finally{if(token===request.current)wait(false)}
   return false
 }
 // Returns a promise for GlassActionButton; throws so the button shows its error label, the message itself is in the dialog.
 async function suggest(){
   show('advice')
   const ok=await ai(`Подбор блюд. Время ${new Date().toLocaleTimeString()}. Остаток: ${nutrients.map(k=>labels[k]+' '+(s[k]-total(items,k)).toFixed(1))}. Люблю: ${s.likes}. Исключить: ${s.avoid}`,undefined,true)
   if(!ok)throw Error('suggest failed')
 }
 const appearance=useAppearance(key+':appearance',db.profile.theme)
 const style=db.ready?appearance.look.theme:s.theme
 const theme:Look=style==='ios'?'ios':style==='md'?'md':ios?'ios':'md'
 const dateLabel=<>{id(date)===id(new Date())?'Сегодня, ':''}{date.toLocaleDateString('ru',{day:'numeric',month:'long'})}</>
 const week=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map((v,i)=>({v,d:shift(i-(date.getDay()+6)%7)}))
 const pickFile=(i:number,file:File)=>ai(i===2?'Распознай таблицу КБЖУ и состав упаковки. Используй порцию 100 г, состав укажи в confidence_note.':'Оцени порцию блюда по фото',file)
 return <Theme value={theme}><div className={theme}>{theme==='ios'&&<div className="ios-wall" aria-hidden="true"><i/><i/><i/><i/></div>}<main>{settings?<><Profile appearance={appearance} s={s} set={set} first={!db.ready} done={()=>{if(!db.ready)appearance.change({theme:s.theme});commit({...db,profile:{...s,theme:style},ready:true});toast.success(firstSaved())}}/>{db.ready&&<Btn onClick={()=>{set(db.profile);configure(false)}}>Отмена</Btn>}</>:<>
 <Panel className="topbar"><h1>Дневник питания</h1><Btn aria-label="Настройки" className="w-10 !px-0" onClick={()=>{configure(true);window.scrollTo(0,0)}}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.5"/><circle cx="15" cy="17" r="2.5"/></svg></Btn></Panel>
 <div><div className="row date-row">{theme==='ios'?<GlassButtonGroup size="md" aria-label="Дата" className="datebar"><GlassButtonGroupItem aria-label="Предыдущая неделя" className="px-3 text-xl" onClick={()=>pick(shift(-7))}>‹</GlassButtonGroupItem><GlassButtonGroupItem onClick={()=>pick(new Date())}>{dateLabel}</GlassButtonGroupItem><GlassButtonGroupItem aria-label="Следующая неделя" className="px-3 text-xl" onClick={()=>pick(shift(7))}>›</GlassButtonGroupItem></GlassButtonGroup>:<><Btn size="md" aria-label="Предыдущая неделя" className="w-10 !px-0 text-xl" onClick={()=>pick(shift(-7))}>‹</Btn><Btn size="md" onClick={()=>pick(new Date())}>{dateLabel}</Btn><Btn size="md" aria-label="Следующая неделя" className="w-10 !px-0 text-xl" onClick={()=>pick(shift(7))}>›</Btn></>}</div>
 {theme==='ios'?<div role="radiogroup" aria-label="Дни недели" data-glass-host className="week-glass relative isolate grid grid-cols-7 gap-1 rounded-full bg-black/5 p-1 dark:bg-white/8"><GlassLens value={id(date)}/>{week.map(({v,d})=>{const active=id(d)===id(date);return <button key={v} type="button" role="radio" aria-checked={active} onClick={()=>pick(d)} className="relative inline-flex h-16 cursor-pointer flex-col items-center justify-center rounded-full font-semibold outline-none select-none focus-visible:ring-2 focus-visible:ring-[#3291FF]" style={{color:active?'var(--on)':'var(--ink)'}}>{active&&<span aria-hidden data-glass-highlight="" className="absolute inset-0 rounded-full bg-(--lens) [[data-glass-moving]_&]:opacity-0"/>}<span className="relative z-20 flex flex-col items-center leading-tight"><span className="text-[11px] font-medium opacity-80">{v}</span><b className="text-base font-bold">{d.getDate()}</b></span></button>})}</div>:<nav className="grid grid-cols-7 gap-1"><i style={{transform:`translateX(${(date.getDay()+6)%7*100}%)`}}/>{week.map(({v,d})=><button key={v} aria-pressed={id(d)===id(date)} onClick={()=>pick(d)}>{v}<br/><b>{d.getDate()}</b></button>)}</nav>}</div>
 <Panel className="summary" live={theme==='ios'}><div className="row pop" key={eaten}><div><span>Осталось из {s.kcal}</span><h3>{Math.round(s.kcal-eaten)} <small>ккал</small></h3></div><div className="text-right">Всего съедено<br/><b>{eaten} ккал</b></div></div><Meter label="Калории" max={s.kcal} value={eaten}/>
 <div className="grid grid-cols-2 gap-5 my-2">{nutrients.slice(1).map(k=><div key={k}><b>{labels[k].split(',')[0]}</b><p key={total(items,k)} className="pop">{total(items,k)} / {s[k]} г</p><Meter label={labels[k]} max={s[k]} value={total(items,k)}/></div>)}</div>
 <div className="row water"><div className="grow"><b>Вода</b> <span key={day.water} className="pop inline-block">{day.water/1000} / {s.water} л</span><Meter label="Вода" max={s.water*1000} value={day.water}/></div><Btn size="md" aria-label="Убрать 250 мл" className="w-10 !px-0 text-lg" disabled={!day.water} onClick={()=>update({water:day.water-250})}>−</Btn><Btn size="md" onClick={()=>update({water:day.water+250})}>+ 250 мл</Btn></div></Panel>
 {theme==='ios'?<div className="flex justify-center"><GlassActionButton size="lg" material="tinted" className="bg-(--green) text-(--on)" pendingLabel="Подбираю блюда" successLabel="Готово" errorLabel="Не вышло, попробовать ещё" resetAfter={1500} onAction={suggest} onActionError={()=>{}}>Что съесть сейчас?</GlassActionButton></div>:<Btn variant="primary" size="xl" className="w-full" onClick={()=>{void suggest().catch(()=>{})}}>Что съесть сейчас?</Btn>}
 {theme==='ios'
  ?<GlassAccordion className="meals-glass" collapsible>
    <GlassAccordionList aria-label="Приёмы пищи" className="w-full">
     {meals.map((m,j)=>{const list=day.food.filter(d=>d.meal===j),sum=Math.round(list.reduce((a,d)=>a+total(d.items,'kcal'),0))
      return <GlassAccordionItem key={m} value={String(j)}>
       <GlassAccordionTrigger>{m}{sum>0?` · ${sum} ккал`:''}</GlassAccordionTrigger>
       <GlassAccordionContent><div className="meal-body">{list.length?list.map(d=>{const i=day.food.indexOf(d);return <Btn key={i} size="md" className="w-full !justify-between !px-4 !rounded-2xl" onClick={()=>{choose(j);open(d,i)}}><span className="text-left leading-tight">{d.dish_name}<span className="block text-xs font-normal opacity-70">{total(d.items,'grams')} г</span></span><b className="whitespace-nowrap">{total(d.items,'kcal')} ккал</b></Btn>}):<p>Пока пусто</p>}<Btn size="md" className="w-full" onClick={()=>{choose(j);show('add')}}>+ Добавить</Btn></div></GlassAccordionContent>
      </GlassAccordionItem>})}
    </GlassAccordionList>
   </GlassAccordion>
  :meals.map((m,j)=><Panel key={m}><div className="row"><h2>{m}</h2><Btn size="md" onClick={()=>{choose(j);show('add')}}>+ Добавить</Btn></div>{day.food.map((d,i)=>d.meal===j&&<button className="row entry" key={i} onClick={()=>{choose(j);open(d,i)}}><span>{d.dish_name}<p>{total(d.items,'grams')} г</p></span><b>{total(d.items,'kcal')} ккал</b></button>)}</Panel>)}
 </>}</main>
 <GlassDialog open={!!mode} onOpenChange={next=>{if(!next)close()}}>
  <GlassDialogContent className="sheet-pane">
   <div className="row sheet-head"><GlassDialogTitle>{mode==='advice'?'Что съесть сейчас?':mode==='review'?'Проверка блюда':mode?meals[meal]:'Дневник'}</GlassDialogTitle><GlassDialogClose>Закрыть</GlassDialogClose></div>
   <div className="sheet-body">
   {busy&&<Loading/>}{error&&<><p role="alert">{error}</p>{mode==='advice'&&<Btn onClick={()=>{void suggest().catch(()=>{})}}>Попробовать снова</Btn>}</>}
   <fieldset disabled={busy} style={busy?{display:'none'}:undefined}>
   {mode==='add'&&<>{['Сделать фото еды','Выбрать из галереи','Сфотографировать состав'].map((v,i)=><Pick key={v} className="w-full" accept="image/*" capture={i===1?undefined:'environment'} onFile={file=>{void pickFile(i,file)}}>{v}</Pick>)}<Btn className="w-full" onClick={()=>{fail('');show('text')}}>Описать текстом для ИИ</Btn><Btn className="w-full" onClick={()=>{fail('');show('history')}}>Из истории</Btn><Btn className="w-full" onClick={()=>{fail('');open({dish_name:'',items:[blank],confidence_note:''})}}>Создать самостоятельно</Btn></>}
   {mode==='text'&&<><textarea placeholder="Тарелка борща со сметаной и кусок хлеба" value={text} onChange={e=>write(e.target.value)}/><Btn variant="primary" className="w-full" disabled={!text.trim()} onClick={()=>{void ai('Анализ еды: '+text)}}>Рассчитать</Btn></>}
   {mode==='history'&&(db.history.length?db.history.map(d=><Btn key={d.dish_name} className="w-full" onClick={()=>open(d)}>{d.dish_name} · {total(d.items,'kcal')} ккал</Btn>):<p>Здесь появятся сохранённые блюда.</p>)}
   {mode==='review'&&<Review d={dish} set={review} meal={meals[meal]} save={save} remove={index<0?undefined:remove} refine={note=>ai(`Пересчитай блюдо ${JSON.stringify(dish)}. Уточнение: ${note}`)}/>}
   {mode==='advice'&&<Cards options={options} select={o=>{choose(mealNow());open({dish_name:o.dish_name,items:o.items,confidence_note:''})}}/>}
   </fieldset>
   </div>
  </GlassDialogContent>
 </GlassDialog>
 <GlassToaster side="bottom" align="end" />
 </div></Theme>
}
function firstSaved(){return initial.ready?'Настройки сохранены':'Настройки сохранены. Приятного аппетита!'}
createRoot(document.getElementById('root')!).render(<App/>)
if('serviceWorker' in navigator&&location.protocol!=='file:'&&import.meta.env.PROD)navigator.serviceWorker.register('./sw.js')
