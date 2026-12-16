import {useState} from 'react'
import {total,streak,plural,type Settings,type Item} from './data'
import type {Db} from './storage'
import {Panel,Btn} from './ui'

export function Analytics({db,s,onBack,onPlan}:{db:Db,s:Settings,onBack:()=>void,onPlan:()=>void}){
 const [period,setPeriod]=useState(7)
 const list=Array.from({length:period},(_,i)=>{
  const d=new Date();d.setDate(d.getDate()-(period-1-i))
  const ds=d.toLocaleDateString('sv-SE'),day=db.days[ds]||{food:[],water:0},items:Item[]=day.food.flatMap(x=>x.items)
  return {d,ds,food:day.food.length,kcal:total(items,'kcal'),protein:total(items,'protein'),fat:total(items,'fat'),carbs:total(items,'carbs'),fiber:total(items,'fiber'),water:day.water}
 })
 const filled=list.filter(x=>x.food>0)
 const avg=(k:'kcal'|'protein'|'fat'|'carbs'|'fiber'|'water')=>filled.length?Math.round(filled.reduce((a,x)=>a+x[k],0)/filled.length*10)/10:0
 const max=Math.max(s.kcal,...list.map(x=>x.kcal),1)
 const st=streak(db.days)
 const nums=[['Средние калории',`${avg('kcal')} ккал`],['Белки',`${avg('protein')} г`],['Жиры',`${avg('fat')} г`],['Углеводы',`${avg('carbs')} г`],['Клетчатка',`${avg('fiber')} г`],['Вода',`${(avg('water')/1000).toFixed(1)} л`]]
 return <div className="analytics flex flex-col gap-4">
  <div className="row"><Btn onClick={onBack}>← Дневник</Btn><h1>Аналитика</h1></div>
  <Panel className="streak-panel"><div className="row"><div><span>Серия подряд</span><h2>{st} {plural(st,['день','дня','дней'])}</h2></div><div className="text-right"><span>Дней с записями</span><br/><b>{filled.length} из {period}</b></div></div></Panel>
  <Panel>
   <div className="row"><h2>Калории по дням</h2><div className="flex gap-2"><Btn size="sm" variant={period===7?'primary':'plain'} onClick={()=>setPeriod(7)}>7 дней</Btn><Btn size="sm" variant={period===30?'primary':'plain'} onClick={()=>setPeriod(30)}>30 дней</Btn></div></div>
   <div className="chart" role="img" aria-label="График калорий по дням">
    {list.map(x=><div key={x.ds} className="bar-wrap" title={`${x.d.toLocaleDateString('ru',{day:'numeric',month:'short'})}: ${x.kcal} ккал`}>
     <div className={`bar ${x.kcal>s.kcal?'over':''} ${x.food?'':'empty'}`} style={{height:`${Math.max(2,Math.round(x.kcal/max*100))}%`}}/>
     {period===7&&<span>{x.d.toLocaleDateString('ru',{weekday:'short'})}</span>}
    </div>)}
   </div>
   <p>Норма: {s.kcal} ккал в день. Столбики выше нормы подсвечены.</p>
  </Panel>
  <Panel><h2>Средние за период</h2><div className="grid grid-cols-2 gap-4">{nums.map(([k,v])=><div key={k}><span>{k}</span><br/><b>{v}</b></div>)}</div><p>Считаются только дни, где есть записи о еде.</p></Panel>
  <Btn variant="primary" className="w-full" onClick={onPlan}>План питания на неделю</Btn>
 </div>
}
