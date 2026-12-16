import {useState,useRef,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {ask,askPlan,streak,plural,total,blank,labels,nutrients,type Dish,type Day,type PlanDay} from './data'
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
import {Analytics} from './Analytics'
import {Plan} from './Plan'
import {Scanner} from './Scanner'
import {startReminders} from './reminders'
import {speechSupported,startSpeech} from './speech'
const meals=['Завтрак','Обед','Ужин','Перекус']
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
const key='food-diary:v1'
const initial:Db=loadDb()
const id=(d:Date)=>d.toLocaleDateString('sv-SE')
function App(){
 const [db,store]=useState(initial),[s,set]=useState(db.profile),[settings,configure]=useState(!db.ready)
 const [date,pick]=useState(new Date()),[mode,show]=useState(''),[meal,choose]=useState(0),[index,edit]=useState(-1),[screen,setScreen]=useState<'home'|'analytics'>('home')
 const [dish,review]=useState<Dish>({dish_name:'',items:[blank],confidence_note:''}),[text,write]=useState(''),[busy,wait]=useState(false),[error,fail]=useState('')
 const [tplName,setTplName]=useState(''),[listening,setListening]=useState(false)
 const request=useRef(0),speech=useRef<{stop:()=>void}|null>(null)
 const day=db.days[id(date)]||{food:[],water:0},items=day.food.flatMap(d=>d.items),eaten=total(items,'kcal')
 function shift(n:number){const d=new Date(date);d.setDate(date.getDate()+n);return d}
 const [options,setOptions]=useState<Option[]>([])
 useEffect(()=>startReminders((title,body)=>toast.info(title,{description:body})),[])
 function stopSpeech(){try{speech.current?.stop()}catch{}speech.current=null;setListening(false)}
 function finish(){stopSpeech();wait(false);fail('');show('');write('');edit(-1);setOptions([]);setTplName('')}
 function close(){request.current++;finish()}
 function commit(next:Db){try{saveDb(next);store(next);close();configure(false)}catch{alert('Не удалось сохранить. Проверьте свободное место в браузере.')}}
 function update(patch:Partial<Day>,history=db.history){commit({...db,history,days:{...db.days,[id(date)]:{...day,...patch}}})}
 function save(){const d={...dish,items:dish.items.map(i=>({...i,name:i.name.trim()||dish.dish_name})),meal};const food=day.food.slice();food[index<0?food.length:index]=d;update({food},[d,...db.history.filter(x=>x.dish_name!==d.dish_name)]);toast.success('Сохранено в дневник',{description:d.dish_name})}
 function remove(){update({food:day.food.filter((_,i)=>i!==index)});toast.info('Блюдо удалено')}
 function open(d:Dish,i=-1){review(d);edit(i);show('review')}
 function mergeHistory(list:Dish[]){return [...list,...db.history].filter((d,i,a)=>a.findIndex(x=>x.dish_name===d.dish_name)===i)}
 const copyFood=(food:(Dish&{meal:number})[])=>food.map(d=>({...d,items:d.items.map(i=>({...i}))}))
 function repeatYesterday(){const y=shift(-1),src=db.days[id(y)];if(!src?.food.length){toast.info('За предыдущий день записей нет');return}const copied=copyFood(src.food);update({food:[...day.food,...copied]},mergeHistory(copied));toast.success('Блюда за вчера добавлены')}
 function saveTemplate(){if(!day.food.length){toast.info('В этот день пока нечего сохранять');return}const name=tplName.trim()||`Шаблон ${date.toLocaleDateString('ru',{day:'numeric',month:'short'})}`;const tpl={name,food:copyFood(day.food)};const next={...db,templates:[tpl,...db.templates.filter(t=>t.name!==name)]};try{saveDb(next);store(next);setTplName('');toast.success('Шаблон сохранён',{description:name})}catch{alert('Не удалось сохранить. Проверьте свободное место в браузере.')}}
 function removeTemplate(i:number){const next={...db,templates:db.templates.filter((_,n)=>n!==i)};saveDb(next);store(next);toast.info('Шаблон удалён')}
 function applyTemplate(i:number){const tpl=db.templates[i];if(!tpl)return;const copied=copyFood(tpl.food);update({food:[...day.food,...copied]},mergeHistory(copied));toast.success('Шаблон применён',{description:tpl.name})}
 function applyPlanDay(planDay:PlanDay){const cur=db.days[planDay.date]||{food:[],water:0};const copied=copyFood(planDay.meals);const next:Db={...db,history:mergeHistory(copied),days:{...db.days,[planDay.date]:{...cur,food:[...cur.food,...copied]}}};try{saveDb(next);store(next);toast.success('День добавлен в дневник',{description:new Date(planDay.date+'T12:00:00').toLocaleDateString('ru',{day:'numeric',month:'long'})})}catch{alert('Не удалось сохранить. Проверьте свободное место в браузере.')}}
 function applyPlanAll(){if(!db.plan?.days.length)return;const days={...db.days};const all:Dish[]=[];for(const pd of db.plan.days){const cur=days[pd.date]||{food:[],water:0};const copied=copyFood(pd.meals);all.push(...copied);days[pd.date]={...cur,food:[...cur.food,...copied]}}const next:Db={...db,history:mergeHistory(all),days};try{saveDb(next);store(next);toast.success('План добавлен в дневник на неделю')}catch{alert('Не удалось сохранить. Проверьте свободное место в браузере.')}}
 async function generatePlan(){
   const token=++request.current;wait(true);fail('')
   try{const days=await askPlan(s);if(token!==request.current)return;const next:Db={...db,plan:{created:new Date().toISOString(),days}};saveDb(next);store(next);toast.success('План на неделю готов')}
   catch(e){if(token===request.current)fail(e instanceof TypeError?'Нет связи с API. Проверьте интернет, адрес и CORS.':String(e).replace('Error: ',''))}
   finally{if(token===request.current)wait(false)}
 }
 function openPlan(){fail('');show('plan')}
 function toggleSpeech(){
  if(listening){stopSpeech();return}
  const r=startSpeech('ru-RU',t=>write(prev=>(prev.trim()?prev.trim()+' ':'')+t),()=>{speech.current=null;setListening(false)},()=>{speech.current=null;setListening(false);toast.error('Не удалось распознать речь. Проверьте микрофон и доступ к сети.')})
  if(r){speech.current=r;setListening(true)}else toast.error('Распознавание речи не поддерживается браузером')
 }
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
 const streakN=streak(db.days)
 const pickFile=(i:number,file:File)=>ai(i===2?'Распознай таблицу КБЖУ и состав упаковки. Используй порцию 100 г, состав укажи в confidence_note.':'Оцени порцию блюда по фото',file)
 const dialogTitle=mode==='advice'?'Что съесть сейчас?':mode==='review'?'Проверка блюда':mode==='templates'?'Шаблоны':mode==='plan'?'План на неделю':mode==='scan'?'Штрихкод':mode?meals[meal]:'Дневник'
 return <Theme value={theme}><div className={theme}>{theme==='ios'&&<div className="ios-wall" aria-hidden="true"><i/><i/><i/><i/></div>}<main>{settings?<><Profile appearance={appearance} s={s} set={set} first={!db.ready} done={()=>{if(!db.ready)appearance.change({theme:s.theme});commit({...db,profile:{...s,theme:style},ready:true});toast.success(firstSaved())}}/>{db.ready&&<Btn onClick={()=>{set(db.profile);configure(false)}}>Отмена</Btn>}</>:screen==='analytics'?<Analytics db={db} s={s} onBack={()=>setScreen('home')} onPlan={openPlan}/>:<>
 <Panel className="topbar"><h1>Дневник питания</h1><div className="flex gap-2"><Btn aria-label="Аналитика" className="w-10 !px-0" onClick={()=>{setScreen('analytics');window.scrollTo(0,0)}}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M5 20V10M12 20V4M19 20v-7"/></svg></Btn><Btn aria-label="Настройки" className="w-10 !px-0" onClick={()=>{configure(true);window.scrollTo(0,0)}}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.5"/><circle cx="15" cy="17" r="2.5"/></svg></Btn></div></Panel>
 <div><div className="row date-row">{theme==='ios'?<GlassButtonGroup size="md" aria-label="Дата" className="datebar"><GlassButtonGroupItem aria-label="Предыдущая неделя" className="px-3 text-xl" onClick={()=>pick(shift(-7))}>‹</GlassButtonGroupItem><GlassButtonGroupItem onClick={()=>pick(new Date())}>{dateLabel}</GlassButtonGroupItem><GlassButtonGroupItem aria-label="Следующая неделя" className="px-3 text-xl" onClick={()=>pick(shift(7))}>›</GlassButtonGroupItem></GlassButtonGroup>:<><Btn size="md" aria-label="Предыдущая неделя" className="w-10 !px-0 text-xl" onClick={()=>pick(shift(-7))}>‹</Btn><Btn size="md" onClick={()=>pick(new Date())}>{dateLabel}</Btn><Btn size="md" aria-label="Следующая неделя" className="w-10 !px-0 text-xl" onClick={()=>pick(shift(7))}>›</Btn></>}</div>
 {theme==='ios'?<div role="radiogroup" aria-label="Дни недели" data-glass-host className="week-glass relative isolate grid grid-cols-7 gap-1 rounded-full bg-black/5 p-1 dark:bg-white/8"><GlassLens value={id(date)}/>{week.map(({v,d})=>{const active=id(d)===id(date);return <button key={v} type="button" role="radio" aria-checked={active} onClick={()=>pick(d)} className="relative inline-flex h-16 cursor-pointer flex-col items-center justify-center rounded-full font-semibold outline-none select-none focus-visible:ring-2 focus-visible:ring-[#3291FF]" style={{color:active?'var(--on)':'var(--ink)'}}>{active&&<span aria-hidden data-glass-highlight="" className="absolute inset-0 rounded-full bg-(--lens) [[data-glass-moving]_&]:opacity-0"/>}<span className="relative z-20 flex flex-col items-center leading-tight"><span className="text-[11px] font-medium opacity-80">{v}</span><b className="text-base font-bold">{d.getDate()}</b></span></button>})}</div>:<nav className="grid grid-cols-7 gap-1"><i style={{transform:`translateX(${(date.getDay()+6)%7*100}%)`}}/>{week.map(({v,d})=><button key={v} aria-pressed={id(d)===id(date)} onClick={()=>pick(d)}>{v}<br/><b>{d.getDate()}</b></button>)}</nav>}</div>
 <Panel className="summary" live={theme==='ios'}><div className="row pop" key={eaten}><div><span>Осталось из {s.kcal}</span><h3>{Math.round(s.kcal-eaten)} <small>ккал</small></h3></div><div className="text-right">Всего съедено<br/><b>{eaten} ккал</b></div></div><Meter label="Калории" max={s.kcal} value={eaten}/>
 <div className="grid grid-cols-2 gap-5 my-2">{nutrients.slice(1).map(k=><div key={k}><b>{labels[k].split(',')[0]}</b><p key={total(items,k)} className="pop">{total(items,k)} / {s[k]} г</p><Meter label={labels[k]} max={s[k]} value={total(items,k)}/></div>)}</div>
 <div className="row water"><div className="grow"><b>Вода</b> <span key={day.water} className="pop inline-block">{day.water/1000} / {s.water} л</span><Meter label="Вода" max={s.water*1000} value={day.water}/></div><Btn size="md" aria-label="Убрать 250 мл" className="w-10 !px-0 text-lg" disabled={!day.water} onClick={()=>update({water:day.water-250})}>−</Btn><Btn size="md" onClick={()=>update({water:day.water+250})}>+ 250 мл</Btn></div>
 <div className="row streak"><span>Серия подряд</span><b>{streakN} {plural(streakN,['день','дня','дней'])} 🔥</b></div></Panel>
 {theme==='ios'?<div className="flex justify-center"><GlassActionButton size="lg" material="tinted" className="bg-(--green) text-(--on)" pendingLabel="Подбираю блюда" successLabel="Готово" errorLabel="Не вышло, попробовать ещё" resetAfter={1500} onAction={suggest} onActionError={()=>{}}>Что съесть сейчас?</GlassActionButton></div>:<Btn variant="primary" size="xl" className="w-full" onClick={()=>{void suggest().catch(()=>{})}}>Что съесть сейчас?</Btn>}
 <div className="quick-row flex flex-wrap gap-2"><Btn size="md" className="grow" onClick={()=>{fail('');show('templates')}}>Шаблоны</Btn><Btn size="md" className="grow" onClick={repeatYesterday}>Повторить вчера</Btn><Btn size="md" className="grow" onClick={openPlan}>План на неделю</Btn></div>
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
   <div className="row sheet-head"><GlassDialogTitle>{dialogTitle}</GlassDialogTitle><GlassDialogClose>Закрыть</GlassDialogClose></div>
   <div className="sheet-body">
   {busy&&<Loading/>}{error&&<><p role="alert">{error}</p>{mode==='advice'&&<Btn onClick={()=>{void suggest().catch(()=>{})}}>Попробовать снова</Btn>}</>}
   <fieldset disabled={busy} style={busy?{display:'none'}:undefined}>
   {mode==='add'&&<>{['Сделать фото еды','Выбрать из галереи','Сфотографировать состав'].map((v,i)=><Pick key={v} className="w-full" accept="image/*" capture={i===1?undefined:'environment'} onFile={file=>{void pickFile(i,file)}}>{v}</Pick>)}<Btn className="w-full" onClick={()=>{fail('');show('scan')}}>Сканировать штрихкод</Btn><Btn className="w-full" onClick={()=>{fail('');show('text')}}>Описать текстом для ИИ</Btn><Btn className="w-full" onClick={()=>{fail('');show('history')}}>Из истории</Btn><Btn className="w-full" onClick={()=>{fail('');open({dish_name:'',items:[blank],confidence_note:''})}}>Создать самостоятельно</Btn></>}
   {mode==='scan'&&<Scanner onDish={d=>{fail('');open(d)}}/>}
   {mode==='text'&&<><textarea placeholder="Тарелка борща со сметаной и кусок хлеба" value={text} onChange={e=>write(e.target.value)}/>{speechSupported()&&<Btn className="w-full" onClick={toggleSpeech}>{listening?'Остановить запись':'Наговорить голосом'}</Btn>}<Btn variant="primary" className="w-full" disabled={!text.trim()} onClick={()=>{void ai('Анализ еды: '+text)}}>Рассчитать</Btn></>}
   {mode==='history'&&(db.history.length?db.history.map(d=><Btn key={d.dish_name} className="w-full" onClick={()=>open(d)}>{d.dish_name} · {total(d.items,'kcal')} ккал</Btn>):<p>Здесь появятся сохранённые блюда.</p>)}
   {mode==='templates'&&<div className="flex flex-col gap-3">
    <label>Название шаблона<input value={tplName} placeholder={`Шаблон ${date.toLocaleDateString('ru',{day:'numeric',month:'short'})}`} onChange={e=>setTplName(e.target.value)}/></label>
    <Btn variant="primary" className="w-full" onClick={saveTemplate}>Сохранить этот день как шаблон</Btn>
    {db.templates.length?db.templates.map((t,i)=><div className="row" key={t.name+i}><Btn className="grow !justify-start" onClick={()=>applyTemplate(i)}>{t.name} · {t.food.length} {plural(t.food.length,['блюдо','блюда','блюд'])}</Btn><Btn size="sm" aria-label="Удалить шаблон" className="w-10 !px-0" onClick={()=>removeTemplate(i)}>×</Btn></div>):<p>Шаблонов пока нет. Сохраните удачный день и применяйте его в один тап.</p>}
   </div>}
   {mode==='plan'&&<Plan plan={db.plan} busy={busy} onGenerate={()=>{void generatePlan()}} onApplyDay={applyPlanDay} onApplyAll={applyPlanAll}/>}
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
if('serviceWorker' in navigator&&location.protocol!=='file:'&&import.meta.env.PROD){
 let reloaded=false
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(reloaded)return;reloaded=true;location.reload()})
 navigator.serviceWorker.register('./sw.js').then(reg=>{const check=()=>{void reg.update().catch(()=>{})};check();window.addEventListener('focus',check);document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()})}).catch(()=>{})
}
