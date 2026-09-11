'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronRight, Mic, MicOff, Pause, Play, ShieldCheck, Phone, CalendarDays, BrainCircuit, RotateCcw, Send, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { profiles, knowledge, patientEvidence, retrieve, evaluateFixture, reminderAllowed, canStart } from '@/lib/demo-engine.mjs';

type Event = { id: number; time: string; text: string };
type Review = ReturnType<typeof evaluateFixture>;
type Source = { id: string; title: string; text: string; status: string; url?: string };

export default function GuidedDemo() {
  const [profile, setProfile] = useState<keyof typeof profiles>('ataxia');
  const [caregiver, setCaregiver] = useState(false);
  const [framing, setFraming] = useState(false);
  const [consent, setConsent] = useState(false);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reps, setReps] = useState(0);
  const [events, setEvents] = useState<Event[]>([]);
  const [review, setReview] = useState<Review | null>(null);
  const [disagree, setDisagree] = useState(false);
  const [poorQuality, setPoorQuality] = useState(false);
  const [channel, setChannel] = useState('SMS');
  const [messageConsent, setMessageConsent] = useState(false);
  const [optedOut, setOptedOut] = useState(false);
  const [failDelivery, setFailDelivery] = useState(false);
  const [delivery, setDelivery] = useState('No reminder simulated yet');
  const [slot, setSlot] = useState('2026-09-11T14:30');
  const [appointment, setAppointment] = useState('Not scheduled');
  const [modal, setModal] = useState<'help' | 'visit' | null>(null);
  const [notice, setNotice] = useState('');
  const [micState, setMicState] = useState('off');
  const [level, setLevel] = useState(0);
  const stream = useRef<MediaStream | null>(null);
  const audioContext = useRef<AudioContext | null>(null);
  const animation = useRef<number>(0);
  const micRequest = useRef(0);
  const sequence = useRef(0);
  const p = profiles[profile];
  const scope = { organizationId: 'demo-office', patientId: 'demo-jordan', tags: p.tags };
  const refs: Source[] = retrieve(knowledge, { ...scope, corpus: 'knowledge' });
  const evidence: Source[] = retrieve(patientEvidence, { ...scope, corpus: 'patient' });

  function log(text: string) {
    setEvents(old => [{ id: ++sequence.current, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }), text }, ...old].slice(0, 40));
  }
  function stopMicrophone() {
    micRequest.current++;
    cancelAnimationFrame(animation.current);
    stream.current?.getTracks().forEach(track => track.stop());
    stream.current = null;
    if (audioContext.current) void audioContext.current.close();
    audioContext.current = null;
    setMicState('off'); setLevel(0);
  }
  useEffect(() => {
    const hide = () => { if (document.hidden) { stopMicrophone(); setRunning(false); window.speechSynthesis?.cancel(); } };
    document.addEventListener('visibilitychange', hide);
    return () => { document.removeEventListener('visibilitychange', hide); stopMicrophone(); window.speechSynthesis?.cancel(); };
  }, []);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setReps(n => Math.min(n + 1, 10)), 1100);
    return () => clearInterval(timer);
  }, [running]);
  useEffect(() => {
    if (reps !== 10 || !running) return;
    const completion = window.setTimeout(() => {
      setRunning(false);
      stopMicrophone();
      log('Simulated session completed: 10 repetitions. Awaiting review.');
    });
    return () => window.clearTimeout(completion);
  }, [reps, running]);

  async function enableMicrophone() {
    if (micState === 'on' || micState === 'requesting') { stopMicrophone(); return; }
    if (!consent) { setNotice('Confirm the demo consent before enabling the microphone.'); return; }
    const request = ++micRequest.current;
    setMicState('requesting');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Unavailable');
      const media = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      if (request !== micRequest.current) { media.getTracks().forEach(track => track.stop()); return; }
      stream.current = media;
      const context = new AudioContext(); audioContext.current = context;
      await context.resume();
      if (request !== micRequest.current) return;
      const analyser = context.createAnalyser(); analyser.fftSize = 256;
      context.createMediaStreamSource(media).connect(analyser);
      const samples = new Uint8Array(analyser.fftSize);
      const tick = () => { analyser.getByteTimeDomainData(samples); let sum = 0; for (const value of samples) sum += ((value - 128) / 128) ** 2; setLevel(Math.min(100, Math.sqrt(sum / samples.length) * 450)); animation.current = requestAnimationFrame(tick); };
      tick(); setMicState('on'); log('Microphone enabled for local sound-level preview. No recording or transcription.');
    } catch { if (request !== micRequest.current) return; stopMicrophone(); setMicState('unavailable'); setNotice('Microphone unavailable or permission declined. All safety buttons still work.'); }
  }
  function reportPain() {
    setRunning(false); setPaused(true); stopMicrophone(); setReview(null);
    setNotice('Session paused. Stay safely seated. Your report appears in the demo care-team queue; nobody has been contacted.');
    log('Patient reported discomfort / simulated voice cue. Session paused; clinician review required.');
  }
  function reset() {
    stopMicrophone(); window.speechSynthesis?.cancel(); setRunning(false); setPaused(false); setReps(0); setReview(null); setCaregiver(false); setFraming(false); setConsent(false); setEvents([]); setDisagree(false); setPoorQuality(false); setDelivery('No reminder simulated yet'); setMessageConsent(false); setOptedOut(false); setFailDelivery(false); setAppointment('Not scheduled'); setNotice('Demo reset. No clinical data was stored.'); setModal(null);
  }
  function runReview() {
    setRunning(false); stopMicrophone();
    const result = evaluateFixture({ reps, quality: !poorQuality && !paused && framing, disagree, citations: [...refs, ...evidence].map(doc => doc.id) });
    setReview(result); log(`Demo reviewer fixtures: ${result.reason}`);
  }
  return <div className="demo-workspace">
    <div className="demo-disclosure"><span><ShieldCheck size={15} /> DEMO ONLY · Synthetic patient · No calls, messages or claims sent</span><button onClick={reset}><RotateCcw size={14} /> Reset demo</button></div>
    <header className="demo-heading"><div><p className="eyebrow">American Wellness · Patient Monitoring Smart</p><h1>A little progress.<br /><em>A connected care team.</em></h1><p>Try a guided session, pause for discomfort, then review the evidence together.</p></div><div className="demo-patient"><span>JE</span><div><strong>Jordan Ellis</strong><small>Synthetic patient · Day 24 / 27</small><b>NAD+ period · clinician-directed plan</b></div></div></header>
    <div className="demo-columns">
      <main className="demo-session">
        <div className="demo-card-head"><div><p className="eyebrow">01 / Patient & caregiver</p><h2>Today’s guided session</h2></div><span className="demo-pill">{paused ? 'Paused for review' : running ? 'Demo playing' : 'Ready when you are'}</span></div>
        <label className="demo-label">Illustrative care profile<select value={profile} onChange={event => { setProfile(event.target.value as keyof typeof profiles); setRunning(false); stopMicrophone(); setReps(0); setReview(null); setCaregiver(false); setFraming(false); }}>{Object.entries(profiles).map(([key, value]) => <option value={key} key={key}>{value.label}</option>)}</select></label>
        <div className="demo-support"><ShieldCheck size={19} /><p>{p.support}</p></div>
        <div className={`demo-stage ${running ? 'demo-moving' : ''}`}>
          <div className="stage-top"><span>ILLUSTRATION · NO CAMERA ANALYSIS</span><span>{poorQuality ? 'Quality failure fixture' : 'Sample view'}</span></div>
          <svg viewBox="0 0 420 240" aria-label="Illustrated seated participant with sample hand landmarks">
            <path d="M65 208H355M92 208V202M327 208V202" stroke="#436466" strokeWidth="2" />
            <path d="M142 96V175H262V207M142 175V207" fill="none" stroke="#567a7c" strokeWidth="8" strokeLinecap="round" />
            <circle cx="205" cy="56" r="23" fill="#dcebe3" /><path d="M180 89Q205 79 229 91L239 153H175Z" fill="#55bdb4" />
            <path d="M188 156L208 169L211 205M222 157L245 168L255 205" stroke="#dcebe3" strokeWidth="14" strokeLinecap="round" fill="none" />
            <g className="demo-arm"><path d="M228 102L254 126L279 98" stroke="#dcebe3" strokeWidth="12" fill="none" strokeLinecap="round" /><path d="M228 102L254 126L279 98" stroke="#efff90" strokeWidth="2" fill="none" />{[[228,102],[254,126],[279,98]].map(([x,y]) => <circle key={x} cx={x} cy={y} r="4" fill="#efff90" />)}</g>
            <path d="M180 103L158 132L180 149" stroke="#dcebe3" strokeWidth="12" fill="none" strokeLinecap="round" />
            <path d="M115 36V22H135M285 22H305V36M115 175V190H135M285 190H305V175" stroke="#9bb5b3" fill="none" strokeWidth="2" />
          </svg>
          <div className="stage-bottom"><div><strong>{p.task}</strong><small>Illustrative task · no exercise prescription</small></div><div className="demo-counter"><strong>{reps}</strong><span>/ 10</span></div></div>
        </div>
        <div className="demo-checks">
          <label><input type="checkbox" checked={caregiver} onChange={e => { setCaregiver(e.target.checked); setRunning(false); }} /> Caregiver support is ready</label>
          <label><input type="checkbox" checked={framing} onChange={e => { setFraming(e.target.checked); setRunning(false); }} /> Stable phone or computer, clear space, task in frame</label>
          <label><input type="checkbox" checked={consent} onChange={e => { setConsent(e.target.checked); setRunning(false); if (!e.target.checked) stopMicrophone(); }} /> I understand this is a demonstration; optional mic stays local</label>
        </div>
        <div className="demo-actions"><Button disabled={!canStart({ caregiver, framing, consent, paused }) || reps === 10} onClick={() => { setRunning(!running); setReview(null); log(running ? 'Demo paused by participant.' : 'Synthetic movement playback started.'); }}>{running ? <Pause /> : <Play />}{running ? 'Pause playback' : 'Play sample session'}</Button><Button variant="outline" onClick={() => { if (!window.speechSynthesis) { setNotice('Spoken instructions unavailable; read the instructions above.'); return; } window.speechSynthesis.cancel(); window.speechSynthesis.speak(new SpeechSynthesisUtterance('This is a demonstration. Stay comfortably seated. Watch the sample animation. You do not need to perform the movement. Use the stop button if you need help.')); }}><Volume2 /> Read instructions</Button></div>
        <div className="demo-mic"><button onClick={enableMicrophone}>{micState === 'on' ? <Mic /> : <MicOff />}<span>{micState === 'on' ? 'Microphone on · turn off' : micState === 'requesting' ? 'Permission requested · cancel' : 'Enable microphone preview'}</span></button><div className="mic-meter" aria-label={`Local sound level ${Math.round(level)} percent`}><i style={{ width: `${level}%` }} /></div><small>Local sound level only. No pain detection, recording or speech recognition. Turns off when this page is hidden.</small></div>
        <div className="demo-safety"><button onClick={reportPain}><Pause size={18} /> Stop · I feel discomfort</button><button onClick={() => { setRunning(false); stopMicrophone(); setModal('help'); }}><Phone size={18} /> Emergency help</button></div>
        {paused && <p className="demo-pause-note">Clinical review required before resuming. Use Reset demo for another walkthrough.</p>}
        <output className="demo-notice">{notice}</output>
      </main>
      <aside className="demo-office">
        <section className="demo-panel"><div className="demo-card-head"><div><p className="eyebrow">02 / Physician review</p><h2>Evidence before interpretation</h2></div><BrainCircuit size={24} /></div><p className="demo-muted">Two retrieved collections. Two scripted reviewer fixtures. Every result waits for clinical review.</p>
          <div className="demo-rag">{[{ label: 'Clinical knowledge', docs: refs }, { label: 'Patient evidence', docs: evidence }].map(group => <div key={group.label}><h3>{group.label}</h3>{group.docs.map(doc => <details key={doc.id}><summary>{doc.title}<ChevronRight size={13} /></summary><p>{doc.text}</p><small>{doc.status} · {doc.id}</small>{'url' in doc && doc.url && <a href={doc.url} target="_blank" rel="noreferrer">Read source ↗</a>}</details>)}</div>)}</div>
          <details className="demo-controls"><summary>Presenter controls · failure scenarios</summary><label><input type="checkbox" checked={disagree} onChange={e => { setDisagree(e.target.checked); setReview(null); }} /> Independent reviewer disagrees</label><label><input type="checkbox" checked={poorQuality} onChange={e => { setPoorQuality(e.target.checked); setRunning(false); setReview(null); }} /> Low-quality capture</label><button onClick={reportPain}>Simulate “ouch / stop” event</button></details>
          <Button className="demo-review-button" onClick={runReview}><ShieldCheck /> Run demo evidence checks <ArrowRight /></Button>
          {review && <output className={`demo-result ${review.status}`}><strong>{review.status === 'held' ? 'HELD · Review needed' : 'READY FOR CLINICIAN REVIEW'}</strong><p>{review.reason}</p><div><span>Reviewer A: {review.a.reps} reps</span><span>Reviewer B: {review.b.reps} reps</span></div><small>Scripted fixtures, not live AI. No medical score or billing authorization.</small></output>}
        </section>
        <section className="demo-panel"><div className="demo-card-head"><div><p className="eyebrow">03 / Care coordination</p><h2>The next connection</h2></div><CalendarDays size={23} /></div>
          <form onSubmit={e => { e.preventDefault(); setAppointment(slot.replace('T', ' · ') + ' · office local time'); log('Demo appointment scheduled: ' + slot.replace('T', ' ')); }}><label className="demo-label">Choose demonstration appointment<input type="datetime-local" value={slot} onChange={e => setSlot(e.target.value)} required /></label><Button type="submit" variant="outline">Save demo appointment</Button></form><p className="demo-muted">{appointment}</p><button className="demo-link" onClick={() => setModal('visit')}>Preview telemedicine waiting room →</button>
          <div className="demo-reminder"><label className="demo-label">Reminder channel<select value={channel} onChange={e => setChannel(e.target.value)}><option>SMS</option><option>Email</option></select></label><blockquote>American Wellness: you have an appointment update. Sign in to your patient portal for details.</blockquote><label><input type="checkbox" checked={messageConsent} onChange={e => setMessageConsent(e.target.checked)} /> Demonstrate consent for this channel</label><label><input type="checkbox" checked={optedOut} onChange={e => setOptedOut(e.target.checked)} /> Patient has opted out</label><label><input type="checkbox" checked={failDelivery} onChange={e => setFailDelivery(e.target.checked)} /> Simulate delivery failure</label><Button disabled={!reminderAllowed({ channel, consent: messageConsent, optedOut })} onClick={() => { const result = failDelivery ? 'Failed · staff follow-up required' : 'Delivery receipt simulated'; setDelivery(`${channel}: ${result}`); log(`Demo ${channel} reminder: ${result}. Not billable communication.`); }}><Send /> Simulate reminder</Button><output className="demo-muted">{delivery}</output></div>
        </section>
      </aside>
    </div>
    <section className="demo-panel demo-ledger"><div className="demo-card-head"><div><p className="eyebrow">Shared patient → office activity</p><h2>One visible record of the demo</h2></div><span className="demo-pill">Session memory only</span></div><p className="demo-muted">Events are local to this open page and disappear on reset or refresh. No patient data is transmitted.</p>{events.length ? <ol>{events.map(event => <li key={event.id}><time>{event.time}</time><span>{event.text}</span></li>)}</ol> : <p className="demo-empty">Start the sample session to populate the care-team activity log.</p>}</section>
    <Dialog open={modal !== null} onOpenChange={open => { if (!open) setModal(null); }}><DialogContent className="demo-dialog sm:max-w-lg"><DialogHeader><DialogTitle>{modal === 'help' ? 'Emergency help · demonstration' : 'Telemedicine · demonstration'}</DialogTitle><DialogDescription>{modal === 'help' ? 'No emergency service or care team is connected to this demo. In a real emergency, call 911 directly from your phone in the US.' : 'Preview only. Video, patient identity verification and a clinical provider are not connected.'}</DialogDescription></DialogHeader>{modal === 'help' ? <><p>Production flow: confirm current location and callback number, then offer user-initiated calling. Text-to-911 availability varies; call if you can, text if you cannot.</p><Button variant="destructive" onClick={() => { log('Emergency-call handoff previewed. No number dialed; no responder notified.'); setNotice('Emergency handoff simulated. No call placed.'); setModal(null); }}>Simulate 911 call handoff</Button><Button variant="outline" onClick={() => { log('Caregiver / office escalation simulated. Nobody contacted.'); setModal(null); }}>Simulate caregiver / office notification</Button><a href="https://www.911.gov/calling-911/frequently-asked-questions/" target="_blank" rel="noreferrer">Official guidance on calling 911 ↗</a></> : <><div className="demo-waiting"><ShieldCheck /><strong>Jordan + caregiver</strong><span>Camera and microphone off</span></div><Button onClick={() => { log('Demo waiting room entered. No real clinician or video connection.'); setModal(null); }}>Enter simulated waiting room</Button></>}</DialogContent></Dialog>
  </div>;
}
