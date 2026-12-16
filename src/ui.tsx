import {createContext,useContext,useRef,type ButtonHTMLAttributes,type HTMLAttributes,type ReactNode} from 'react'
import {GlassButton,type GlassButtonProps} from './components/liquid-glass/glass-button'
import {GlassCard} from './components/liquid-glass/glass-card'

export type Look='ios'|'md'
export const Theme=createContext<Look>('md')
export const useLook=()=>useContext(Theme)

// Panel: real liquid glass card in the iOS look, plain section in Material.
export function Panel({className='',children,live,...rest}:HTMLAttributes<HTMLDivElement>&{live?:boolean}){
 const ios=useLook()==='ios'
 if(ios)return <GlassCard live={live} className={`glass-panel ${className}`} {...rest}>{children}</GlassCard>
 return <section className={className} {...(rest as HTMLAttributes<HTMLElement>)}>{children}</section>
}

type BtnProps=ButtonHTMLAttributes<HTMLButtonElement> & {children?:ReactNode;variant?:'plain'|'primary';size?:GlassButtonProps['size']}
// Btn: GlassButton in the iOS look, the usual button otherwise.
export function Btn({variant='plain',size,className='',children,...rest}:BtnProps){
 const ios=useLook()==='ios'
 if(!ios)return <button className={`${variant==='primary'?'primary ':''}${className}`} {...rest}>{children}</button>
 const s=size??(variant==='primary'?'lg':'md')
 if(variant==='primary')return <GlassButton size={s} material="tinted" className={`bg-(--green) text-(--on) ${className}`} {...(rest as GlassButtonProps)}>{children}</GlassButton>
 return <GlassButton size={s} className={className} {...(rest as GlassButtonProps)}>{children}</GlassButton>
}

// Pick: a button that opens a hidden file input (camera/gallery/backup), glass in the iOS look.
export function Pick({children,accept,capture,onFile,className='',size}:{children:ReactNode;accept?:string;capture?:boolean|'user'|'environment';onFile:(f:File)=>void;className?:string;size?:GlassButtonProps['size']}){
 const ref=useRef<HTMLInputElement>(null)
 return <><Btn size={size} className={className} onClick={()=>ref.current?.click()}>{children}</Btn><input ref={ref} type="file" accept={accept} capture={capture} hidden onChange={e=>{const f=e.target.files?.[0];if(f)onFile(f);e.target.value=''}}/></>
}
