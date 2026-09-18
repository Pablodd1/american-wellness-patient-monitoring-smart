'use client';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { parseVoiceCommand, voiceCommands } from '@/lib/voice-commands.mjs';

type Recognition = {
  processLocally: boolean; lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((event: {resultIndex:number; results: ArrayLike<{isFinal:boolean; 0:{transcript:string}}>}) => void) | null;
  onerror: ((event:{error:string})=>void) | null; onend:(()=>void)|null;
  start:()=>void; abort:()=>void;
};
type Constructor = {new():Recognition; available?:(options:{langs:string[];processLocally:boolean})=>Promise<string>; install?:(options:{langs:string[]})=>Promise<boolean>};
export default function VoiceControls({scope}:{scope:string}) {
  const [listening,setListening]=useState(false);
  const [status,setStatus]=useState('Voice is off. A caregiver can enable it once, or use your device’s accessibility voice controls.');
  const [installable,setInstallable]=useState(false);
  const recognition=useRef<Recognition|null>(null);
  const wanted=useRef(false);
  const generation=useRef(0);
  function stop() {wanted.current=false;generation.current++;recognition.current?.abort();recognition.current=null;setListening(false);}
  useEffect(()=>{const hide=()=>{if(document.hidden){stop();setStatus('Voice stopped when the page was hidden.');}};document.addEventListener('visibilitychange',hide);return ()=>{document.removeEventListener('visibilitychange',hide);stop();};},[scope]);
  function constructor() {const w=window as unknown as {SpeechRecognition?:Constructor;webkitSpeechRecognition?:Constructor};return w.SpeechRecognition??w.webkitSpeechRecognition;}
  async function start(install=false) {
    stop();const ticket=generation.current;
    try {
      const C=constructor();if(!C) throw new Error('Local voice commands are unavailable in this browser. Use your device’s Voice Control or Voice Access.');
      const engine=new C();if(!('processLocally' in engine)||!C.available) throw new Error('This browser cannot guarantee on-device recognition. Use your device’s accessibility voice controls.');
      engine.processLocally=true;
      let state=await C.available({langs:['en-US'],processLocally:true});
      if(ticket!==generation.current)return;
      if(state==='downloadable' && !install){setInstallable(true);setStatus('Download the browser’s English voice pack to enable local commands.');return;}
      if(install && C.install){setStatus('Installing local English voice pack…');await C.install({langs:['en-US']});state=await C.available({langs:['en-US'],processLocally:true});}
      if(ticket!==generation.current)return;
      if(state!=='available')throw new Error('Local English voice pack is not ready. Device accessibility voice controls remain available.');
      engine.lang='en-US';engine.continuous=true;engine.interimResults=false;
      recognition.current=engine;wanted.current=true;
      engine.onresult=(event)=>{
        if(!wanted.current)return;
        for(let i=event.resultIndex;i<event.results.length;i++){
          if(!event.results[i].isFinal)continue;
          const command=parseVoiceCommand(event.results[i][0].transcript);
          if(window.speechSynthesis?.speaking && command !== 'stop' && command !== 'i need help' && command !== 'voice off')continue;
          if(!command){setStatus('Command not recognized. Say “Wellness” followed by a listed command.');continue;}
          if(command==='voice off'){stop();setStatus('Voice is off.');return;}
          if(command==='i am ready'){
            const checkbox=Array.from(document.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')).find(el=>!!el.closest('.care-ready') && el.checkVisibility());
            if(checkbox && !checkbox.checked) checkbox.click();
            setStatus(checkbox?'Readiness confirmed. Use the visible start button or its voice command.':'Readiness is not available on this screen.');continue;
          }
          const label=voiceCommands[command as keyof typeof voiceCommands];
          const button=Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find(el=>el.textContent?.trim()===label && !el.disabled && el.checkVisibility());
          if(button){button.click();setStatus(`Command accepted: ${command}.`);}else setStatus('That action is not available yet. Follow the current step.');
        }
      };
      engine.onerror=()=>{stop();setStatus('Voice stopped or microphone permission was declined. Use the visible buttons or device accessibility controls.');};
      engine.onend=()=>{if(wanted.current && !document.hidden){try{engine.start();}catch{stop();setStatus('Voice stopped. Enable it again when ready.');}}};
      engine.start();setListening(true);setInstallable(false);setStatus('Listening locally. Say “Wellness read instructions”. Say “voice off” to stop listening.');
    }catch(error){stop();setStatus(error instanceof Error?error.message:'Voice unavailable.');}
  }
  return <section className="care-voice" aria-label="Hands-free controls"><div><strong>Hands-free controls · {listening?'Listening':'Off'}</strong><Button variant="outline" onClick={()=>listening?(stop(),setStatus('Voice is off.')):void start()}>{listening?'Stop voice controls':'Enable local voice controls'}</Button>{installable&&<Button onClick={()=>void start(true)}>Install English voice pack</Button>}</div><output>{status}</output><details><summary>What can I say?</summary><p>Say “Wellness” before: load test plan, start check in, about the same, better today, something feels worse, continue, open camera, camera off, body view, hand view, track body, track hand, track face, pause demo, resume demo, repeat instruction, read task, caregiver mode, i am the patient, read instructions, finish check in, show results, patient view.</p><p>Say “I am ready” only when seated with support. “Stop” or “I need help” pauses the check-in. “Voice off” closes voice controls. These commands do not contact emergency services.</p><p>English commands only. Browser permission still requires a person’s approval. Audio is processed on-device; no cloud speech fallback, transcript storage or automatic clinical actions.</p></details></section>;
}
