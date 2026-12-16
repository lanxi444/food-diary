type RecognitionLike={lang:string;continuous:boolean;interimResults:boolean;start:()=>void;stop:()=>void;onresult:((e:{resultIndex:number;results:ArrayLike<ArrayLike<{transcript:string}>>})=>void)|null;onend:(()=>void)|null;onerror:((e:{error?:string})=>void)|null}
export function speechSupported(){return typeof window!=='undefined'&&!!((window as unknown as {SpeechRecognition?:unknown;webkitSpeechRecognition?:unknown}).SpeechRecognition||(window as unknown as {webkitSpeechRecognition?:unknown}).webkitSpeechRecognition)}
export function startSpeech(lang:string,onText:(t:string)=>void,onEnd:()=>void,onError:(e:string)=>void){
 const w=window as unknown as {SpeechRecognition?:new()=>RecognitionLike;webkitSpeechRecognition?:new()=>RecognitionLike}
 const Ctor=w.SpeechRecognition||w.webkitSpeechRecognition
 if(!Ctor)return null
 const r=new Ctor()
 r.lang=lang;r.continuous=true;r.interimResults=false
 r.onresult=e=>{let t='';for(let i=e.resultIndex;i<e.results.length;i++)t+=e.results[i][0].transcript;if(t.trim())onText(t.trim())}
 r.onend=onEnd
 r.onerror=e=>onError(e.error||'speech')
 try{r.start()}catch{return null}
 return r
}
