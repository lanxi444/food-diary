import {createContext,useContext,type ButtonHTMLAttributes,type HTMLAttributes,type ReactNode} from 'react'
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
 if(variant==='primary')return <GlassButton size={s} material="tinted" className={`bg-[var(--green)] text-[var(--on)] ${className}`} {...(rest as GlassButtonProps)}>{children}</GlassButton>
 return <GlassButton size={s} className={className} {...(rest as GlassButtonProps)}>{children}</GlassButton>
}
