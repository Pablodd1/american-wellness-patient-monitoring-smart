'use client';
import {useEffect,useRef,useState} from 'react';
import {Button} from '@/components/ui/button';
type Engine={processLocally:boolean;lang:string;continuous:boolean;interimResults:boolean;start:()=>void;stop:()=>void;abort:()=>void;onstart:(()=>void)|null;onresult:((e:{resultIndex:number;results:ArrayLike<{isFinal:boolean;0:{transcript:string}}>})=>void)|null;onerror:((e:{error:string})=>void)|null;onend:(()=>void)|null};
type Factory={new():Engine;available?:(o:{langs:string[];processLocally:boolean})=>Promise<string>;install?:(o:{langs:string[];processLocally:boolean})=>Promise<boolean>};
export default function LocalDictation({active,onText,onListening}:{active:boolean;onText:(text:string)=>void;onListening?:(value:boolean)=>void}){
 const [listening,setListening]=useState(false),[pending,setPending]=useState(false),[interim,setInterim]=useState(''),[seconds,setSeconds]=useState(0),[status,setStatus]=useState('Microphone off. Start dictation or type the encounter below.');
 const [download,setDownload]=useState(false);const engine=useRef<Engine|null>(null),generation=useRef(0),callbacks=useRef({onText,onListening});
 useEffect(()=>{callbacks.current={onText,onListening};},[onText,onListening]);
 function stop(){generation.current++;const old=engine.current;engine.current=null;if(old){old.onresult=null;old.onstart=null;old.onend=null;old.onerror=null;old.abort();}setListening(false);setPending(false);setInterim('');callbacks.current.onListening?.(false);}
 // External microphone lifecycle must follow workspace visibility and record changes.
 // oxlint-disable-next-line react/react-compiler
 useEffect(()=>{if(!active)stop();const hide=()=>{if(document.hidden){stop();setStatus('Microphone stopped when the tab was hidden. Unfinished words were discarded; finalized text remains.');}};document.addEventListener('visibilitychange',hide);return()=>{stop();document.removeEventListener('visibilitychange',hide);};},[active]);
 useEffect(()=>{if(!listening)return;const id=window.setInterval(()=>setSeconds(s=>s+1),1000);return()=>window.clearInterval(id);},[listening]);
 async function start(install=false){if(!active)return;stop();setPending(true);callbacks.current.onListening?.(true);const ticket=generation.current;try{
  const w=window as unknown as {SpeechRecognition?:Factory;webkitSpeechRecognition?:Factory};const C=w.SpeechRecognition??w.webkitSpeechRecognition;
  if(!C)throw Error('On-device dictation is unavailable in this browser. Use the typed encounter below.');
  const e=new C();if(!('processLocally' in e)||!C.available)throw Error('This browser does not support confirmed on-device transcription. Use a supported browser or type below. Cloud fallback is disabled.');
  e.processLocally=true;let available=await C.available({langs:['en-US'],processLocally:true});if(ticket!==generation.current)return;
  if(available==='downloadable'&&!install){stop();setDownload(true);setStatus('Install the English language pack to enable on-device dictation.');return;}
  if(install&&C.install){setStatus('Installing the English language pack…');await C.install({langs:['en-US'],processLocally:true});available=await C.available({langs:['en-US'],processLocally:true});}
  if(ticket!==generation.current)return;
  if(available!=='available')throw Error('English on-device transcription is not ready. Try again after installation or type below.');
  if(install){stop();setDownload(false);setStatus('English pack ready. Select Start microphone when you are ready to dictate.');return;}e.lang='en-US';e.continuous=true;e.interimResults=true;
  e.onstart=()=>{if(ticket!==generation.current)return;setPending(false);setListening(true);setSeconds(0);setStatus('Listening · English · on-device. Speak clearly and review names, numbers, medications and negations.');};
  e.onresult=event=>{if(ticket!==generation.current)return;let preview='';for(let i=event.resultIndex;i<event.results.length;i++){const result=event.results[i];if(result.isFinal)callbacks.current.onText(result[0].transcript);else preview+=result[0].transcript+' ';}setInterim(preview.trim());};
  e.onerror=event=>{if(ticket!==generation.current)return;stop();setStatus(event.error==='not-allowed'?'Microphone permission was denied. Allow it in browser settings or type below.':`Dictation stopped (${event.error}). Finalized text remains; review it before restarting.`);};
  e.onend=()=>{if(ticket!==generation.current)return;stop();setStatus('Microphone off. Review finalized text before adding it to the evaluation.');};
  engine.current=e;setDownload(false);setStatus('Waiting for microphone permission…');e.start();
 }catch(error){if(ticket!==generation.current)return;stop();setStatus(error instanceof Error?error.message:'Dictation unavailable.');}}
 function finish(){if(engine.current&&listening&&!pending){setPending(true);setStatus('Finishing the last spoken phrase…');try{engine.current.stop();}catch{stop();setStatus('Microphone stopped. Check the transcript for missing words.');}}else{stop();setStatus('Microphone off.');}}
 return <div><div className="care-choices"><Button disabled={!active} onClick={()=>listening||pending?finish():void start()}>{pending&&listening?'Cancel final phrase':listening?'Stop & finish dictation':pending?'Cancel microphone setup':'Start microphone'}</Button>{download&&<Button disabled={!active||pending||listening} variant="outline" onClick={()=>void start(true)}>Install local English pack</Button>}<span aria-label="Dictation duration">{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')} · {listening?'Listening':pending?'Starting / finishing':'Microphone off'}</span></div><output className="care-notice">{status}</output><p aria-label="Live unfinished transcription"><b>Live words:</b> {interim||'Finalized phrases appear in the pending passage for review.'}</p></div>;
}
