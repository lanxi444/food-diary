import {total,type Plan as PlanType,type PlanDay} from './data'
import {Btn} from './ui'
const meals=['Завтрак','Обед','Ужин','Перекус']
export function Plan({plan,busy,onGenerate,onApplyDay,onApplyAll}:{plan:PlanType|null,busy:boolean,onGenerate:()=>void,onApplyDay:(d:PlanDay)=>void,onApplyAll:()=>void}){
 if(!plan||!plan.days.length)return <div className="flex flex-col gap-3">
  <p>ИИ составит меню на 7 дней с учётом вашей нормы, предпочтений и ограничений. План сохранится в приложении, любой день можно добавить в дневник одной кнопкой.</p>
  <Btn variant="primary" className="w-full" disabled={busy} onClick={onGenerate}>{busy?'Составляю план…':'Составить план на 7 дней'}</Btn>
 </div>
 return <div className="flex flex-col gap-3">
  <p>План на 7 дней. Применяйте дни по одному или все сразу — блюда попадут в дневник на нужные даты.</p>
  <div className="flex flex-wrap gap-2"><Btn variant="primary" disabled={busy} onClick={onApplyAll}>Применить все дни</Btn><Btn disabled={busy} onClick={onGenerate}>{busy?'Обновляю…':'Обновить план'}</Btn></div>
  {plan.days.map(d=><div className="plan-day" key={d.date}>
   <div className="row"><b>{new Date(d.date+'T12:00:00').toLocaleDateString('ru',{weekday:'long',day:'numeric',month:'long'})}</b><span>{Math.round(d.meals.reduce((a,m)=>a+total(m.items,'kcal'),0))} ккал</span></div>
   <ul>{d.meals.map((m,i)=><li key={i}><span>{meals[m.meal]||'Приём пищи'}: {m.dish_name}</span><b>{Math.round(total(m.items,'kcal'))} ккал</b></li>)}</ul>
   <Btn size="sm" className="w-full" onClick={()=>onApplyDay(d)}>Добавить в дневник</Btn>
  </div>)}
 </div>
}
