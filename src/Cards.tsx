import type {Option} from './data'
import {Btn} from './ui'

export function Cards({options,select}:{options:Option[],select:(o:Option)=>void}){
 return <>{options.map((o,n)=><article className="option" key={n} style={{animationDelay:`${n*65}ms`}}>
   <div className="row"><h2>{o.dish_name}</h2><b className="calories">{o.total_kcal} ккал</b></div>
   <p>{o.reason}</p>
   <div className="macros">Б {o.protein} г · Ж {o.fat} г · У {o.carbs} г · Клетч. {o.fiber} г</div>
   <ul>{o.items.map((i,j)=><li key={j}>{i.name} <span>— {i.grams} г</span></li>)}</ul>
   <Btn variant="primary" className="w-full" onClick={()=>select(o)}>Выбрать и добавить</Btn>
 </article>)}</>
}

export function Loading(){
 return <div role="status" className="grid gap-4"><span className="sr-only">Считаю…</span>
 {[0,1].map(n=><article key={n} className="option skeleton" aria-hidden="true"><i/><i/><i/><i/></article>)}</div>
}

export function Meter({value,max,label}:{value:number,max:number,label:string}){
 return <div className="meter" role="progressbar" aria-label={label} aria-valuemax={max} aria-valuenow={Math.min(value,max)}>
   <div style={{transform:`scaleX(${Math.min(value/max,1)})`}}/>
 </div>
}

export function mealNow(){
 const h=new Date().getHours()
 if(h>=5&&h<11)return 0
 if(h>=11&&h<16)return 1
 if(h>=17&&h<22)return 2
 return 3
}
