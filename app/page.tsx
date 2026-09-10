'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Bell,
  BrainCircuit,
  CalendarDays,
  Check,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  FileCheck2,
  HeartPulse,
  LayoutDashboard,
  MessageCircle,
  MoreHorizontal,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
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
            <p className="text-[15px] font-semibold leading-tight text-white">Remote Wellness</p>
            <p className="mt-0.5 text-xs text-slate-400">Clinical workspace</p>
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
      <svg viewBox="0 0 520 138" role="img" aria-label="Timed Up and Go values: baseline 15.8 seconds, day 10 15.2 seconds, day 20 14.7 seconds">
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
          <div className="flex items-center gap-3"><BrandMark /><div><strong>Remote Wellness</strong><span>Connected to your care team</span></div></div>
          <button onClick={() => document.getElementById('patient-profile')?.scrollIntoView({ behavior: 'smooth' })} aria-label="Open profile" className="phone-avatar">JE</button>
        </header>
        <main className="phone-content">
          <div className="flex items-start justify-between gap-3"><div><p className="eyebrow">Thursday, September 10</p><h1>Good morning, Jordan</h1><p className="mt-1 text-[15px] text-slate-500">Your care team prepared today’s check-in.</p></div><Badge className="status-badge status-blue">Day 24</Badge></div>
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
          <section className="appointment-card" id="patient-messages"><div className="appointment-icon"><Video /></div><div className="flex-1"><span>Guided evaluation</span><strong>Today at 2:30 PM</strong><small>Dr. Rivera’s care team · 20 min</small></div><div className="flex size-9 items-center justify-center rounded-full bg-slate-950 text-white"><ChevronRight className="size-4" /></div></section>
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

export default function Home() {
  return (
    <Tabs defaultValue="clinic" className="min-h-svh gap-0 bg-[#f4f7f9]">
      <div className="view-switcher-wrap"><TabsList className="view-switcher"><TabsTrigger value="clinic"><Stethoscope /> Clinic view</TabsTrigger><TabsTrigger value="patient"><UserRound /> Patient phone</TabsTrigger></TabsList></div>
      <TabsContent value="clinic" className="min-h-svh"><AdminDashboard /></TabsContent>
      <TabsContent value="patient" className="min-h-svh"><PatientPhone /></TabsContent>
    </Tabs>
  );
}
