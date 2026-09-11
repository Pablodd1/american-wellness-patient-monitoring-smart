'use client';

import { useEffect, useRef, useState } from 'react';
import GuidedDemo from './demo';
import CareWorkspace from './care-workspace';
import {
  Activity,
  ArrowRight,
  BadgeCheck,
  Bell,
  BrainCircuit,
  CalendarDays,
  Camera,
  Check,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  Cloud,
  Code2,
  CreditCard,
  Database,
  FileCheck2,
  Hand,
  HeartPulse,
  IdCard,
  LayoutDashboard,
  LockKeyhole,
  MessageCircle,
  MoreHorizontal,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserCheck,
  UserRound,
  UsersRound,
  Video,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const navItems = [
  { label: 'Overview', icon: LayoutDashboard, active: true, target: 'overview' },
  { label: 'Patients', icon: UsersRound, count: 12, target: 'patients' },
  { label: 'Schedule', icon: CalendarDays, count: 4, target: 'schedule' },
  { label: 'Review queue', icon: ClipboardCheck, count: 3, target: 'review-queue' },
  { label: 'Protocols', icon: FileCheck2, target: 'protocol' },
];

const timeline = [
  { label: 'Baseline', state: 'complete' },
  { label: 'Days 3–5', state: 'complete' },
  { label: 'Day 10', state: 'complete' },
  { label: 'Day 20', state: 'complete' },
  { label: 'Day 27', state: 'current' },
  { label: 'Follow-up', state: 'upcoming' },
];

const patients = [
  { initials: 'JE', name: 'Jordan Ellis', program: 'Neurological monitoring', day: 'Day 24 of 27', next: 'Muse + symptoms', time: 'Today · 2:30 PM', adherence: 88, status: 'Due today', tone: 'blue' },
  { initials: 'MP', name: 'Morgan Patel', program: 'Cognitive wellness', day: 'Day 10 of 27', next: 'Virtual evaluation', time: 'Today · 4:00 PM', adherence: 74, status: 'Review', tone: 'amber' },
  { initials: 'RS', name: 'Riley Santos', program: 'Neurological monitoring', day: 'Follow-up', next: 'Provider review', time: 'Tomorrow · 9:00 AM', adherence: 93, status: 'On track', tone: 'green' },
];

function BrandMark() {
  return <div className="brand-mark" aria-hidden="true"><span /><span /><span /></div>;
}

function ClinicSidebar() {
  return (
    <Sidebar collapsible="offcanvas" className="clinical-sidebar">
      <SidebarHeader className="px-5 pb-6 pt-6">
        <div className="flex items-center gap-3">
          <BrandMark />
          <div>
            <p className="text-[15px] font-semibold leading-tight text-white">American Wellness</p>
            <p className="mt-0.5 text-xs text-slate-400">Patient Monitoring Smart</p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup className="px-3">
          <SidebarGroupContent>
            <SidebarMenu className="gap-1.5">
              {navItems.map((item) => (
                <SidebarMenuItem key={item.label}>
                  <SidebarMenuButton onClick={() => document.getElementById(item.target)?.scrollIntoView({ behavior: 'smooth' })} isActive={item.active} className="h-10 rounded-xl px-3 text-[14px] text-slate-300 data-active:bg-white/10 data-active:text-white hover:bg-white/8 hover:text-white">
                    <item.icon /><span>{item.label}</span>
                  </SidebarMenuButton>
                  {item.count ? <SidebarMenuBadge className="right-2 top-2.5 bg-white/8 text-slate-300">{item.count}</SidebarMenuBadge> : null}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-4">
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-full bg-cyan-300/15 text-sm font-semibold text-cyan-200">DR</div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">Doctor’s office</p>
              <p className="truncate text-xs text-slate-400">Clinical administrator</p>
            </div>
            <MoreHorizontal className="size-4 text-slate-500" />
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

function MetricCard({ label, value, note, icon: Icon, accent }: { label: string; value: string; note: string; icon: typeof Activity; accent: 'cyan' | 'navy' | 'amber' | 'violet' }) {
  return (
    <Card className="metric-card">
      <CardHeader>
        <div className={`metric-icon metric-icon-${accent}`}><Icon className="size-[18px]" /></div>
        <CardAction><span className="text-[13px] font-medium text-slate-500">{note}</span></CardAction>
      </CardHeader>
      <CardContent className="mt-auto">
        <p className="text-[30px] font-semibold leading-none tracking-[-0.04em] text-slate-950">{value}</p>
        <p className="mt-2 text-sm font-medium text-slate-600">{label}</p>
      </CardContent>
    </Card>
  );
}

function ProtocolTimeline() {
  return (
    <div className="timeline-strip" aria-label="27-day monitoring timeline">
      <div className="timeline-track" />
      {timeline.map((item, index) => (
        <div className="timeline-step" key={item.label}>
          <div className={`timeline-dot timeline-${item.state}`}>{item.state === 'complete' ? <Check className="size-3.5" /> : index + 1}</div>
          <p>{item.label}</p>
        </div>
      ))}
    </div>
  );
}

function TrendChart() {
  return (
    <div className="trend-chart" aria-label="Synthetic Timed Up and Go trend">
      <div className="trend-labels" aria-hidden="true"><span>16 sec</span><span>14 sec</span></div>
      <svg viewBox="0 0 520 138" aria-label="Timed Up and Go values: baseline 15.8 seconds, day 10 15.2 seconds, day 20 14.7 seconds">
        <defs><linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#0ea5a8" stopOpacity="0.22" /><stop offset="100%" stopColor="#0ea5a8" stopOpacity="0" /></linearGradient></defs>
        <path d="M14 24H506M14 72H506M14 120H506" stroke="#e5eaf0" strokeWidth="1" strokeDasharray="4 7" />
        <path d="M26 34 C118 42 166 57 244 66 S376 91 494 103 L494 126 L26 126 Z" fill="url(#trendFill)" />
        <path d="M26 34 C118 42 166 57 244 66 S376 91 494 103" fill="none" stroke="#0f9fa5" strokeWidth="4" strokeLinecap="round" />
        {[[26,34],[244,66],[494,103]].map(([cx,cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="7" fill="white" stroke="#0f9fa5" strokeWidth="4" />)}
      </svg>
      <div className="trend-axis" aria-hidden="true"><span>Baseline · 15.8</span><span>Day 10 · 15.2</span><span>Day 20 · 14.7</span></div>
    </div>
  );
}

function PatientPanel() {
  return (
    <Card className="patient-focus-card" id="schedule">
      <CardHeader className="border-b border-slate-200/70 pb-5">
        <div className="flex items-center gap-3">
          <div className="patient-avatar">JE</div>
          <div><CardTitle className="text-lg font-semibold">Jordan Ellis</CardTitle><CardDescription>Neurological monitoring · Synthetic patient</CardDescription></div>
        </div>
        <CardAction><Badge className="status-badge status-blue">Day 24 of 27</Badge></CardAction>
      </CardHeader>
      <CardContent className="pt-5">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div><p className="eyebrow">Current monitoring window</p><p className="mt-1 text-lg font-semibold tracking-tight text-slate-950">NAD+ period · Day 4 of 7</p></div>
          <div className="flex items-center gap-2 text-sm text-slate-500"><Clock3 className="size-4 text-teal-600" /> Next check-in today at 2:30 PM</div>
        </div>
        <div id="protocol"><ProtocolTimeline /></div>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="evidence-tile"><BrainCircuit /><div><span>Muse recording</span><strong>Due today</strong></div></div>
          <div className="evidence-tile"><Activity /><div><span>Exercise plan</span><strong>3 of 4 sessions</strong></div></div>
          <div className="evidence-tile"><ClipboardCheck /><div><span>Symptoms</span><strong>Check-in due</strong></div></div>
        </div>
      </CardContent>
    </Card>
  );
}

function SchedulePanel() {
  return (
    <Card className="schedule-card">
      <CardHeader>
        <div><CardTitle className="text-lg font-semibold">Connected visit</CardTitle><CardDescription>One visit, one reminder trail, one clinical record</CardDescription></div>
        <CardAction><Badge className="status-badge status-green">Confirmed</Badge></CardAction>
      </CardHeader>
      <CardContent>
        <div className="schedule-row">
          <div className="schedule-time"><strong>2:30</strong><span>PM</span></div>
          <div className="min-w-0 flex-1"><strong>Jordan Ellis · Guided evaluation</strong><span>Patient + delegated caregiver + care team</span></div>
          <Button className="rounded-xl bg-slate-950 text-white hover:bg-slate-800"><Video data-icon="inline-start" /> Open visit</Button>
        </div>
        <div className="delivery-strip">
          <span><Check /> Patient SMS delivered</span><span><Check /> Caregiver email delivered</span><span><CalendarDays /> Follow-up held for Oct 1</span>
        </div>
      </CardContent>
    </Card>
  );
}

function AdminDashboard() {
  return (
    <SidebarProvider>
      <ClinicSidebar />
      <SidebarInset className="min-w-0 bg-[#f4f7f9]">
        <header className="app-header">
          <div className="flex min-w-0 items-center gap-3"><SidebarTrigger className="md:hidden" /><div><p className="eyebrow">Thursday, September 10</p><h1>Clinical operations</h1></div></div>
          <div className="flex items-center gap-2"><Button disabled variant="outline" size="icon-lg" aria-label="Search is not connected in this design prototype"><Search /></Button><Button disabled variant="outline" size="icon-lg" aria-label="Notifications are not connected in this design prototype" className="relative"><Bell /><span className="notification-dot" /></Button></div>
        </header>
        <div className="dashboard-content" id="overview">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><div className="flex items-center gap-2"><h2 className="section-title">Good morning, Doctor</h2><Badge variant="outline" className="synthetic-badge">Synthetic demo</Badge></div><p className="mt-1 text-[15px] text-slate-500">Four evaluations are due today. Three items need clinical review.</p></div>
            <Button onClick={() => document.getElementById('patients')?.scrollIntoView({ behavior: 'smooth' })} className="h-10 rounded-xl bg-slate-950 px-4 text-white hover:bg-slate-800"><UsersRound data-icon="inline-start" /> View patient panel</Button>
          </div>
          <section className="metrics-grid" aria-label="Practice overview">
            <MetricCard label="Active patients" value="12" note="2 new this week" icon={UsersRound} accent="navy" />
            <MetricCard label="Due today" value="4" note="Next at 2:30" icon={CalendarDays} accent="cyan" />
            <MetricCard label="Needs review" value="3" note="1 high priority" icon={ClipboardCheck} accent="amber" />
            <MetricCard label="Plans on track" value="83%" note="10 of 12" icon={HeartPulse} accent="violet" />
          </section>
          <section className="dashboard-grid">
            <div className="space-y-4">
              <PatientPanel />
              <SchedulePanel />
              <Card className="trend-card">
                <CardHeader>
                  <div><CardTitle className="text-lg font-semibold">Comparable mobility trend</CardTitle><CardDescription>Timed Up and Go · matched procedure and assistive device</CardDescription></div>
                  <CardAction><Badge variant="outline" className="quality-badge"><ShieldCheck data-icon="inline-start" /> Conditions matched</Badge></CardAction>
                </CardHeader>
                <CardContent><TrendChart /><p className="chart-note">Synthetic measurements shown for interface design. Numerical change is not a treatment conclusion.</p></CardContent>
              </Card>
            </div>
            <aside className="space-y-4">
              <Card className="review-card" id="review-queue">
                <CardHeader><CardTitle className="text-lg font-semibold">Review queue</CardTitle><CardAction><Badge className="status-badge status-amber">3 items</Badge></CardAction></CardHeader>
                <CardContent className="space-y-2">
                  <div className="review-item"><span className="review-icon"><BrainCircuit /></span><span className="flex-1 text-left"><strong>Muse capture quality</strong><small>Jordan Ellis · Day 20</small></span><ChevronRight /></div>
                  <div className="review-item"><span className="review-icon amber"><Activity /></span><span className="flex-1 text-left"><strong>Changed test condition</strong><small>Morgan Patel · Day 10</small></span><ChevronRight /></div>
                  <div className="review-item"><span className="review-icon violet"><Sparkles /></span><span className="flex-1 text-left"><strong>Draft note ready</strong><small>Riley Santos · Follow-up</small></span><ChevronRight /></div>
                </CardContent>
              </Card>
              <Card className="muse-card">
                <CardHeader><div className="flex items-center gap-3"><div className="metric-icon metric-icon-violet"><BrainCircuit /></div><div><CardTitle className="text-base font-semibold">Muse evidence</CardTitle><CardDescription>Jordan Ellis</CardDescription></div></div></CardHeader>
                <CardContent>
                  <div className="muse-stat"><div><span>Baseline</span><strong>Received</strong></div><Badge className="status-badge status-green">Usable</Badge></div>
                  <div className="muse-stat"><div><span>Day 10</span><strong>Received</strong></div><Badge className="status-badge status-green">Usable</Badge></div>
                  <div className="muse-stat"><div><span>Day 20</span><strong>Received</strong></div><Badge className="status-badge status-amber">Review</Badge></div>
                  <div className="mt-4 rounded-xl bg-violet-50 p-3 text-[13px] leading-5 text-violet-900">Signal files are stored as evidence. The provider reviews quality and meaning.</div>
                  <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[12px] leading-5 text-amber-900"><strong>Muse status:</strong> adjunct evidence in this design. Confirm medical-device and commercial licensing requirements before using it for a Medicare monitoring claim.</div>
                </CardContent>
              </Card>
            </aside>
          </section>
          <Card className="patient-table-card" id="patients">
            <CardHeader><CardTitle className="text-lg font-semibold">Patient panel</CardTitle><CardDescription>Today’s work across active monitoring programs</CardDescription><CardAction><Badge variant="outline">3 shown <ArrowRight data-icon="inline-end" /></Badge></CardAction></CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow><TableHead>Patient</TableHead><TableHead>Protocol</TableHead><TableHead>Next task</TableHead><TableHead>Adherence</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                <TableBody>{patients.map((patient) => (
                  <TableRow key={patient.name}>
                    <TableCell><div className="flex items-center gap-3"><span className="mini-avatar">{patient.initials}</span><div><strong>{patient.name}</strong><small>{patient.program}</small></div></div></TableCell>
                    <TableCell><strong>{patient.day}</strong></TableCell>
                    <TableCell><strong>{patient.next}</strong><small>{patient.time}</small></TableCell>
                    <TableCell><div className="w-28"><div className="mb-1 flex justify-between text-xs"><span>{patient.adherence}%</span></div><Progress value={patient.adherence} className="clinic-progress" /></div></TableCell>
                    <TableCell><Badge className={`status-badge status-${patient.tone}`}>{patient.status}</Badge></TableCell>
                  </TableRow>
                ))}</TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

const patientTasks = [
  { title: 'Safety check', note: 'Confirm support and clear space', icon: ShieldCheck },
  { title: 'Muse recording', note: '5-minute seated recording', icon: BrainCircuit },
  { title: 'Guided exercise', note: 'Clinician-approved seated set', icon: Activity },
  { title: 'Medication check-in', note: 'Record today’s clinician-directed dose', icon: ClipboardCheck },
  { title: 'Symptoms & notes', note: 'Tell your care team how you feel', icon: MessageCircle },
];

const exerciseModules = [
  { title: 'Face & mouth', note: 'Seated · specialist-approved plan', icon: UserRound, tone: 'cyan' },
  { title: 'Hands', note: 'Fine motor · 8 of 10 reps', icon: Hand, tone: 'violet' },
  { title: 'Seated coordination', note: 'Caregiver nearby', icon: Activity, tone: 'blue' },
  { title: 'Gait & walk', note: 'Live supervision required', icon: UsersRound, tone: 'amber' },
];

function VisitDialog() {
  return (
    <Dialog>
      <DialogTrigger render={<button className="appointment-card w-full text-left" aria-label="Open today's guided evaluation details" />}>
        <div className="appointment-icon"><Video /></div><div className="flex-1"><span>Guided evaluation</span><strong>Today at 2:30 PM</strong><small>Dr. Rivera’s care team · 20 min</small></div><div className="flex size-9 items-center justify-center rounded-full bg-slate-950 text-white"><ChevronRight className="size-4" /></div>
      </DialogTrigger>
      <DialogContent className="visit-dialog sm:max-w-md">
        <DialogHeader>
          <div className="visit-icon"><Video /></div>
          <DialogTitle className="text-xl">Ready for your connected visit?</DialogTitle>
          <DialogDescription>Your camera and microphone will start only after you join. Confirm your location and support first.</DialogDescription>
        </DialogHeader>
        <div className="visit-checks">
          <span><Check /> Jordan’s identity verified</span>
          <span><UserCheck /> Maria is the verified caregiver</span>
          <span><ShieldCheck /> Support person is present</span>
          <span><Camera /> Camera shows the full movement area</span>
        </div>
        <div className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">If you feel unsteady, have new severe symptoms, or the space is unsafe, stop and call the care team.</div>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Not ready</DialogClose>
          <Button className="bg-slate-950 text-white hover:bg-slate-800"><Video data-icon="inline-start" /> Join secure visit</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ExerciseModules() {
  return (
    <section className="exercise-section">
      <div className="section-row"><h2>Your exercises</h2><span>Chosen by care team</span></div>
      <div className="exercise-grid">
        {exerciseModules.map((module, index) => <button key={module.title} className="exercise-module">
          <span className={`exercise-icon exercise-${module.tone}`}><module.icon /></span>
          <span className="min-w-0 flex-1 text-left"><strong>{module.title}</strong><small>{module.note}</small></span>
          {index === 0 ? <span className="next-label">Start</span> : <ChevronRight />}
        </button>)}
      </div>
      <div className="camera-guide">
        <div className="camera-preview"><Camera /><span>Whole body in frame</span><div className="frame-person" /></div>
        <div className="camera-copy"><p className="eyebrow">Before movement</p><strong>Place the phone on a stable stand</strong><span>Or ask your caregiver to hold it from a safe position. Clear the floor, use the approved aid, and keep the red stop button visible.</span><div className="rep-meter"><span>Example count</span><strong>8 / 10</strong><Badge className="status-badge status-green">Framing usable</Badge></div></div>
      </div>
    </section>
  );
}

function PatientPhone() {
  const [completed, setCompleted] = useState<number[]>([0]);
  const completedRef = useRef(completed);
  useEffect(() => { completedRef.current = completed; }, [completed]);
  useEffect(() => {
    type ModelContext = { registerTool: (tool: Record<string, unknown>, options?: { signal?: AbortSignal }) => void | Promise<void> };
    const modelContext = (document as Document & { modelContext?: ModelContext }).modelContext;
    if (!modelContext?.registerTool) return;
    const lifecycle = new AbortController();
    const registration = modelContext.registerTool({
      name: 'set_patient_task_status',
      title: 'Update patient task',
      description: 'Mark one visible task in today’s synthetic patient checklist complete or incomplete.',
      inputSchema: {
        type: 'object',
        properties: { taskIndex: { type: 'integer', minimum: 0, maximum: 4 }, complete: { type: 'boolean' } },
        required: ['taskIndex', 'complete'],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: false, untrustedContentHint: false },
      execute(input: unknown) {
        const value = input as { taskIndex?: unknown; complete?: unknown };
        if (!Number.isInteger(value.taskIndex) || Number(value.taskIndex) < 0 || Number(value.taskIndex) >= patientTasks.length || typeof value.complete !== 'boolean') throw new Error('taskIndex must be 0–4 and complete must be a boolean.');
        const taskIndex = Number(value.taskIndex);
        const next = value.complete ? Array.from(new Set([...completedRef.current, taskIndex])) : completedRef.current.filter((item) => item !== taskIndex);
        completedRef.current = next;
        setCompleted(next);
        return { task: patientTasks[taskIndex].title, complete: value.complete, completedCount: next.length };
      },
    }, { signal: lifecycle.signal });
    void Promise.resolve(registration).catch(() => undefined);
    return () => lifecycle.abort();
  }, []);
  const toggleTask = (index: number) => setCompleted((current) => current.includes(index) ? current.filter((item) => item !== index) : [...current, index]);
  const nextIndex = patientTasks.findIndex((_, index) => !completed.includes(index));
  return (
    <div className="patient-view">
      <div className="phone-shell" id="patient-today">
        <header className="phone-header" id="patient-profile">
          <div className="flex items-center gap-3"><BrandMark /><div><strong>American Wellness</strong><span>Patient Monitoring Smart · care team connected</span></div></div>
          <button onClick={() => document.getElementById('patient-profile')?.scrollIntoView({ behavior: 'smooth' })} aria-label="Open profile" className="phone-avatar">JE</button>
        </header>
        <main className="phone-content">
          <div className="flex items-start justify-between gap-3"><div><p className="eyebrow">Thursday, September 10</p><h1>Good morning, Jordan</h1><p className="mt-1 text-[15px] text-slate-500">Your care team prepared today’s check-in.</p></div><Badge className="status-badge status-blue">Day 24</Badge></div>
          <div className="access-strip"><LockKeyhole /><div><strong>Signed in as Jordan</strong><span>Passkey on this device · session expires</span></div><Badge className="status-badge status-green">Maria can help</Badge></div>
          <section className="today-card" id="patient-progress">
            <div className="flex items-center justify-between gap-3"><div><p className="eyebrow text-cyan-100">Today’s plan</p><h2>{completed.length} of {patientTasks.length} complete</h2></div><div className="day-orbit"><span>24</span><small>/27</small></div></div>
            <Progress value={(completed.length / patientTasks.length) * 100} className="patient-progress" />
            <div className="mt-4 flex items-center gap-2 text-sm text-cyan-50"><Clock3 className="size-4" /> About {Math.max(4, 18 - completed.length * 3)} minutes remaining</div>
          </section>
          <div className="safety-callout"><ShieldCheck /><div><strong>Caregiver support requested</strong><span>Stay seated until your clinician begins the guided assessment.</span></div></div>
          <section>
            <div className="section-row"><h2>Today’s steps</h2><span>Tap each step</span></div>
            <div className="task-list">{patientTasks.map((task, index) => {
              const isComplete = completed.includes(index);
              const isNext = index === nextIndex;
              return <button key={task.title} className={`patient-task ${isComplete ? 'is-complete' : ''} ${isNext ? 'is-next' : ''}`} onClick={() => toggleTask(index)} aria-pressed={isComplete}>
                <span className="task-status">{isComplete ? <Check /> : <task.icon />}</span><span className="flex-1 text-left"><strong>{task.title}</strong><small>{task.note}</small></span>{isNext ? <span className="next-label">Next</span> : <ChevronRight />}
              </button>;
            })}</div>
          </section>
          <ExerciseModules />
          <section id="patient-messages"><VisitDialog /></section>
        </main>
        <nav className="phone-nav" aria-label="Patient navigation"><button className="active" onClick={() => document.getElementById('patient-today')?.scrollIntoView({ behavior: 'smooth' })}><HeartPulse /><span>Today</span></button><button onClick={() => document.getElementById('patient-progress')?.scrollIntoView({ behavior: 'smooth' })}><Activity /><span>Progress</span></button><button onClick={() => document.getElementById('patient-messages')?.scrollIntoView({ behavior: 'smooth' })}><MessageCircle /><span>Messages</span></button><button onClick={() => document.getElementById('patient-profile')?.scrollIntoView({ behavior: 'smooth' })}><UserRound /><span>Profile</span></button></nav>
      </div>
      <aside className="patient-flow-notes">
        <p className="eyebrow">Patient experience</p><h2>One calm step at a time.</h2>
        <p>The phone view combines the assigned exercise, Muse recording, medication check-in, symptoms, and the next supervised evaluation in one daily flow.</p>
        <div className="flow-note"><span>01</span><div><strong>Prepare safely</strong><small>Support requirements appear before any movement task.</small></div></div>
        <div className="flow-note"><span>02</span><div><strong>Collect evidence</strong><small>Muse files and assessment observations keep their source and quality status.</small></div></div>
        <div className="flow-note"><span>03</span><div><strong>Keep the office connected</strong><small>Incomplete tasks and exceptions move into the clinical review queue.</small></div></div>
      </aside>
    </div>
  );
}

const enrollmentSteps = [
  { label: 'Identity', note: 'Patient + caregiver', icon: IdCard, state: 'done' },
  { label: 'Eligibility', note: '270/271 response', icon: CreditCard, state: 'done' },
  { label: 'Consent', note: 'Monitoring + telehealth', icon: FileCheck2, state: 'done' },
  { label: 'Baseline', note: 'Measures + devices', icon: ClipboardCheck, state: 'active' },
  { label: 'Daily plan', note: 'Exercises + check-ins', icon: Activity, state: 'next' },
  { label: 'Review', note: 'Visits + follow-up', icon: Stethoscope, state: 'next' },
];

const readinessItems = [
  { title: 'HIPAA program', detail: 'BAAs, risk analysis, role access, audit trail and incident response', status: 'Required', tone: 'amber' },
  { title: 'Monitoring pathway', detail: 'Choose RPM, RTM or clinical-only per patient; document days, time and communication', status: 'Coding review', tone: 'blue' },
  { title: 'Device qualification', detail: 'Muse is adjunct evidence here; use an appropriate connected medical device for a billed pathway', status: 'Open', tone: 'amber' },
  { title: 'Accessible experience', detail: 'Large targets, plain language, captions, keyboard support and WCAG 2.1 AA target', status: 'Design target', tone: 'green' },
];

function CareJourney() {
  return (
    <div className="journey-view">
      <header className="journey-header">
        <div className="flex items-center gap-3"><BrandMark /><div><strong>American Wellness Patient Monitoring Smart</strong><span>Enrollment and care delivery blueprint</span></div></div>
        <Badge variant="outline" className="synthetic-badge">Design prototype · not billing approval</Badge>
      </header>
      <main className="journey-main">
        <div className="journey-hero">
          <div><p className="eyebrow">Doctor’s office workflow</p><h1>From referral to a reviewable clinical record.</h1><p>Each patient enters through verified access, insurance eligibility, consent, and a provider-approved baseline before any remote exercise or monitoring begins.</p></div>
          <div className="secure-summary"><LockKeyhole /><div><strong>Persistent record, controlled access</strong><span>Clinical data is retained by policy. Patient and caregiver use separate accounts, revocable access, session expiry, and an audit trail.</span></div></div>
        </div>

        <section className="enrollment-rail" aria-label="Enrollment and care journey">
          {enrollmentSteps.map((step, index) => <div className={`enrollment-step step-${step.state}`} key={step.label}>
            <div className="step-top"><span className="step-number">{step.state === 'done' ? <Check /> : index + 1}</span><step.icon /></div>
            <strong>{step.label}</strong><small>{step.note}</small>
          </div>)}
        </section>

        <section className="journey-grid">
          <Card className="intake-card">
            <CardHeader><div><CardTitle className="text-xl font-semibold">Jordan Ellis · intake gates</CardTitle><CardDescription>Complete before the 27-day monitoring plan is activated</CardDescription></div><CardAction><Badge className="status-badge status-amber">Baseline in progress</Badge></CardAction></CardHeader>
            <CardContent className="gate-list">
              <div className="gate-row"><span className="gate-icon done"><UserCheck /></span><div><strong>Identity and delegated caregiver</strong><small>Jordan verified · Maria Ellis authority verified · separate credentials issued</small></div><Badge className="status-badge status-green">Complete</Badge></div>
              <div className="gate-row"><span className="gate-icon done"><CreditCard /></span><div><strong>Insurance eligibility</strong><small>Electronic 270/271 response received · benefits require office review</small></div><Badge className="status-badge status-green">Received</Badge></div>
              <div className="eligibility-note"><ShieldCheck /><span>Eligibility is not a guarantee of coverage or payment. The office confirms medical necessity, coverage, coding, frequency, and documentation.</span></div>
              <div className="gate-row"><span className="gate-icon done"><FileCheck2 /></span><div><strong>Consent and safety contacts</strong><small>Monitoring consent · telehealth consent · current location · emergency contact</small></div><Badge className="status-badge status-green">Signed</Badge></div>
              <div className="gate-row"><span className="gate-icon active"><ClipboardCheck /></span><div><strong>Provider-selected baseline</strong><small>SARA · 10-meter walk · Timed Up and Go · falls · speech/swallow screen · Muse file</small></div><Badge className="status-badge status-blue">4 of 6</Badge></div>
              <div className="gate-row"><span className="gate-icon"><BadgeCheck /></span><div><strong>Clinical activation</strong><small>Responsible clinician signs the plan and supervision requirements</small></div><Badge variant="outline">Locked</Badge></div>
            </CardContent>
          </Card>

          <Card className="pathway-card">
            <CardHeader><CardTitle className="text-xl font-semibold">Monitoring pathway</CardTitle><CardDescription>Selected per patient after clinical and coding review</CardDescription></CardHeader>
            <CardContent>
              <div className="pathway-option selected"><div><span>RTM candidate</span><strong>Exercise adherence and response</strong><small>Connected-device rules, data days, treatment-management time and required communication must be met.</small></div><Badge className="status-badge status-blue">Review</Badge></div>
              <div className="pathway-option"><div><span>RPM candidate</span><strong>Physiologic data</strong><small>Requires an internet-connected device that meets the FDA medical-device definition and automatically transmits data.</small></div><Badge variant="outline">Device needed</Badge></div>
              <div className="pathway-option"><div><span>Clinical monitoring</span><strong>Evidence without a monitoring claim</strong><small>Muse files, questionnaires, telehealth and functional tests may still support care when documented appropriately.</small></div><Badge className="status-badge status-green">Available</Badge></div>
            </CardContent>
          </Card>
        </section>

        <section className="journey-grid lower-grid">
          <Card>
            <CardHeader><CardTitle className="text-xl font-semibold">Daily care loop</CardTitle><CardDescription>Designed for patient or caregiver operation on phone, tablet, or computer</CardDescription></CardHeader>
            <CardContent className="care-loop">
              <div><span><ShieldCheck /></span><strong>1. Safety gate</strong><small>Location, symptoms, clear space, support person and approved aid</small></div>
              <ArrowRight />
              <div><span><Camera /></span><strong>2. Guided task</strong><small>Camera setup, spoken instructions, visible stop control and live escalation</small></div>
              <ArrowRight />
              <div><span><BrainCircuit /></span><strong>3. Evidence</strong><small>Device source, test conditions, counts, quality and algorithm uncertainty</small></div>
              <ArrowRight />
              <div><span><Stethoscope /></span><strong>4. Clinical review</strong><small>Exceptions first, note approval, reminder and next appointment</small></div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-xl font-semibold">Readiness before launch</CardTitle><CardDescription>A compliance target is a workstream, not a label on the app</CardDescription></CardHeader>
            <CardContent className="readiness-list">
              {readinessItems.map(item => <div key={item.title}><span className="readiness-check"><Check /></span><div><strong>{item.title}</strong><small>{item.detail}</small></div><Badge className={`status-badge status-${item.tone}`}>{item.status}</Badge></div>)}
            </CardContent>
          </Card>
        </section>
      </main>
    </div>
  );
}

const modelLayers = [
  { label: 'Movement vision', title: 'MediaPipe Pose + Hand + Face', detail: 'Runs on the patient device for framing, landmarks and rep candidates. Raw camera video stays local by default.', icon: Camera, tone: 'cyan' },
  { label: 'Clinical metrics', title: 'Versioned rules engine', detail: 'Converts landmarks into protocol-specific angles, timing, counts and quality flags only after clinical validation.', icon: Activity, tone: 'blue' },
  { label: 'Care assistant', title: 'OpenAI with human review', detail: 'Terra for routine explanations and drafts; Astra for complex provider summaries. PHI requires an approved BAA configuration.', icon: BrainCircuit, tone: 'violet' },
  { label: 'Billing logic', title: 'Deterministic evidence engine', detail: 'Counts qualifying days, minutes and communication events against a dated CMS rule set. It never lets a language model approve a claim.', icon: FileCheck2, tone: 'amber' },
];

const clinicalSignals = [
  { title: 'Gait & stance', signal: 'Speed, step timing, width, lateral variability, trunk sway, turns and support use', icon: UsersRound },
  { title: 'Upper limbs', signal: 'Trajectory, endpoint error proxy, timing, smoothness and oscillation', icon: Hand },
  { title: 'Face & speech', signal: 'Visible mouth movement plus separate SLP-approved acoustic features', icon: UserRound },
  { title: 'Safety & quality', signal: 'Framing, occlusion, lighting, camera motion, instability and task interruption', icon: ShieldCheck },
];

const systemLayers = [
  { title: 'One TypeScript monorepo', detail: 'Patient PWA, caregiver access, clinic portal, API, background workers and shared clinical/billing schemas.', icon: Code2 },
  { title: 'HIPAA-eligible AWS account', detail: 'CloudFront/WAF, Cognito, API Gateway, ECS Fargate, Aurora PostgreSQL, S3, KMS, SQS/EventBridge and Chime SDK under an AWS BAA.', icon: Cloud },
  { title: 'Clinical source of truth', detail: 'PostgreSQL stores identity links, consent, care plans, measurements, staff time, communications, claims and an immutable audit trail.', icon: Database },
  { title: 'Portable integrations', detail: 'FHIR R4 adapters for EHR exchange, X12 270/271 for eligibility, clearinghouse export for claims and vendor adapters for devices and reminders.', icon: ArrowRight },
];

const releaseGates = [
  ['01', 'Clinical', 'Protocol, specialist knowledge, safety rules and escalation path approved by the responsible clinicians.'],
  ['02', 'Vision', 'Representative data, independent test sets, reference ratings, failure rates and subgroup accuracy pass.'],
  ['03', 'Device', 'Transmission, provenance, clock accuracy, offline recovery and device qualification verified.'],
  ['04', 'Billing', 'Every claimed day, minute and required communication reconstructs from an auditable event ledger.'],
  ['05', 'Security', 'BAAs, threat model, access review, encryption, backup restore and incident drill complete.'],
  ['06', 'Human-AI', 'Silent-mode and live studies measure specialist accuracy, overrides, bias, safety and workflow effects.'],
  ['07', 'Experience', 'Patient, caregiver and staff journeys pass accessibility, usability and recovery testing.'],
  ['08', 'Operations', 'Drift, queues, missed readings, reminders, denials and service health have named owners.'],
];

function BuildPlan() {
  return (
    <div className="build-view">
      <header className="journey-header">
        <div className="flex items-center gap-3"><BrandMark /><div><strong>American Wellness Patient Monitoring Smart</strong><span>Production architecture and launch plan</span></div></div>
        <Badge variant="outline" className="synthetic-badge">Architecture decision record · v1</Badge>
      </header>
      <main className="build-main">
        <section className="build-hero">
          <div><p className="eyebrow">Independent cloud product</p><h1>One clinical event pipeline from camera to claim.</h1><p>The application runs online without an office computer. It captures evidence once, preserves its source, and reuses the same verified events for care, monitoring, documentation, and billing review.</p></div>
          <div className="rule-lock"><ShieldCheck /><div><strong>Standing release rule</strong><span>No billing-related feature ships until the current CMS guidance is checked and each requirement is represented in data, workflow, evidence, and testing.</span></div></div>
        </section>

        <section className="model-grid" aria-label="Model architecture">
          {modelLayers.map(layer => <Card key={layer.label} className="model-card"><CardContent><span className={`metric-icon metric-icon-${layer.tone}`}><layer.icon /></span><p>{layer.label}</p><h2>{layer.title}</h2><span>{layer.detail}</span></CardContent></Card>)}
        </section>

        <section className="clinical-ai-grid">
          <Card className="dual-card">
            <CardHeader><div><CardTitle className="text-xl font-semibold">Independent dual-agent clinical review</CardTitle><CardDescription>Agreement supports review; disagreement increases human review</CardDescription></div><CardAction><Badge className="status-badge status-violet">Human signs</Badge></CardAction></CardHeader>
            <CardContent>
              <div className="dual-flow">
                <div><span className="dual-number">A</span><strong>Clinical synthesis</strong><small>Approved measurements + protocol + cited specialist knowledge</small></div><ArrowRight />
                <div><span className="dual-number alt">B</span><strong>Blinded verification</strong><small>Independent reading before checking Agent A for contradictions</small></div><ArrowRight />
                <div><span className="dual-number human"><Stethoscope /></span><strong>Specialist adjudication</strong><small>Both outputs, source evidence, quality and disagreement</small></div>
              </div>
              <div className="dual-rule"><ShieldCheck /><span>Low quality, missing citations, prohibited inferences, red flags or clinically meaningful disagreement always block automatic approval.</span></div>
            </CardContent>
          </Card>
          <Card className="signal-card">
            <CardHeader><CardTitle className="text-xl font-semibold">What computer vision may observe</CardTitle><CardDescription>Task-specific signals—not diagnosis, cognition or emotion</CardDescription></CardHeader>
            <CardContent className="signal-list">{clinicalSignals.map(item => <div key={item.title}><span><item.icon /></span><div><strong>{item.title}</strong><small>{item.signal}</small></div></div>)}</CardContent>
          </Card>
        </section>

        <section className="build-grid">
          <Card className="system-card">
            <CardHeader><CardTitle className="text-xl font-semibold">Code and cloud structure</CardTitle><CardDescription>Designed to scale from pilot office to multiple clinical organizations</CardDescription></CardHeader>
            <CardContent className="system-list">{systemLayers.map(layer => <div key={layer.title}><span><layer.icon /></span><div><strong>{layer.title}</strong><small>{layer.detail}</small></div></div>)}</CardContent>
          </Card>
          <Card className="memory-card">
            <CardHeader><CardTitle className="text-xl font-semibold">Permanent clinical memory</CardTitle><CardDescription>Durable records with controlled retention and access</CardDescription></CardHeader>
            <CardContent>
              <div className="memory-flow"><span>Patient</span><ArrowRight /><span>Care episode</span><ArrowRight /><span>Event ledger</span><ArrowRight /><span>Signed record</span></div>
              <div className="memory-list">
                <span><Check /> Patient and caregiver grants</span><span><Check /> Consent and eligibility response</span><span><Check /> Protocol and assignment versions</span><span><Check /> Device readings and quality</span><span><Check /> Reminder delivery and preference</span><span><Check /> Visits and interactive communication</span><span><Check /> Staff time and billing periods</span><span><Check /> Audit, amendments and signatures</span>
              </div>
              <p className="memory-note">Raw exercise video is not retained by default. Store derived metrics and quality evidence; retain clips only when the care plan, consent and retention policy require them.</p>
            </CardContent>
          </Card>
        </section>

        <Card className="pipeline-card">
          <CardHeader><CardTitle className="text-xl font-semibold">Launch pipeline and test gates</CardTitle><CardDescription>A release must pass all eight gates before real patients or claims are enabled</CardDescription></CardHeader>
          <CardContent className="release-grid">{releaseGates.map(([number,title,detail]) => <div key={number}><span>{number}</span><strong>{title}</strong><small>{detail}</small></div>)}</CardContent>
        </Card>
      </main>
    </div>
  );
}

export default function LegacyPrototype() {
  return (
    <Tabs defaultValue="care" className="min-h-svh gap-0 bg-[#f4f7f9]">
      <div className="view-switcher-wrap"><TabsList className="view-switcher"><TabsTrigger value="care">My care</TabsTrigger><TabsTrigger value="demo">Demo</TabsTrigger><TabsTrigger value="clinic">Clinic</TabsTrigger><TabsTrigger value="patient">Patient</TabsTrigger><TabsTrigger value="journey">Journey</TabsTrigger><TabsTrigger value="build">Build</TabsTrigger></TabsList></div>
      <TabsContent value="care" className="min-h-svh"><CareWorkspace /></TabsContent>
      <TabsContent value="demo" className="min-h-svh"><GuidedDemo /></TabsContent>
      <TabsContent value="clinic" className="min-h-svh"><AdminDashboard /></TabsContent>
      <TabsContent value="patient" className="min-h-svh"><PatientPhone /></TabsContent>
      <TabsContent value="journey" className="min-h-svh"><CareJourney /></TabsContent>
      <TabsContent value="build" className="min-h-svh"><BuildPlan /></TabsContent>
    </Tabs>
  );
}
