import {useState} from 'react'
import {type Dish,type Item,blank,labels,nutrients,resize,total} from './data'
import {Btn} from './ui'
export function Review({d,set,save,refine,meal,remove}:{d:Dish,set:(x:Dish)=>void,save:()=>void,refine:(x:string)=>void,meal:string,remove?:()=>void}){
 const [note,write]=useState('')
 const [empty,clear]=useState(-1)
 const [removing,lock]=useState(false)
 async function discard(row:HTMLElement,n:number){
   if(document.documentElement.dataset.motion!=='reduce'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
     lock(true)
     const timing:KeyframeAnimationOptions={duration:200,easing:'ease-out',fill:'forwards'}
     const gap=parseFloat(getComputedStyle(row.parentElement!).rowGap)||0
     const distance=row.offsetHeight+gap
     const moves=[row.animate([{opacity:1,transform:'scaleY(1)'},{opacity:0,transform:'scaleY(0)',transformOrigin:'top'}],timing)]
     for(let el=row.nextElementSibling;el;el=el.nextElementSibling)moves.push(el.animate([{transform:'none'},{transform:`translateY(-${distance}px)`}],timing))
     await Promise.allSettled(moves.map(m=>m.finished))
     moves.forEach(m=>m.cancel());lock(false)
   }
   set({...d,items:d.items.filter((_,b)=>b!==n)})
 }
 return <><label>Название блюда<input value={d.dish_name} onChange={e=>set({...d,dish_name:e.target.value})}/></label><p>{d.confidence_note}</p>
 {d.items.map((i,n)=>{const change=(v:Item)=>set({...d,items:d.items.map((a,b)=>b===n?v:a)})
 return <article key={n} style={{animationDelay:`${Math.min(n,4)*45}ms`}}><div className="row"><input aria-label="Ингредиент" placeholder={d.dish_name||'Ингредиент'} value={i.name} onChange={e=>change({...i,name:e.target.value})}/><Btn size="sm" disabled={removing} aria-label="Удалить ингредиент" className="w-10 !px-0" onClick={e=>discard(e.currentTarget.closest('article')!,n)}>×</Btn></div>
 <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{(['grams',...nutrients] as const).map(k=><label key={k}>{labels[k]}<input type="number" step="any" min="0" value={i[k]&&!(k==='grams'&&empty===n)?+i[k].toFixed(3):''} placeholder="0" onBlur={()=>clear(-1)} onChange={e=>{const x=Math.max(0,+e.target.value);if(k==='grams'&&!x)return clear(n);clear(-1);change(k==='grams'?resize(i,x):{...i,[k]:x})}}/></label>)}</div></article>})}
 <Btn className="w-full" onClick={()=>set({...d,items:[...d.items,blank]})}>+ Ингредиент</Btn>
 <details><summary>Уточнить для ИИ</summary><textarea value={note} placeholder="Например, жарила на масле" onChange={e=>write(e.target.value)}/><Btn className="w-full" disabled={!note.trim()} onClick={()=>refine(note)}>Пересчитать</Btn></details>
 <b>Итого {total(d.items,'grams')} г · {total(d.items,'kcal')} ккал</b><Btn variant="primary" className="w-full" disabled={!d.dish_name.trim()||!d.items.length||d.items.some(i=>!i.grams||(!i.name.trim()&&d.items.length>1))} onClick={save}>Сохранить в «{meal}»</Btn>{remove&&<Btn className="w-full" onClick={remove}>Удалить блюдо</Btn>}</>
}
