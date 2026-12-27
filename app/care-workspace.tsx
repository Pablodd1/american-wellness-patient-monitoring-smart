'use client';
import Link from 'next/link';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Camera,
  HeartPulse,
  Mic,
  ShieldCheck,
  Volume2,
  Users,
  Hand,
  ClipboardList,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import './care-workspace.css';
import { DAILY_DOMAINS, DAILY_ANSWERS, checkInNeedsReview } from '@/lib/daily-report.mjs';
import AboutCare from './about-care';
import ProviderVisualSummary from './provider-visual-summary';
import MissionControl from './mission-control';
import SystemHealth from './system-health';
import {reportTechnical} from './technical-telemetry';
import CognitiveAssessments from './cognitive-assessments';
import InitialEvaluation from './initial-evaluation';
import ConnectedCase from './connected-case';
import {DEMO_PATIENTS,PLAN_OPTIONS} from '@/lib/clinical-intake.mjs';
import {useTestCase} from './use-test-case';
import ClinicalExplainer from './clinical-explainer';
import WorkflowHelp from './workflow-help';
import VoiceControls from './voice-controls';
import { movementEvidence } from '@/lib/motion-evidence';
import TrainingExamples from './training-examples';
import VisionEngineCheck, {
  type VisionReadinessRecord,
} from './vision-engine-check';
import DeviceReadiness from './device-readiness';
import ClinicIntake, { downloadJson, type Baseline } from './clinic-intake';
import HandTracking, {
  HandAnalytics,
  type HandEvidence,
} from './hand-tracking';
import FaceBodyTracking, {
  FaceBodyAnalytics,
  type FaceBodyEvidence,
} from './face-body-tracking';
import { evaluateCheckInFixture } from '@/lib/demo-engine.mjs';
import {
  exampleEvaluation,
  parseEvaluation,
} from '@/lib/evaluation-import.mjs';

const plans = {
  ataxia: {
    title: 'Coordination support',
    condition: 'Ataxia',
    task: 'Your assigned seated checks',
    detail:
      'Sit in a supported chair. Place your phone, tablet or computer on a stable stand. Your caregiver stays nearby.',
  },
  mobility: {
    title: 'Movement support',
    condition: 'Mobility / fall precautions',
    task: 'Seated movement check',
    detail:
      'Stay seated. Do not stand or walk for this check. Walking tasks need a live therapist.',
  },
  cognition: {
    title: 'Step-by-step support',
    condition: 'Cognitive support',
    task: 'Caregiver-assisted check',
    detail:
      'Your caregiver reads one step, then gives you time to answer. You can point instead of speaking.',
  },
};
type Profile = keyof typeof plans;
type Entry = {
  id: number;
  time: string;
  actor: string;
  kind: string;
  detail: string;
  profile: Profile;
};
type Session = {
  id: number;
  time: string;
  actor: string;
  profile: Profile;
  symptom: string;
  dailyReport?: Record<string,string>;
  status: 'Needs review' | 'Ready for review' | 'Reviewed';
  note: string;
  camera: string;
  microphone: string;
  handEvidence: HandEvidence | null;
  visualEvidence: FaceBodyEvidence[];
  visionReadiness: VisionReadinessRecord | null;
  durationSeconds: number | null;
  usability: 'Easy' | 'Some help' | 'Hard' | null;
};
type DualReview = ReturnType<typeof evaluateCheckInFixture>;
const capabilities = [
  [
    'Camera',
    'Local live preview; resolution and frame-rate settings',
    'Available with permission',
  ],
  [
    'Microphone',
    'Local sound level; no audio recording or transcription',
    'Available with permission',
  ],
  [
    'Movement',
    'Local hand and seated-body landmarks with deterministic acquisition quality',
    'Experimental hand and seated-body tracking available; no clinical score',
  ],
  [
    'Speech',
    'Task duration, pauses, articulation and clinician-approved acoustic features',
    'Requires validated speech pipeline',
  ],
  [
    'Vision review',
    'Face and body framing, missingness and evidence-linked observations',
    'Experimental local framing checks available; clinician review required',
  ],
];

export default function CareWorkspace({role='demo',initialView='provider',initialPatientId='demo-jordan',initialMission=false}:{role?:import('./access').Role;initialView?:'patient'|'provider';initialPatientId?:string;initialMission?:boolean}) {
  const testCase = useTestCase(initialPatientId);
  const [evaluationEdited,setUnsavedEvaluation]=useState(false);
  const [pendingPassage,setPendingPassage]=useState(false);
  const unsavedEvaluation=evaluationEdited||pendingPassage;
  const [pendingCloud, setPendingCloud] = useState<Record<string,unknown>|null>(null);
  const planVersionAtStart = useRef<string|null>(null);
  const [view, setView] = useState<'website' | 'patient' | 'provider'>(
    initialView,
  );
  const [baseline, setBaseline] = useState<Baseline | null>(null);
  const [clinicSection, setClinicSection] = useState<'intake' | 'billing' | 'mission' | 'review' | 'plan' | 'tools' | 'cognition' | 'system'>(initialMission?'mission':'intake');
  const [assigned, setAssigned] = useState(false);
  const home=role==='patient'||role==='caregiver';
  const onHold = (record: typeof testCase.record) => record.sessions.some(
    s => s.status === 'Needs review' || s.status === 'Reviewed — hold for reassessment',
  );
  const reviewHold = onHold(testCase.record);
  const planChanged = !!pendingCloud && pendingCloud.planVersion !== testCase.record.approved?.digest;
  const saveBlocked = planChanged || reviewHold;
  const receipt = !pendingCloud ? testCase.status
    : testCase.busy ? 'Saving your summary…'
    : planChanged ? 'The plan changed. Download this unsaved summary for your clinician.'
    : reviewHold ? 'Practice is paused. Download this unsaved summary and contact your clinic.'
    : 'Not yet saved. Keep this page open and retry below.';
  const [actor, setActor] = useState(role==='caregiver'?'Caregiver':'Patient');
  const [profile, setProfile] = useState<Profile>('ataxia');
  const [large, setLarge] = useState(false);
  const [contrast, setContrast] = useState(false);
  const [support, setSupport] = useState<string[]>([]);
  const [es,setEs]=useState(false);
  const [step, setStep] = useState(0);
  const [dailyReport, setDailyReport] = useState<Record<string,string>>({});
  const [symptom, setSymptom] = useState('');
  const [ready, setReady] = useState(false);
  const [held, setHeld] = useState(false);
  const [events, setEvents] = useState<Entry[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [dualReviews, setDualReviews] = useState<Record<number, DualReview>>(
    {},
  );
  const [notice, setNotice] = useState('');
  const updatedPlanNotice = 'Your plan changed. Read the updated care plan above before starting.';
  const [camera, setCamera] = useState('Off');
  const [cameraChoices, setCameraChoices] = useState<MediaDeviceInfo[]>([]);
  const [cameraId, setCameraId] = useState('');
  const [microphone, setMicrophone] = useState('Off');
  const [observationPanel, setObservationPanel] = useState<
    'hand' | 'face-body'
  >('face-body');
  const [level, setLevel] = useState(0);
  const [note, setNote] = useState('');
  const [scheduleError, setScheduleError] = useState('');
  const [nextSession, setNextSession] = useState('');
  const [scheduledSession, setScheduledSession] = useState('');
  const [selected, setSelected] = useState<number | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const handEvidence = useRef<HandEvidence | null>(null);
  const visualEvidence = useRef<FaceBodyEvidence[]>([]);
  const visionReadiness = useRef<VisionReadinessRecord | null>(null);
  const stopTracking = useRef<(reason: string) => void>(() => {});
  const stopFaceBodyTracking = useRef<(reason: string) => void>(() => {});
  const cameraStream = useRef<MediaStream | null>(null);
  const micStream = useRef<MediaStream | null>(null);
  const context = useRef<AudioContext | null>(null);
  const animation = useRef(0);
  const generation = useRef(0);
  const sequence = useRef(0);
  const startedAt = useRef<number | null>(null);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const plan = plans[profile];
  const instruction = es && step<3 ? [
    '¿Quién le ayuda hoy? Revise el plan con su cuidador.',
    '¿Cómo se siente hoy? Revise las seis preguntas y elija su respuesta general.',
    held?'Descanse y contacte a su equipo. No se envían avisos.':'Permanezca sentado con apoyo. Las instrucciones de cámara están en inglés. Pida ayuda si no las entiende.'
  ][step] :
    step === 0
      ? 'Who is helping with your check-in today?'
      : step === 1
        ? 'How are you feeling today?'
        : step === 2
          ? plan.detail
          : step === 3
            ? 'Stay seated. Read the instructions for the selected camera task before starting.'
            : pendingCloud ? receipt : 'Your check-in is available for review.';

  function log(kind: string, detail: string) {
    setEvents((old) => [
      ...old,
      {
        id: ++sequence.current,
        time: new Date().toISOString(),
        actor,
        kind,
        detail,
        profile,
      },
    ]);
  }
  function releaseMedia() {
    stopTracking.current?.('Devices stopped');
    stopFaceBodyTracking.current?.('Devices stopped');
    generation.current++;
    cameraStream.current?.getTracks().forEach((t) => t.stop());
    micStream.current?.getTracks().forEach((t) => t.stop());
    cameraStream.current = null;
    micStream.current = null;
    cancelAnimationFrame(animation.current);
    if (context.current) void context.current.close();
    context.current = null;
  }
  function stopMedia() {
    releaseMedia();
    setCamera('Off');
    setMicrophone('Off');
    setLevel(0);
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden) {
        stopMedia();
        window.speechSynthesis?.cancel();
      }
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      releaseMedia();
      window.speechSynthesis?.cancel();
    };
  }, []);

  useEffect(() => {
    if (view === 'patient' && step > 0) stepHeading.current?.focus();
  }, [step, view]);

  // Sync clinician-approved server snapshots into the legacy patient workflow.
  /* oxlint-disable react/react-compiler */
  useEffect(() => {
    const r=testCase.record;
    if(r.approved){
      const measurements=[];
      if(r.sara!=null&&r.sara!=='')measurements.push({name:'SARA',value:Number(r.sara),unit:'score',method:'Clinician entered',quality:'accepted'});
      if(r.tug!=null&&r.tug!=='')measurements.push({name:'TUG',value:Number(r.tug),unit:'seconds',method:'Clinician timed',quality:'accepted'});
      const evaluation={schemaVersion:1,synthetic:true,evaluationId:r.approved.digest,patientId:r.patientId,evaluatedAt:r.approved.at,source:'Reviewed connected test evaluation',profile:'ataxia',protocolVersion:'clinician-selected-test-plan-v1',setup:r.instructions,measurements};
      setBaseline({evaluation,approvedAt:r.approved.at,reviewer:r.approved.reviewer,sourceText:r.note});setProfile('ataxia');setAssigned(true);setScheduledSession(r.followupDate);setObservationPanel('face-body');
    }else{setAssigned(false);setBaseline(null);}
  }, [testCase.record, testCase.revision]);
  /* oxlint-enable react/react-compiler */
  async function selectDemoPatient(patientId:string){
    if(testCase.busy || pendingCloud || unsavedEvaluation || (step>0&&step<4))return;
    stopMedia();
    if(!await testCase.load(patientId))return;
    setSessions([]);setEvents([]);setDualReviews({});setSelected(null);
    setDailyReport({});setSymptom('');setReady(false);setHeld(false);setNote('');
    setNextSession('');setScheduledSession('');setNotice('');setStep(0);
    setActor('Patient');setClinicSection('intake');setView('provider');
    window.history.replaceState(null,'','/?patient='+encodeURIComponent(patientId)+'&workspace=provider');
    handEvidence.current=null;visualEvidence.current=[];visionReadiness.current=null;planVersionAtStart.current=null;
  }
  async function syncPending(payload:Record<string,unknown>){
    setPendingCloud(payload);if(await testCase.command('session',{session:payload}))setPendingCloud(null);
  }
  function loadPatientTestCase() {
    const sourceText = JSON.stringify(exampleEvaluation, null, 2);
    const evaluation = parseEvaluation(sourceText);
    const approvedAt = new Date().toISOString();
    setBaseline({
      evaluation,
      approvedAt,
      reviewer: 'Synthetic test fixture',
      sourceText,
    });
    setProfile(evaluation.profile as Profile);
    setAssigned(true);
    setNotice('Synthetic coordination plan loaded for usability testing.');
    setEvents((old) => [
      ...old,
      {
        id: ++sequence.current,
        time: approvedAt,
        actor: 'Test fixture',
        kind: 'Synthetic patient plan loaded',
        detail: `${evaluation.profile}-v1 linked to ${evaluation.evaluationId}.`,
        profile: evaluation.profile as Profile,
      },
    ]);
  }

  async function enable(kind: 'camera' | 'microphone') {
    if (held || step !== 3) return;
    const ticket = generation.current;
    if (kind === 'camera') {
      if (cameraStream.current || camera === 'Requesting permission') return;
      setCamera('Requesting permission');
    } else {
      if (micStream.current || microphone === 'Requesting permission') return;
      setMicrophone('Requesting permission');
    }
    try {
      const media = await navigator.mediaDevices.getUserMedia(
        kind === 'camera'
          ? {
              video: {
                ...(cameraId ? { deviceId: { exact: cameraId } } : {}),
                facingMode: { ideal: 'user' },
                width: { ideal: 1280 },
                height: { ideal: 720 },
                frameRate: { ideal: 30, max: 30 },
              },
              audio: false,
            }
          : { audio: true, video: false },
      );
      if (ticket !== generation.current) {
        media.getTracks().forEach((t) => t.stop());
        return;
      }
      if (kind === 'camera') {
        cameraStream.current = media;
        if (video.current) {
          video.current.srcObject = media;
          await video.current.play();
        }
        if (ticket !== generation.current) return;
        reportTechnical('camera_permission_denied','resolved');
        reportTechnical('camera_unavailable','resolved');
        const s = media.getVideoTracks()[0].getSettings();
        setCamera(
          `On · ${s.width ?? '?'} × ${s.height ?? '?'} · ${Math.round(s.frameRate ?? 0)} fps`,
        );
        try {
          const devices = await navigator.mediaDevices.enumerateDevices();
          if (ticket === generation.current)
            setCameraChoices(
              devices.filter((device) => device.kind === 'videoinput'),
            );
        } catch {
          /* Device enumeration is optional; the active stream remains usable. */
        }
      } else {
        micStream.current = media;
        const audio = new AudioContext();
        context.current = audio;
        await audio.resume();
        if (ticket !== generation.current) return;
        const analyser = audio.createAnalyser();
        analyser.fftSize = 256;
        audio.createMediaStreamSource(media).connect(analyser);
        const samples = new Uint8Array(analyser.fftSize);
        const tick = () => {
          analyser.getByteTimeDomainData(samples);
          const rms = Math.sqrt(
            samples.reduce((sum, n) => sum + ((n - 128) / 128) ** 2, 0) /
              samples.length,
          );
          setLevel(Math.min(100, Math.round(rms * 450)));
          animation.current = requestAnimationFrame(tick);
        };
        tick();
        setMicrophone('On · local sound level');
      }
      log('Device preview', `${kind} enabled locally; no recording or upload.`);
    } catch (error) {
      if (ticket !== generation.current) return;
      if (kind === 'camera') reportTechnical(error instanceof DOMException && error.name === 'NotAllowedError' ? 'camera_permission_denied' : 'camera_unavailable','open');
      stopMedia();
      setNotice(
        'Device unavailable or permission declined. You can still finish using the buttons.',
      );
    }
  }
  function cameraDetail(v: Session['visualEvidence'][number]) {
    const last = v.samples.at(-1);
    if (v.mode === 'face') return 'Face framing only.';
    if (v.protocol === 'head-shoulder-observation-v1') {
      return last?.usable && last.headAlignment != null
        ? `Last projected head/shoulder tilt: ${last.headAlignment.toFixed(0)}°.`
        : 'Final head/shoulder tilt unavailable.';
    }
    const angle = (side: 'left'|'right') => {
      const value = last?.usable ? last.msk?.[side] : null;
      return value == null ? 'unavailable' : `${value.toFixed(0)}°`;
    };
    return `Final projected elbows (model left/right): ${angle('left')} / ${angle('right')}. Timer tracks cues only. Motion v1 · ${movementEvidence(v.samples).description}`;
  }
  function finish(stopped = false) {
    stopTracking.current?.(stopped ? 'Safety stop' : 'Check-in finished');
    stopFaceBodyTracking.current?.(
      stopped ? 'Safety stop' : 'Check-in finished',
    );
    const row: Session = {
      id: ++sequence.current,
      time: new Date().toISOString(),
      actor,
      profile,
      symptom: symptom || 'Not reported',
      dailyReport: { ...dailyReport },
      status: checkInNeedsReview(dailyReport,symptom,stopped) ? 'Needs review' : 'Ready for review',
      note: '',
      camera,
      microphone,
      handEvidence: handEvidence.current
        ? {
            ...handEvidence.current,
            endedAt: handEvidence.current.endedAt ?? new Date().toISOString(),
            endReason: handEvidence.current.endedAt
              ? handEvidence.current.endReason
              : stopped
                ? 'Safety stop'
                : 'Check-in finished',
          }
        : null,
      visualEvidence: visualEvidence.current.map((item) => ({
        ...item,
        endedAt: item.endedAt ?? new Date().toISOString(),
        endReason: item.endedAt
          ? item.endReason
          : stopped
            ? 'Safety stop'
            : 'Check-in finished',
      })),
      visionReadiness: visionReadiness.current,
      durationSeconds:
        startedAt.current === null
          ? null
          : Math.round((performance.now() - startedAt.current) / 100) / 10,
      usability: null,
    };
    if(planVersionAtStart.current && testCase.record.consent){
      const cameraSummary=row.visualEvidence.map(v=>`${v.taskBrief?.title||v.mode}: ${v.summary.usable}/${v.summary.attempted} usable frames. ${cameraDetail(v)} ${v.endReason}. Algorithm ${v.algorithm}; model ${v.model}; SHA-256 ${v.sha256}; runtime ${v.runtime}; pixel guard ${v.pixelGuard??'not recorded'}; projection ${v.alignmentAlgorithm??v.mskAlgorithm??'not applicable'}; protocol ${v.protocol}; input ${v.width}x${v.height}, proportionally resized to ${v.inferenceMaxDimension??'original'}px; coordinates normalized, uncalibrated; scheduler ${v.frameScheduler}; started ${v.startedAt}; ended ${v.endedAt}.`).join('\n');
      void syncPending({id:crypto.randomUUID(),planVersion:planVersionAtStart.current,actor,symptom:row.symptom,dailyReport:row.dailyReport,stopped,durationSeconds:row.durationSeconds,cameraSummary:cameraSummary||'No camera measurements captured; missing evidence is not normal.'});
    }
    startedAt.current = null;
    setSessions((old) => [...old, row]);
    setSelected(row.id);
    stopMedia();
    window.speechSynthesis?.cancel();
    log(
      stopped ? 'Safety stop' : 'Check-in completed',
      stopped
        ? 'Participant requested a stop. No automatic resume; review required.'
        : 'Self-report captured; any local camera observations are experimental, not clinical measurements.',
    );
    setHeld(stopped);
    setStep(4);
    setNotice(
      stopped
        ? 'Stopped. Stay safely seated. This demo has not contacted anyone. In a US emergency, call 911 from your phone.'
        : planVersionAtStart.current ? 'Check the save status above before closing this page.' : 'Saved for this open demo. Your provider view now shows this check-in.',
    );
  }
  function switchView(next: 'website' | 'patient' | 'provider') {
    if(home)return;
    stopMedia();
    window.speechSynthesis?.cancel();
    setView(next);
    window.history.replaceState(null,'','/?patient='+encodeURIComponent(testCase.record.patientId)+'&workspace='+(next==='patient'?'patient':'provider'));
  }
  const storageControls = (<section className="care-card ce-storage"><strong>Demonstration patients · fictional records only</strong><label>Choose a saved workflow<select aria-label="Demonstration patient" value={testCase.record.patientId} disabled={testCase.busy || !!pendingCloud || unsavedEvaluation || (step>0&&step<4)} onChange={e=>void selectDemoPatient(e.target.value)}>{DEMO_PATIENTS.map(p=><option key={p.id} value={p.id}>{p.name} — {p.scenario}</option>)}<option value="demo-jordan">Jordan Ellis — existing test record</option></select></label><p>{pendingPassage?'Add or clear the pending passage before leaving the evaluation. ':unsavedEvaluation?'Unsaved evaluation: save the draft before reloading or changing patients. ':''}Save your evaluation before switching. Each patient keeps a separate plan, saved assessments, clinician reviews and billing-review packet. Finish the current check-in before changing patients.</p><output className="care-notice">{testCase.status}</output><Button variant="outline" disabled={testCase.busy || !!pendingCloud || unsavedEvaluation || (step>0&&step<4)} onClick={()=>void testCase.load(testCase.record.patientId)}>Reload saved test record</Button>{!testCase.connected&&!testCase.busy&&<p>Sign in through the private hosted site to save a fictional record. Production patient/doctor logins are not configured.</p>}{pendingCloud&&!saveBlocked&&<Button disabled={testCase.busy} onClick={()=>void syncPending(pendingCloud)}>Retry saving assessment summary</Button>}</section>);
  return (
    <div
      className={`care-app ${large ? 'care-large' : ''} ${contrast ? 'care-contrast' : ''}`}
    >
      <div className="care-banner">
        Fictional-record test · Connected summaries save privately · Camera video and audio stay on device
      </div>
      <header className="care-header">
        <div>
          <HeartPulse />
          <strong><span aria-hidden="true" style={{display:'inline-block',width:44,height:28,background:'url(/aw-gold.png) center / contain no-repeat'}} /> American Wellness</strong>
        </div>
        {view==='provider' && !unsavedEvaluation && !pendingCloud && step===0 ? <Link prefetch={false} href={'/admin?patient='+encodeURIComponent(testCase.record.patientId)} style={{fontWeight:700,textDecoration:'underline'}}>Mission Control · rooms &amp; devices</Link> : <span>Patient Monitoring Smart</span>}
      </header>
      {!home&&<nav className="care-view" aria-label="Care workspace">
        <Button variant={view === 'provider' && clinicSection === 'intake' ? 'default' : 'outline'} onClick={()=>{setClinicSection('intake');switchView('provider');}}>Initial evaluation</Button>
        <Button
          variant={view === 'website' ? 'default' : 'outline'}
          aria-current={view === 'website' ? 'page' : undefined}
          onClick={() => switchView('website')}
        >
          About the service
        </Button>
        <Button
          variant={view === 'patient' ? 'default' : 'outline'}
          aria-current={view === 'patient' ? 'page' : undefined}
          onClick={() => switchView('patient')}
        >
          Patient / caregiver
        </Button>
        <Button
          variant={view === 'provider' ? 'default' : 'outline'}
          aria-current={view === 'provider' ? 'page' : undefined}
          onClick={() => {setClinicSection('mission');switchView('provider');}}
        >
          Doctor workspace
        </Button>
      </nav>}
      {view === 'patient' && <div className="care-access-bar"><Button variant="outline" aria-pressed={es} onClick={()=>{window.speechSynthesis?.cancel();setEs(!es);}}>{es?'English':'Español · registro diario'}</Button>
      <details><summary>{es?'Control por voz':'Wellness assistant · voice or text'}</summary><p>{es?'Bienestar letra grande · Bienestar alto contraste · Bienestar pantalla normal':'Ask “Wellness how do I set up the camera?” · Wellness bigger text · Wellness high contrast'}</p><VoiceControls display={(size,high)=>{setLarge(size);setContrast(high)}} key={String(es)+String(step===4)} es={es} scope={`${view}-${step===4?'complete':'active'}`} answerDaily={(q,a)=>{
        const key=DAILY_DOMAINS[q-1][0];
        setDailyReport(old=>({...old,[key]:DAILY_ANSWERS[a]}));
        return es?['Sin respuesta','Sin cambios','Nuevo o peor','No sé / necesito ayuda'][a]:DAILY_ANSWERS[a];
      }}/></details></div>}
      {view === 'website' && <AboutCare navigate={switchView} />}
      {view === 'provider' && <section className="care-clinic-heading">
        <p className="care-eyebrow">DOCTOR WORKSPACE</p>
        <h1>{clinicSection === 'intake' ? 'Initial evaluation' : clinicSection === 'mission' ? 'Mission control' : testCase.record.alias} <span>{clinicSection === 'mission' ? 'Clinician & billing demonstration' : 'Live demo patient'}</span></h1>
        {clinicSection !== 'mission' && <p>{baseline ? 'Baseline reviewed' : 'Baseline needs review'} · {assigned ? plan.title : 'Plan not assigned'}</p>}
        <WorkflowHelp scope="provider" choices={([['intake','Initial evaluation'],['mission','Mission control'],['billing','Billing handoff'],['review','Live demo review'],['tools','Tools & activity'],['system','System health'],['cognition','Cognitive assessments']] as const).map(([id,label])=>({label,run:()=>setClinicSection(id)}))}/>
        <nav className="care-clinic-nav" aria-label="Doctor workspace sections">
          {([['intake', 'Initial evaluation'], ['mission', 'Mission control'], ['cognition', 'Cognitive assessments'], ['billing', 'Billing handoff'], ['review', 'Live demo review'], ['plan', 'Legacy JSON import'], ['tools', 'Tools & activity'], ['system', 'System health']] as const).map(([id, label]) => <Button key={id} variant={clinicSection === id ? 'default' : 'outline'} aria-current={clinicSection === id ? 'page' : undefined} onClick={() => setClinicSection(id)}>{label}</Button>)}
        </nav>
      </section>}
      {view === 'provider' && storageControls}

      {view === 'provider' && clinicSection === 'system' && <SystemHealth />}
      {view === 'provider' && clinicSection === 'cognition' && <CognitiveAssessments key={testCase.record.patientId} patientId={testCase.record.patientId} alias={testCase.record.alias} />}
      {!home&&<><div hidden={view !== 'provider' || clinicSection !== 'intake'}><InitialEvaluation onPending={setPendingPassage} key={`${testCase.record.patientId}:${testCase.revision}`} record={testCase.record} busy={testCase.busy} connected={testCase.connected} active={view==='provider'&&clinicSection==='intake'} onDirty={()=>setUnsavedEvaluation(true)} save={async(action,payload)=>{const saved=await testCase.command(action,payload);if(saved)setUnsavedEvaluation(false);return saved;}} onPatient={()=>{setStep(0);switchView('patient');}}/></div>
      <div hidden={view !== 'provider' || !['mission','billing'].includes(clinicSection)} className="care-provider"><ConnectedCase key={testCase.record.patientId} record={testCase.record} watch={role==='doctor'&&view==='provider'&&clinicSection==='mission'&&!unsavedEvaluation&&testCase.connected} revision={testCase.revision} busy={testCase.busy||unsavedEvaluation} reload={()=>void testCase.load(testCase.record.patientId)} command={testCase.command} onEvaluation={()=>setClinicSection('intake')}/></div>
      <div hidden={view !== 'provider' || clinicSection !== 'mission'}>
        <details className="care-provider care-settings"><summary>Explore historical sample charts · separate fictional data</summary><MissionControl liveCount={sessions.length} onLive={() => switchView('patient')} onReview={() => setClinicSection('review')} /></details>
      </div>
      <div hidden={view !== 'provider' || clinicSection !== 'plan'}>
        <div className="care-provider">
          <section className="care-pathway"><h2>Begin with the physician baseline</h2><p>Review the evaluation, confirm consent and support, then assign the follow-up plan. Home observations should answer the clinical goals set here.</p><ol><li>Physician evaluation</li><li>Baseline & goals</li><li>Assigned home tasks</li><li>Trend review</li><li>Reassessment</li></ol></section>
          <fieldset disabled={testCase.revision>0 || testCase.record.patientId!=='demo-jordan'}><ClinicIntake
            baseline={baseline}
            setBaseline={setBaseline}
            assigned={assigned}
            onAssign={(value) => {
              setProfile(value);
              setAssigned(true);
            }}
            audit={(kind, detail) =>
              setEvents((old) => [
                ...old,
                {
                  id: ++sequence.current,
                  time: new Date().toISOString(),
                  actor: 'Demo clinic',
                  kind,
                  detail,
                  profile,
                },
              ])
            }
          /></fieldset>
          <details className="care-card care-report-export"><summary>Export the demo case</summary>
            <h2>Transfer & reporting</h2>
            <p>
              Export the synthetic case with its approved baseline, check-ins,
              review notes and activity history. This JSON download is a
              portable demo record, not an EHR submission.
            </p>
            <Button
              disabled={!baseline && !sessions.length}
              onClick={() =>
                downloadJson('american-wellness-case-report.json', {
                  schemaVersion: 1,
                  synthetic: true,
                  syntheticPatient: true,
                  containsLiveCameraEvidence: sessions.some(
                    (session) =>
                      session.handEvidence !== null ||
                      session.visualEvidence.length > 0,
                  ),
                  containsUsableLiveCameraEvidence: sessions.some(
                    (session) =>
                      (session.handEvidence?.summary.usable ?? 0) > 0 ||
                      session.visualEvidence.some(
                        (item) => item.summary.usable > 0,
                      ),
                  ),
                  exportedAt: new Date().toISOString(),
                  patientId: testCase.record.patientId,
                  baseline,
                  assignedPlan: assigned ? `${profile}-v1` : null,
                  sessions,
                  nextCheckIn: scheduledSession || null,
                  dualReviews,
                  events,
                  limitations: [
                    'Session-local demonstration',
                    'No authenticated clinical signatures',
                    'Local hand, face and body tracking are experimental; no clinical interpretation or speech model',
                    'Synthetic patient identity; each camera observation is explicitly labelled live, not synthetic',
                  ],
                })
              }
            >
              Export case report
            </Button>
          </details>
        </div>
      </div>
      </>}{view === 'website' ? null : view === 'patient' ? (
        <main className={`care-patient ${step === 3 ? "care-practice-page" : ""}`}>
          <div className="care-greeting">
            <p>YOUR DAILY CHECK-IN</p>
            <h1>{step === 3 ? "Your camera practice" : actor === 'Caregiver' ? `Helping ${testCase.record.alias} today` : `Hello, ${testCase.record.alias}.`}</h1>
            <span>{actor === 'Caregiver' ? `Help with setup. Let ${testCase.record.alias} answer when possible.` : 'One step at a time. Take as long as you need.'}</span>
          </div>
          <ol className="care-journey" aria-label="Your check-in stages">
            {['Check in', 'Camera practice', 'Finish'].map((label, index) => <li key={label} aria-current={(step < 3 ? 0 : step === 3 ? 1 : 2) === index ? 'step' : undefined}><span>{index + 1}</span>{label}</li>)}
          </ol>
          <output className="care-patient-receipt" aria-live="polite">{receipt}</output>
          {pendingCloud&&<>{!saveBlocked&&<Button onClick={()=>void syncPending(pendingCloud)} disabled={testCase.busy}>Retry saving assessment summary</Button>}<Button variant="outline" onClick={()=>downloadJson('unsaved-test-assessment.json',{testOnly:true,patientId:testCase.record.patientId,assessment:pendingCloud})}>Download unsaved test summary</Button>{saveBlocked&&<p>Ask your clinic to review this summary before another check-in.</p>}</>}
          {testCase.record.approved && <details className="care-settings" open={notice===updatedPlanNotice}><summary>Your care plan · {testCase.record.frequency}</summary><p>{testCase.record.instructions}</p><p>{testCase.record.goals}</p><p>Tasks: {testCase.record.tasks.map(id=>PLAN_OPTIONS.find(t=>t.id===id)?.label).join(' · ')}</p><p>{testCase.record.clinicalPlan}</p><p>Reviewed by {testCase.record.approved.reviewer} · Follow-up {testCase.record.followupDate}</p></details>}
          {step === 0 && <section className="care-today" aria-label="Today’s plan"><h2>Today’s plan</h2><strong>{assigned ? (testCase.record.approved?testCase.record.tasks.map(id=>PLAN_OPTIONS.find(t=>t.id===id)?.label).join(' · '):plan.task) : 'Waiting for your care plan'}</strong><p>{assigned ? 'Seated camera setup and a short check-in. This demo does not prescribe exercises.' : 'Your doctor sets the goals and assigns what to do at home.'}</p><span>Next check-in: {scheduledSession ? (scheduledSession.length===10?scheduledSession:new Date(scheduledSession).toLocaleString()) : 'To be arranged by your care team'}</span></section>}
          <details className="care-settings">
            <summary>Make this easier to use</summary>
            <label>
              <input
                type="checkbox"
                checked={large}
                onChange={(e) => setLarge(e.target.checked)}
              />{' '}
              Larger text
            </label>
            <label>
              <input
                type="checkbox"
                checked={contrast}
                onChange={(e) => setContrast(e.target.checked)}
              />{' '}
              Higher contrast
            </label>
            {[
              'Vision support',
              'Hearing support',
              'Speech support',
              'Hand-control support',
            ].map((item) => (
              <label key={item}>
                <input
                  type="checkbox"
                  checked={support.includes(item)}
                  onChange={(e) =>
                    setSupport((old) =>
                      e.target.checked
                        ? [...old, item]
                        : old.filter((x) => x !== item),
                    )
                  }
                />
                {item}
              </label>
            ))}
            <p>
              {support.includes('Speech support')
                ? 'Every answer can be given with a button. Speaking is optional. '
                : ''}
              {support.includes('Hearing support')
                ? 'All instructions appear as text. No sound is required. '
                : ''}
              {support.includes('Hand-control support')
                ? 'Use a single tap or keyboard. No dragging, timers, or precision gestures. '
                : ''}
              {support.includes('Vision support')
                ? 'Use Larger text, Higher contrast, or Read this step.'
                : ''}
            </p>
          </details>
          <section className="care-card" aria-labelledby="step-title">
            <div className="care-step">
              Step {Math.min(step + 1, 5)} of 5{' '}
              <span>{held || reviewHold ? 'Stopped for review' : plan.title}</span>
            </div>
            <progress max="5" value={step + 1} aria-label="Check-in progress" />
            <h2 id="step-title" ref={stepHeading} tabIndex={-1}>
              {
                es?['Antes de empezar','¿Cómo se siente?','Preparación','Cámara',pendingCloud?'Pendiente de guardar':'Registro terminado'][step]:[
                  'Let’s get comfortable',
                  'How are you feeling?',
                  'Get ready',
                  'Camera practice',
                  held ? 'You can rest now' : pendingCloud ? 'Your check-in needs saving' : 'Check-in finished',
                ][step]
              }
            </h2>
            <p>{instruction}</p>
            <Button data-voice-label="Read this step"
              variant="outline"
              onClick={() => {
                if (!window.speechSynthesis) {
                  setNotice(
                    'Read-aloud is unavailable. The instructions are written above.',
                  );
                  return;
                }
                window.speechSynthesis.cancel();
                const utterance=new SpeechSynthesisUtterance(instruction);
                utterance.lang=es&&step<3?'es-ES':'en-US';
                window.speechSynthesis.speak(utterance);
              }}
            >
              <Volume2 /> {es?'Leer instrucciones':'Read this step'}
            </Button>
            {step === 0 && (
              <>
                <div className="care-choices">
                  {(home?[actor]:['Patient', 'Caregiver']).map((role) => (
                    <Button
                      key={role}
                      variant={actor === role ? 'default' : 'outline'}
                      aria-pressed={actor === role}
                      onClick={() => setActor(role)}
                    >
                      <Users />
                      {role === 'Patient'
                        ? 'I am the patient'
                        : 'I am the caregiver'}
                    </Button>
                  ))}
                </div>
                {actor === 'Caregiver' && (
                  <p className="care-hint">
                    Answers will be marked “Caregiver reported.” Read each question aloud if helpful. Choose “I need help answering” when you are unsure. {home?'You are helping the patient assigned to your account.':'Use fictional information only.'}
                  </p>
                )}
                <p>
                  <strong>
                    {assigned
                      ? `Assigned plan: ${plan.condition}`
                      : 'Your care plan is waiting for clinic setup.'}
                  </strong>
                </p>
                {role==='demo' && !assigned && (
                  <div className="care-test-case">
                    <strong>Patient usability test</strong>
                    <p>
                      Load a synthetic coordination plan to test this patient
                      experience without entering clinic information.
                    </p>
                    <Button variant="outline" disabled={testCase.revision>0 || testCase.record.patientId!=='demo-jordan'} onClick={loadPatientTestCase}>
                      Load synthetic test plan
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => { setClinicSection('plan'); switchView('provider'); }}
                    >
                      Set up the full clinic demo
                    </Button>
                  </div>
                )}
                {role==='doctor'&&<output>Patient preview only. Use the assigned patient or caregiver account to start a check-in.</output>}{home&&(!testCase.connected||reviewHold||!testCase.record.approved)&&<Button disabled={testCase.busy} onClick={()=>void testCase.load(testCase.record.patientId)}>Refresh care plan</Button>}{reviewHold&&<output>Your care team needs to review a previous check-in. Practice is paused. Contact your clinic directly. This demo sends no alerts.</output>}
                <Button
                  data-voice-label="Start my check-in" disabled={role==='doctor'||(home&&!testCase.connected)||!assigned||!!pendingCloud||testCase.busy||reviewHold}
                  className="care-primary"
                  onClick={async () => {
                    if (home) {
                      const current = await testCase.load(testCase.record.patientId);
                      if (!current || !current.approved || onHold(current)) return;
                      if (current.approved.digest !== testCase.record.approved?.digest) {
                        setNotice(updatedPlanNotice);
                        return;
                      }
                    }
                    setDailyReport({});setSymptom('');setReady(false);setHeld(false);setNotice('');
                    handEvidence.current = null;
                    visualEvidence.current = [];
                    visionReadiness.current = null;
                    startedAt.current = performance.now();
                    planVersionAtStart.current = testCase.record.approved?.digest??null;
                    log(
                      'Check-in started',
                      `${actor} selected; plan ${profile}-v1; baseline ${baseline?.evaluation.evaluationId}.`,
                    );
                    setStep(1);
                  }}
                >
                  {es?'Iniciar registro':'Start my check-in'} <ArrowRight />
                </Button>
              </>
            )}
            {step === 1 && (
              <><section className="care-task-brief" lang={es?'es':'en'}>
                <h3>{es?'Cambios en las últimas 24 horas':'Changes over the past 24 hours'}</h3>
                <p>{es?'Si no sabe, deje la pregunta sin responder. Revise sus respuestas antes de continuar.':'Patient or caregiver report. Leave an answer unreported if unknown. Check your answers before continuing.'}</p>
                <div className="care-daily-fields">{DAILY_DOMAINS.map(([key,label],i)=><label key={key}>{i+1}. {es?['Equilibrio o coordinación de las manos','Caídas o casi caídas','Habla o dificultad para tragar','Cansancio o tolerancia a la actividad','Actividades diarias o ayuda necesaria','Medicamentos o efectos no deseados'][i]:label}
                  <select data-question={i+1} value={dailyReport[key]??'Not reported'} onChange={e=>{const value=e.currentTarget.value;setDailyReport(old=>({...old,[key]:value}));}}>
                    {DAILY_ANSWERS.map((answer,j)=><option key={answer} value={answer}>{es?['Sin respuesta','Sin cambios','Nuevo o peor','No sé / necesito ayuda'][j]:answer}</option>)}
                  </select></label>)}</div>
                <p>{es?'Los cambios preocupantes o las dudas pausan la práctica. Esta demo no avisa a la clínica. Contacte a su equipo directamente. En caso de emergencia, llame al número local de emergencias.':'New concerns or uncertainty pause camera practice for review. This demo does not notify your clinic. Contact your care team directly. For an emergency, call your local emergency number.'}</p>
              </section>
              <div className="care-choices">
                {[
                  'About the same',
                  'Better today',
                  'Something feels worse',
                  'I need help answering',
                ].map((answer,index) => (
                  <Button data-voice-label={answer}
                    variant="outline"
                    key={answer}
                    onClick={() => {
                      setSymptom(answer);
                      log('Symptom report', answer);
                      if (checkInNeedsReview(dailyReport,answer)) {
                        setHeld(true);
                        setNotice(
                          'Please stop here and contact your care team. This demonstration sends no notification.',
                        );
                      }
                      setStep(2);
                    }}
                  >
                    {es?['Igual','Mejor','Peor','Ayuda para responder'][index]:answer}
                  </Button>
                ))}
              </div></>
            )}
            {step === 2 && (
              <>
                {held ? (
                  <>
                    <p className="care-alert">
                      {es?'Su informe requiere revisión. Descanse sin usar la cámara.':'Your report needs review. Skip the device check and rest.'}
                    </p>
                    <Button
                      className="care-primary"
                      data-voice-label="Finish and flag for review" onClick={() => finish(true)}
                    >
                      {es?'Marcar para revisión':'Finish and flag for review'}
                    </Button>
                  </>
                ) : (
                  <>
                    <label className="care-ready">
                      <input
                        type="checkbox"
                        checked={ready}
                        onChange={(e) => setReady(e.target.checked)}
                      />
                      {es?'El paciente está sentado con apoyo y su cuidador está presente.':actor === 'Caregiver'
                        ? 'The patient is seated and I am ready to help.'
                        : 'I am safely seated and my caregiver is here.'}
                    </label>
                    <Button
                      data-voice-label="Continue" disabled={!ready}
                      className="care-primary"
                      onClick={() => {
                        log(
                          'Readiness confirmed',
                          'Seated with caregiver support.',
                        );
                        setStep(3);
                      }}
                    >
                      {es?'Continuar':'Continue'} <ArrowRight />
                    </Button>
                  </>
                )}
              </>
            )}
            {step === 3 && (
              <>
                <div className="care-practice-grid">
                <div className="care-camera-stage">
                <div className="care-choices">
                  <Button className="care-primary" disabled={camera !== 'Off'} onClick={() => void enable('camera')}><Camera /> Open camera</Button>
                  <Button variant="outline" onClick={stopMedia}>Turn camera off</Button>
                </div>
                <div className="care-preview">
                  <div ref={overlay} className="care-camera-overlay" />
                  <video
                    ref={video}
                    muted
                    playsInline
                    aria-label="Your local camera preview"
                  />
                  <span>{camera === 'Off' ? 'Camera is off' : camera}</span>
                </div>
                <p className="care-hint">Camera stays on this device. No video is recorded or uploaded.</p>
                </div>
                <div className="care-practice-guide">
                  <h3>Follow these steps</h3>
                  <ol><li>Stay seated with your caregiver nearby.</li><li>Place your device on a stable stand and open the camera.</li><li>Choose an assigned task below. Follow its setup instructions, then confirm you are ready.</li></ol>
                {profile === 'ataxia' && (
                  <div className="care-choices care-observation-tabs">
                    <Button
                      variant={
                        observationPanel === 'hand' ? 'default' : 'outline'
                      }
                      aria-pressed={observationPanel === 'hand'}
                      disabled={!!testCase.record.approved}
                      onClick={() => setObservationPanel('hand')}
                    >
                      Hand observation
                    </Button>
                    <Button
                      variant={
                        observationPanel === 'face-body' ? 'default' : 'outline'
                      }
                      aria-pressed={observationPanel === 'face-body'}
                      onClick={() => setObservationPanel('face-body')}
                    >
                      Face / MSK tracking
                    </Button>
                  </div>
                )}
                {profile === 'ataxia' && !testCase.record.approved && observationPanel === 'hand' && (
                  <HandTracking
                    video={video}
                    cameraOn={camera.startsWith('On')}
                    evidence={handEvidence}
                    shutdown={stopTracking}
                  />
                )}
                {(profile !== 'ataxia' || observationPanel === 'face-body') && (
                  <FaceBodyTracking
                    key={testCase.record.approved?.digest??'fixture'}
                    video={video}
                    cameraOn={camera.startsWith('On')}
                    evidence={visualEvidence}
                    shutdown={stopFaceBodyTracking}
                    overlay={overlay}
                    allowedTasks={testCase.record.approved ? testCase.record.tasks : undefined}
                  />
                )}
                </div></div>
                <TrainingExamples />
                <details className="care-settings"><summary>Camera settings and optional device checks</summary>
                  <p>For consistent framing, turn off auto-framing, background blur, filters and digital zoom. Ask your caregiver to position the camera.</p>
                  {cameraChoices.length > 0 && <label className="care-field">Camera (turn camera off to change)<select value={cameraId} disabled={camera !== 'Off'} onChange={(e) => setCameraId(e.target.value)}><option value="">Browser default</option>{cameraChoices.map((device, index) => <option key={device.deviceId} value={device.deviceId}>{device.label || `Camera ${index + 1}`}</option>)}</select></label>}
                  <Button variant="outline" disabled={microphone !== 'Off'} onClick={() => void enable('microphone')}><Mic /> Optional microphone</Button>
                  <label className="care-field">Microphone: {microphone}<meter min="0" max="100" value={level} aria-label="Relative local sound level" /></label>
                  <Button variant="outline" onClick={stopMedia}>Turn all devices off</Button>
                                  <VisionEngineCheck
                  patient
                  onComplete={(record) => {
                    visionReadiness.current = record;
                    log(
                      'Device vision readiness checked',
                      `${record.recommendation.id}; camera stayed off.`,
                    );
                  }}
                />
                <section
                  className="care-patient-devices"
                  aria-label="Blood pressure and weight device status"
                >
                  <strong>Blood pressure and weight device status</strong>
                  <p>
                    No cuff or scale is assigned in this synthetic demo. A
                    production device would transmit automatically after office
                    enrollment. Do not type or copy a reading here.
                  </p>
                  <div>
                    <span>Blood-pressure cuff · not connected</span>
                    <span>Weight scale · not connected</span>
                  </div>
                </section>

                </details>
                <Button className="care-primary" onClick={() => finish()}>
                  Finish and view results <ShieldCheck />
                </Button>
              </>
            )}
            {step === 4 && (
              <>
                <div className="care-complete">
                  <ShieldCheck />
                  <strong>
                    {es?(pendingCloud?'Pendiente de guardar':held?'Marcado para revisión':'Registro terminado'):pendingCloud ? 'Not yet saved' : held ? 'Flagged for review' : 'Check-in finished'}
                  </strong>
                  <p>
                    {symptom || 'No symptom answer recorded'} · {actor} reported
                  </p>
                </div>
                {sessions.some((session) => session.id === selected) && (
                  <div className="care-usability">
                    <strong>Was this check-in easy to complete?</strong>
                    <div className="care-choices">
                      {(['Easy', 'Some help', 'Hard'] as const).map(
                        (answer) => (
                          <Button
                            key={answer}
                            variant={
                              sessions.find(
                                (session) => session.id === selected,
                              )?.usability === answer
                                ? 'default'
                                : 'outline'
                            }
                            aria-pressed={
                              sessions.find(
                                (session) => session.id === selected,
                              )?.usability === answer
                            }
                            onClick={() => {
                              if (selected === null) return;
                              setSessions((old) =>
                                old.map((session) =>
                                  session.id === selected
                                    ? { ...session, usability: answer }
                                    : session,
                                ),
                              );
                              log('Usability feedback', answer);
                              setNotice(
                                'Thank you. Your test feedback was saved in this open demo.',
                              );
                            }}
                          >
                            {answer}
                          </Button>
                        ),
                      )}
                    </div>
                  </div>
                )}
                {!home && <Button
                  className="care-primary"
                  disabled={!!pendingCloud}
                  onClick={() => {setClinicSection('mission');switchView('provider');}}
                >
                  See it in the provider demo
                </Button>}
                <section className="care-result-summary"><h3>{es?(pendingCloud?(saveBlocked?'Se necesita revisión de la clínica':'Mantenga abierta la página hasta que se guarde el informe'):testCase.record.approved?'Informe guardado para revisión':'Resultados disponibles en esta página'):pendingCloud?(saveBlocked?'Summary needs clinic review':'Keep this page open until your summary is saved'):testCase.record.approved?'Summary saved for clinic review':'Results available in this page'}</h3><p>{es?'Solo se muestran informes guardados en la clínica. Esta demo no envía avisos. Si necesita ayuda, contacte a su clínica directamente.':'Only saved summaries appear in the clinic record. This demo sends no alerts. Contact your clinic directly if you need help.'}</p><p>{sessions.find((s) => s.id === selected)?.visualEvidence.reduce((total, item) => total + item.summary.usable, 0) ?? 0} usable face/body frames. Missing measurements are not a health score.</p><p><strong>Clinician follow-up:</strong> {scheduledSession ? (scheduledSession.length===10?scheduledSession:new Date(scheduledSession).toLocaleString()) : "Awaiting care-team schedule."} Follow your clinician’s written plan. Do not repeat an exercise because of an AI score.</p></section>
                {!held && !reviewHold && !pendingCloud && (
                  <Button
                    variant="outline"
                    disabled={!!pendingCloud}
                    onClick={() => {
                      setStep(0);
                      setReady(false);
                      setSymptom('');
                      setNotice('');
                    }}
                  >
                    Restart the synthetic camera test
                  </Button>
                )}
              </>
            )}
            <output className="care-notice">{notice}</output>
          </section>
          {step > 0 && step < 4 && (
            <div className="care-stop">
              <Button data-voice-label="Stop · I need help" variant="destructive" onClick={() => finish(true)}>
                <Hand /> {es?'Alto · necesito ayuda':'Stop · I need help'}
              </Button>
              <span>Always available. No speech required.</span>
            </div>
          )}
          {!home&&step===0&&<details className="care-settings"><summary>Demo patient and saved record</summary>{storageControls}</details>}
          <p className="care-footnote">
            Connected summaries save to your private test record when an approved plan is active. Legacy fixture checks stay in this page. No clinician is notified.
          </p>
        </main>
      ) : (
        <main className="care-provider" hidden={['mission','intake','billing','cognition','system'].includes(clinicSection)}>
          <div hidden={clinicSection !== 'review'}>
          <div className="care-greeting">
            <p>PATIENT REVIEW</p>
            <h2>What needs your attention?</h2>
            <span>
              {testCase.record.alias} · Synthetic patient · Review before interpretation
            </span>
          </div>
          <div className="care-stats">
            <div>
              <strong>{sessions.length}</strong>
              <span>Check-ins</span>
            </div>
            <div>
              <strong>
                {sessions.filter((s) => s.status === 'Needs review').length}
              </strong>
              <span>Safety flags</span>
            </div>
            <div>
              <strong>
                {sessions.filter((s) => s.status !== 'Reviewed').length}
              </strong>
              <span>Awaiting review</span>
            </div>
            <div>
              <strong>
                {sessions.filter((s) => s.usability !== null).length}
              </strong>
              <span>Usability responses</span>
            </div>
          </div>
          <ProviderVisualSummary sessions={sessions} baseline={baseline} />
          <section className="care-domain-panel" aria-label="Clinical outcome domains"><h2>Baseline and follow-up</h2><p>Review each domain against the physician’s goals. Camera quality is not a clinical outcome.</p><div className="care-domain-grid">{[
            ['Neurologic', 'SARA · coordination · speech', 'No validated neurologic follow-up recorded'],
            ['Mobility', 'Gait · transfers · assistance', 'Review imported measures; mobility baseline and follow-up are not inferred'],
            ['Safety', 'Falls · near-falls · home support', sessions.some(s => s.status === 'Needs review') ? 'Check-in flagged for review below' : 'No structured fall assessment recorded'],
            ['Function', 'Daily activities · caregiver support', 'No functional outcome recorded'],
            ['Tolerance', 'Fatigue · exertion · recovery', sessions.length ? 'Reported symptoms available in the review queue' : 'Awaiting patient check-in'],
          ].map(([title, detail, state]) => <article key={title}><h3>{title}</h3><p>{detail}</p><span>{state}</span></article>)}</div><Button variant="outline" onClick={() => setClinicSection('plan')}>Review baseline & assigned plan</Button></section>
          </div>
          <div hidden={clinicSection !== 'tools'}>
          <ClinicalExplainer />
          <TrainingExamples clinic />
          <DeviceReadiness
            audit={(kind, detail) =>
              setEvents((old) => [
                ...old,
                {
                  id: ++sequence.current,
                  time: new Date().toISOString(),
                  actor: 'Demo clinic',
                  kind,
                  detail,
                  profile,
                },
              ])
            }
          />
          <VisionEngineCheck />
          </div>
          <div hidden={clinicSection !== 'review'}>
          <div className="care-provider-grid">
            <section className="care-card">
              <h2>
                <ClipboardList /> Review queue
              </h2>
              {!sessions.length && (
                <p>
                  No check-ins yet. Complete the patient flow to create an
                  evidence record.
                </p>
              )}
              {[...sessions].sort((a, b) => Number(b.status === 'Needs review') - Number(a.status === 'Needs review') || b.id - a.id).map((s) => (
                <button
                  className="care-session"
                  aria-pressed={selected === s.id}
                  key={s.id}
                  onClick={() => {
                    setSelected(s.id);
                    setNote('');
                  }}
                >
                  <strong>{plans[s.profile].condition}</strong>
                  <span>
                    {s.status} · {s.actor} reported
                  </span>
                  <span>{s.symptom}</span>
                  <small>{new Date(s.time).toLocaleString()}</small>
                </button>
              ))}
            </section>
            <section className="care-card">
              <h2>Evidence & disposition</h2>
              {sessions
                .filter((s) => s.id === selected)
                .map((s) => (
                  <div key={s.id}>
                    <h3>Daily concerns · past 24 hours</h3><p>{s.actor} report. Repeated reports may describe the same event; do not sum as incident counts.</p><dl className="care-evidence">{DAILY_DOMAINS.map(([key,label])=><div key={key}><dt>{label}</dt><dd>{s.dailyReport?.[key]??'Not reported'}</dd></div>)}</dl>
                    <dl className="care-evidence">
                      <dt>Reported change</dt>
                      <dd>{s.symptom}</dd>
                      <dt>Source</dt>
                      <dd>{s.actor} · synthetic patient demo</dd>
                      <dt>Protocol</dt>
                      <dd>
                        {s.profile}-v1 · {plans[s.profile].task}
                      </dd>
                      <dt>Camera at completion</dt>
                      <dd>{s.camera}</dd>
                      <dt>Microphone at completion</dt>
                      <dd>{s.microphone}</dd>
                      <dt>Camera acquisition evidence</dt>
                      <dd>
                        {s.handEvidence || s.visualEvidence.length
                          ? `Local experimental camera observations: ${[
                              s.handEvidence ? 'hand' : '',
                              ...s.visualEvidence.map((item) => item.mode),
                            ]
                              .filter(Boolean)
                              .join(', ')}`
                          : 'Not acquired'}
                      </dd>
                      <dt>Patient-device vision check</dt>
                      <dd>
                        {s.visionReadiness
                          ? `${s.visionReadiness.recommendation.label} · ${new Date(s.visionReadiness.capabilities.checkedAt).toLocaleString()}`
                          : 'Not run'}
                      </dd>
                      <dt>Review state</dt>
                      <dd>{s.status}</dd>
                      <dt>Check-in duration</dt>
                      <dd>
                        {s.durationSeconds === null
                          ? 'Not captured'
                          : `${s.durationSeconds.toFixed(1)} seconds`}{' '}
                        · usability timing only
                      </dd>
                      <dt>Usability response</dt>
                      <dd>{s.usability ?? 'Not provided'}</dd>
                    </dl>
                    {s.handEvidence && (
                      <HandAnalytics evidence={s.handEvidence} />
                    )}
                    {s.visualEvidence.map((item) => (
                      <FaceBodyAnalytics
                        key={`${s.id}-${item.mode}-${item.startedAt}`}
                        evidence={item}
                      />
                    ))}
                    {s.note && (
                      <blockquote>
                        {s.note}
                        <footer>Demo clinician disposition</footer>
                      </blockquote>
                    )}
                    <section
                      className="care-dual-review"
                      aria-label="Dual-review pipeline test"
                    >
                      <h3>Independent result double-check</h3>
                      <p>
                        Scripted local test reviewers inspect evidence state
                        independently. They do not diagnose, interpret treatment
                        effect, or approve a clinical result.
                      </p>
                      <Button
                        variant="outline"
                        onClick={() => {
                          const review = evaluateCheckInFixture({
                            safetyHold: s.status === 'Needs review',
                            actor: s.actor,
                            symptom: s.symptom,
                            profile: s.profile,
                            protocol: `${s.profile}-v1`,
                            handEvidence: s.handEvidence,
                            visualEvidence: s.visualEvidence,
                            visionReadiness: s.visionReadiness,
                          });
                          setDualReviews((old) => ({ ...old, [s.id]: review }));
                          setEvents((old) => [
                            ...old,
                            {
                              id: ++sequence.current,
                              time: new Date().toISOString(),
                              actor: 'Dual-review test fixture',
                              profile: s.profile,
                              kind: 'Independent evidence check',
                              detail: `Check-in ${s.id}: ${review.comparator.status}; ${review.comparator.reason}`,
                            },
                          ]);
                        }}
                      >
                        Run independent double-check
                      </Button>
                      {dualReviews[s.id] && (
                        <div className="care-review-results" aria-live="polite">
                          <article>
                            <strong>Pass A · evidence synthesis</strong>
                            <p>{dualReviews[s.id].agentA.summary}</p>
                          </article>
                          <article>
                            <strong>Pass B · blinded verification</strong>
                            <p>{dualReviews[s.id].agentB.summary}</p>
                          </article>
                          <p
                            className={
                              dualReviews[s.id].comparator.status === 'held'
                                ? 'care-alert'
                                : 'care-hint'
                            }
                          >
                            <strong>
                              {dualReviews[s.id].comparator.status === 'held'
                                ? 'Held for qualified review.'
                                : 'Ready for clinician review.'}
                            </strong>{' '}
                            {dualReviews[s.id].comparator.reason}
                          </p>
                        </div>
                      )}
                    </section>
                    {s.status !== 'Reviewed' && (
                      <>
                        <label className="care-field">
                          Demo clinician note
                          <textarea
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            placeholder="Document the review and next action."
                          />
                        </label>
                        <output>{scheduleError}</output>
                        <label className="care-field">Next check-in time (optional, this device’s timezone)<input type="datetime-local" value={nextSession} onInput={(e) => setNextSession(e.currentTarget.value)} /></label>
                        <Button
                          disabled={!note.trim() || (!!nextSession && (!Number.isFinite(Date.parse(nextSession))))}
                          onClick={() => {
                            if (nextSession && Date.parse(nextSession) <= Date.now()) {
                              setScheduleError('Choose a future check-in time before saving the review.');
                              return;
                            }
                            setScheduleError('');
                            setSessions((old) =>
                              old.map((row) =>
                                row.id === s.id
                                  ? {
                                      ...row,
                                      status: 'Reviewed',
                                      note: note.trim(),
                                    }
                                  : row,
                              ),
                            );
                            setEvents((old) => [
                              ...old,
                              {
                                id: ++sequence.current,
                                time: new Date().toISOString(),
                                actor: 'Demo clinician',
                                profile: s.profile,
                                kind: 'Review recorded',
                                detail: `Check-in ${s.id}: ${note.trim()}`,
                              },
                            ]);
                            if (nextSession && Date.parse(nextSession) > Date.now()) {
                              const scheduledAt = new Date(nextSession).toISOString();
                              setScheduledSession(scheduledAt);
                              setEvents((old) => [...old, {id: ++sequence.current, time: new Date().toISOString(), actor: 'Demo clinician', profile: s.profile, kind: 'Next check-in scheduled', detail: scheduledAt}]);
                              setNextSession('');
                            }
                            setNote('');
                          }}
                        >
                          Record demo review
                        </Button>
                        <p className="care-hint">
                          Review records a disposition; it does not clear a
                          patient safety stop or authorize treatment.
                        </p>
                      </>
                    )}
                  </div>
                ))}
              {selected === null && (
                <p>Select a check-in to inspect its sources.</p>
              )}
            </section>
          </div>
          </div>
          <div hidden={clinicSection !== 'tools'}>
          <section className="care-card">
            <h2>Monitoring capabilities</h2>
            <p>
              Capture only signals assigned by the care plan. Missing
              measurements remain missing.
            </p>
            <div className="care-capabilities">
              {capabilities.map(([title, detail, state]) => (
                <article key={title}>
                  <h3>{title}</h3>
                  <p>{detail}</p>
                  <strong>{state}</strong>
                </article>
              ))}
            </div>
            <p className="care-hint">
              Appearance and sound do not establish pain, cognition, emotion,
              diagnosis, or treatment effect. Raw video and audio are not
              retained.
            </p>
          </section>
          <section className="care-card">
            <h2>Activity record</h2>
            <p>
              Append-only within this open demo. Refresh clears it; no clinical
              record is stored.
            </p>
            <ol className="care-events">
              {events.map((e) => (
                <li key={e.id}>
                  <time>{new Date(e.time).toLocaleTimeString()}</time>
                  <div>
                    <strong>{e.kind}</strong>
                    <p>{e.detail}</p>
                    <small>
                      {e.actor} · {e.profile}-v1
                    </small>
                  </div>
                </li>
              ))}
            </ol>
          </section>
          </div>
        </main>
      )}
    </div>
  );
}

