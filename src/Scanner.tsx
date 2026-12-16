import {useEffect,useRef,useState} from 'react'
import {lookupBarcode} from './barcode'
import {Btn} from './ui'
import type {Dish} from './data'

export function Scanner({onDish}:{onDish:(d:Dish)=>void}){
 const video=useRef<HTMLVideoElement>(null),controls=useRef<{stop:()=>void}|null>(null)
 const busy=useRef(false),done=useRef(false)
 const [error,setError]=useState(''),[loading,setLoading]=useState(false),[manual,setManual]=useState(''),[camera,setCamera]=useState(true)
 async function lookup(code:string){
  if(busy.current)return
  busy.current=true;setLoading(true);setError('')
  try{const d=await lookupBarcode(code);done.current=true;try{controls.current?.stop()}catch{};onDish(d)}
  catch(e){setError(e instanceof Error?e.message:'Не удалось найти продукт')}
  finally{busy.current=false;setLoading(false)}
 }
 useEffect(()=>{
  let cancelled=false
  ;(async()=>{
   try{
    const {BrowserMultiFormatReader}=await import('@zxing/browser')
    if(cancelled||!video.current)return
    const reader=new BrowserMultiFormatReader()
    const c=await reader.decodeFromConstraints({video:{facingMode:{ideal:'environment'}}},video.current,(result)=>{if(result&&!cancelled&&!done.current)void lookup(result.getText())})
    if(cancelled)c.stop();else controls.current=c
   }catch{
    if(!cancelled){setCamera(false);setError('Камера недоступна (нужен HTTPS и разрешение). Введите штрихкод вручную.')}
   }
  })()
  return ()=>{cancelled=true;try{controls.current?.stop()}catch{}}
 },[])
 return <div className="flex flex-col gap-3">
  {camera&&<video ref={video} muted playsInline className="w-full rounded-2xl bg-black/60 aspect-[4/3] object-cover"/>}
  {loading&&<p>Ищу продукт в OpenFoodFacts…</p>}
  {error&&<p role="alert">{error}</p>}
  <label>Или введите штрихкод вручную<input inputMode="numeric" autoComplete="off" placeholder="4601234567890" value={manual} onChange={e=>setManual(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&manual.trim()){e.preventDefault();void lookup(manual)}}}/></label>
  <Btn className="w-full" disabled={!manual.trim()||loading} onClick={()=>{void lookup(manual)}}>Найти по коду</Btn>
 </div>
}
