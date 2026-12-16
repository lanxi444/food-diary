import {useLayoutEffect,useState} from 'react'
import './appearance.css'
import {Panel,Btn,useLook} from './ui'
import {Switch} from './components/liquid-glass/controls/Switch'
import {RangeSlider} from './components/liquid-glass/controls/RangeSlider'

export const original={theme:'auto',scheme:'auto',accent:'#195740',surface:55,radius:'20',size:'100',density:'normal',motion:'full',wall:'aurora'}
type Look=typeof original
const colors:Record<string,string>={'#195740':'Лесной','#63846a':'Шалфейный','#337198':'Океанский','#b15e45':'Терракотовый','#525964':'Графитовый','#8974ae':'Лавандовый','#bb801d':'Янтарный','#a45572':'Ягодный'}
export const walls:Record<string,string>={aurora:'Аврора',ocean:'Океан',sunset:'Закат',forest:'Лес'}

// Keep accent text legible even when the chosen swatch matches the background.
function contrast(hex:string,dark:boolean){
 const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
 for(let step=0;step<=20;step++){
   const mixed=rgb.map(v=>Math.round(v+((dark?255:0)-v)*step/20))
   const [r,g,b]=mixed.map(v=>v<=10?v/3294.6:((v/255+.055)/1.055)**2.4)
   const l=.2126*r+.7152*g+.0722*b
   if(dark?l>=.57:l<=.09)return `rgb(${mixed.join(',')})`
 }
 return dark?'white':'black'
}
export function useAppearance(storage:string,theme:string){
 const [look,apply]=useState<Look>(()=>({...original,theme,...JSON.parse(localStorage.getItem(storage)||'{}')}))
 useLayoutEffect(()=>{
   const root=document.documentElement
   const media=matchMedia('(prefers-color-scheme: dark)')
   function paint(){
     const dark=look.scheme==='auto'?media.matches:look.scheme==='dark'
     root.dataset.scheme=dark?'dark':'light'
     root.dataset.theme=dark?'dark':'light'
     root.dataset.motion=look.motion
     root.dataset.density=look.density
     root.dataset.wall=look.wall||original.wall
     const vars={green:contrast(look.accent,dark),lens:dark?`color-mix(in srgb,${look.accent} 35%,#6ef09a)`:look.accent,round:look.radius+'px',scale:String(+look.size/100),glass:(60+look.surface*.38)+'%',blur:(8+look.surface*.22)+'px',depth:(2+look.surface*.13)+'%'}
     for(const [k,v] of Object.entries(vars))root.style.setProperty('--'+k,v)
   }
   paint();media.addEventListener('change',paint)
   return ()=>media.removeEventListener('change',paint)
 },[look])
 function change(patch:Partial<Look>){
   const next={...look,...patch}
   apply(next)
   try{localStorage.setItem(storage,JSON.stringify(next))}catch{alert('Оформление применено, но браузер не смог сохранить его.')}
 }
 return {look,change}
}
export function Appearance({look,change}:ReturnType<typeof useAppearance>){
 const [open,toggle]=useState(false)
 const ios=useLook()==='ios'
 function choices(k:keyof Look,title:string,values:Record<string,string>){
   const entries=Object.entries(values)
   return <fieldset><legend>{title}</legend>{ios
     ?<div className="flex flex-wrap gap-2">{entries.map(([value,label])=><Btn key={value} size="md" variant={look[k]===value?'primary':'plain'} aria-pressed={look[k]===value} className="flex-1" onClick={()=>change({[k]:value})}>{label}</Btn>)}</div>
     :<div className="choices">{entries.map(([value,label])=><button key={value} aria-pressed={look[k]===value} onClick={()=>change({[k]:value})}>{label}</button>)}</div>}</fieldset>
 }
 return <Panel className="appearance">
   <Btn size="md" className="expand w-full !justify-between" aria-expanded={open} aria-controls="appearance-options" onClick={()=>toggle(!open)}>Тонкая настройка интерфейса<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 9 7 7 7-7" fill="none" stroke="currentColor" strokeWidth="2"/></svg></Btn>
   <div className="fold" id="appearance-options" inert={!open}><div><div className="controls">
     <fieldset><legend>Акцентный цвет</legend>{ios
       ?<div className="flex flex-wrap gap-2">{Object.entries(colors).map(([color,name])=><Btn key={color} size="md" variant={look.accent===color?'primary':'plain'} aria-label={name} title={name} aria-pressed={look.accent===color} className="!px-0 w-11" onClick={()=>change({accent:color})}><i className="block size-5 rounded-full border border-white/60" style={{background:color}}/></Btn>)}</div>
       :<div className="swatches">{Object.entries(colors).map(([color,name])=><button key={color} title={name} aria-label={name} aria-pressed={look.accent===color} onClick={()=>change({accent:color})}><i style={{background:color}}/></button>)}</div>}
     <label className="row">Свой цвет<input type="color" value={look.accent} onChange={e=>change({accent:e.target.value})}/></label></fieldset>
     {choices('scheme','Цветовая схема',{auto:'Авто',light:'Светлая',dark:'Тёмная'})}
     {choices('theme','Стиль интерфейса',{auto:'Авто (iOS / Android)',ios:'Liquid Glass (iOS)',md:'Material 3 (Android)'})}
     {choices('wall','Обои для Liquid Glass',walls)}
     {ios?<RangeSlider label="Интенсивность поверхностей" value={look.surface} onChange={v=>change({surface:v})} startIcon="moon" endIcon="sun"/>:<label>Интенсивность поверхностей<input type="range" min="0" max="100" value={look.surface} onChange={e=>change({surface:+e.target.value})}/><span className="row"><span>Лёгкая прозрачность</span><span>Плотные карточки</span></span></label>}
     {choices('radius','Скругление',{12:'Компактное · 12 px',20:'Стандартное · 20 px',28:'Мягкое · 28 px'})}
     {choices('size','Размер шрифта',{100:'Стандартный · 100%',112:'Крупный · 112%',125:'Очень крупный · 125%'})}
     {choices('density','Плотность интерфейса',{normal:'Обычная',compact:'Компактная'})}
     {ios?<Switch label="Уменьшить движение" description="Меньше анимаций в интерфейсе" checked={look.motion==='reduce'} onChange={v=>change({motion:v?'reduce':'full'})} color={look.accent}/>:choices('motion','Анимации',{full:'Включены',reduce:'Уменьшены'})}
     <p>Оформление сохраняется сразу на этом устройстве.</p>
     {ios?<Btn size="md" className="w-full" onClick={()=>change(original)}>Сбросить оформление по умолчанию</Btn>:<button onClick={()=>change(original)}>Сбросить оформление по умолчанию</button>}
   </div></div></div>
 </Panel>
}
