// Deliberately synthetic workflow rules, not a claims adjudication engine.
export const RULESET = {
  id: 'medicare-msk-rtm-demo-2026.09.19',
  effectiveFrom: '2026-01-01',
  effectiveThrough: '2026-12-31',
  icdThrough: '2026-09-30',
  reviewedAt: '2026-09-19',
  payer: 'Medicare fee-for-service',
  jurisdiction: 'Not configured — local MAC review required',
  approvedForClaims: false,
  sources: [
    [
      'CMS 2026 therapy codes and plan requirements',
      'https://www.cms.gov/files/document/r13431cp.pdf',
    ],
    [
      'CMS telehealth and remote monitoring',
      'https://www.cms.gov/files/document/mln901705-telehealth-services.pdf',
    ],
    [
      'CMS 2026 Physician Fee Schedule final rule',
      'https://public-inspection.federalregister.gov/2025-19787.pdf',
    ],
    [
      'CMS ICD-10 annual releases',
      'https://www.cms.gov/medicare/coding-billing/icd-10-codes',
    ],
  ],
};
export const PERIOD = {
  month: '2026-09',
  start: '2026-09-01',
  end: '2026-09-30',
  asOf: '2026-09-19',
};
export const DOCUMENTS = [
  {
    key: 'baseline',
    label: 'Physician baseline, medical necessity and goals',
    owner: 'Ordering clinician',
  },
  {
    key: 'diagnosis',
    label: 'Documented diagnosis and ICD-10 linkage reviewed',
    owner: 'Clinician / coder',
  },
  {
    key: 'plan',
    label: 'MSK therapy plan, orders and safety instructions',
    owner: 'Treating clinician',
  },
  {
    key: 'consent',
    label: 'Monitoring consent and caregiver authority',
    owner: 'Clinic staff',
  },
  {
    key: 'device',
    label: 'Device identity and medical-device qualification reviewed',
    owner: 'Compliance owner',
  },
  {
    key: 'practitioner',
    label: 'Billing practitioner, scope and supervision reviewed',
    owner: 'Billing owner',
  },
  {
    key: 'coverage',
    label: 'Payer, MAC, modifiers and coverage reviewed',
    owner: 'Medical biller',
  },
  {
    key: 'conflicts',
    label: 'Other practitioners, RPM and duplicate services checked',
    owner: 'Medical biller',
  },
  {
    key: 'education',
    label: 'Initial device setup and patient education recorded',
    owner: 'Clinic staff',
  },
  {
    key: 'note',
    label: 'Evidence-linked clinical note reviewed',
    owner: 'Treating clinician',
  },
  {
    key: 'coder',
    label: 'Final evidence packet reviewed',
    owner: 'Medical biller',
  },
];

/** @typedef {{id:string,patientId:string,date:string,kind:string,minutes:number,eligible:boolean,duplicate:boolean,detail:string,actor:string}} Event */
/** @typedef {{id:string,name:string,scenario:string,tone:string,diagnoses:{code:string,label:string}[],goal:string,caregiver:string,concern:string,plan:string,points:{date:string,tug:number,sara:number,falls:number}[],assessments:{id:string,date:string,label:string,complete:boolean}[],events:Event[],documents:Record<string,{date:string,actor:string,detail:string}>,note:string,noteSigned:boolean,reminders:{id:string,date:string,channel:string,text:string,status:string}[]}} DemoPatient */

/** Five intentionally fictional case histories; outcome measurements are clinician-entered fixtures, never camera output. @returns {DemoPatient[]} */
export function makePatients() {
  const specs = [
    [
      'demo-morgan',
      'Morgan Reed',
      'Improving',
      'good',
      [24, 23, 21, 20],
      [18, 18, 17, 16],
      [2, 1, 1, 0],
      17,
      24,
      ['coder'],
      'No new concerns reported.',
    ],
    [
      'demo-avery',
      'Avery Brooks',
      'No change',
      'neutral',
      [22, 22, 23, 22],
      [17, 17, 17, 17],
      [1, 1, 1, 1],
      9,
      12,
      ['education', 'note', 'coder'],
      'Function unchanged; clinician reassessment due.',
    ],
    [
      'demo-cameron',
      'Cameron Lee',
      'Worsening',
      'urgent',
      [21, 23, 26, 29],
      [16, 17, 19, 21],
      [0, 1, 2, 3],
      16,
      42,
      ['note', 'coder'],
      'Caregiver reports more near-falls and assistance. Hold progression; clinician review required.',
    ],
    [
      'demo-riley',
      'Riley Parker',
      'Recovering after setback',
      'watch',
      [27, 30, 26, 24],
      [20, 21, 20, 19],
      [2, 3, 1, 1],
      5,
      8,
      ['device', 'coverage', 'note', 'coder'],
      'Improvement after a setback; review tolerance before changing the plan.',
    ],
    [
      'demo-quinn',
      'Quinn Taylor',
      'Excellent progress · scenario',
      'good',
      [25, 22, 19, 17],
      [19, 17, 15, 14],
      [2, 1, 0, 0],
      18,
      40,
      [],
      'Goals progressing; clinician decides whether to continue or reassess.',
    ],
  ];
  return specs.map((s) => {
    const [
      id,
      name,
      scenario,
      tone,
      tug,
      sara,
      falls,
      days,
      minutes,
      missing,
      concern,
    ] = s;
    const patientId = String(id);
    /** @type {Event[]} */ const events = [];
    for (let n = 1; n <= Number(days); n++)
      events.push({
        id: `${patientId}-data-${n}`,
        patientId,
        date: `2026-09-${String(n).padStart(2, '0')}`,
        kind: 'data',
        minutes: 0,
        eligible: true,
        duplicate: false,
        detail: 'Synthetic RTM device record; not a transmission from this app',
        actor: 'Fixture device feed',
      });
    events.push({
      id: `${patientId}-management`,
      patientId,
      date: '2026-09-18',
      kind: 'management',
      minutes: Number(minutes),
      eligible: true,
      duplicate: false,
      detail:
        'Synthetic qualified practitioner time reviewing data and managing the plan',
      actor: 'Dr. Demo',
    });
    if (Number(minutes) >= 10)
      events.push({
        id: `${patientId}-call`,
        patientId,
        date: '2026-09-18',
        kind: 'interactive',
        minutes: 0,
        eligible: true,
        duplicate: false,
        detail:
          'Synthetic synchronous caregiver call; time included in management event, not counted twice',
        actor: 'Dr. Demo',
      });
    // Excluded evidence demonstrates that app use and messages do not create billable minutes.
    events.push({
      id: `${patientId}-exercise`,
      patientId,
      date: '2026-09-19',
      kind: 'exercise',
      minutes: 15,
      eligible: false,
      duplicate: false,
      detail: 'Patient exercise time — excluded from practitioner minutes',
      actor: 'Synthetic patient',
    });
    /** @type {DemoPatient['documents']} */ const documents = {};
    for (const d of DOCUMENTS)
      if (!(/** @type {string[]} */ (missing).includes(d.key)))
        documents[d.key] = {
          date: '2026-09-18',
          actor: d.owner + ' · simulated',
          detail: `Fixture evidence: ${d.label}. No real approval or device qualification asserted.`,
        };
    const points = ['2026-09-01', '2026-09-07', '2026-09-13', '2026-09-19'].map(
      (date, n) => ({
        date,
        tug: Number(tug[n]),
        sara: Number(sara[n]),
        falls: Number(falls[n]),
      }),
    );
    const assessments = [
      ['2026-09-01', 'Physician baseline and functional goals'],
      ['2026-09-04', 'Caregiver safety and symptom review'],
      ['2026-09-10', 'Assigned functional reassessment'],
      ['2026-09-18', 'Clinical trend and tolerance review'],
      ['2026-09-20', 'Next clinician reassessment'],
      ['2026-09-27', 'End-of-cycle review'],
    ].map(([date, label], i) => ({
      id: `${patientId}-assessment-${i}`,
      date,
      label,
      complete:
        i < 4 && !(i === 2 && ['demo-avery', 'demo-riley'].includes(patientId)),
    }));
    /** @type {DemoPatient} */
    const patient = {
      id: patientId,
      name: String(name),
      scenario: String(scenario),
      tone: String(tone),
      diagnoses: [{ code: 'R27.0', label: 'Ataxia, unspecified' }],
      goal: 'Safer transfers and better supported daily function; clinician-defined goal, not a reimbursement threshold.',
      caregiver: 'Authorized caregiver · synthetic',
      concern: String(concern),
      plan: 'Supported seated arm task once daily at 10:00, caregiver present; stop for new symptoms. TUG and full SARA only at clinician-supervised reassessment. No unsupervised walking or swallowing challenge.',
      points,
      assessments,
      events,
      documents,
      note: '',
      noteSigned: !!documents.note,
      reminders: [],
    };
    if (patient.noteSigned)
      patient.note = draftNote(patient).replace(
        '[Clinician must enter interpretation, disposition and next reassessment.]',
        `SIMULATED CLINICIAN REVIEW: ${patient.concern} Continue only the existing assigned supported task; reassess on September 20 before progression.`,
      );
    return patient;
  });
}

/** @param {DemoPatient} p @param {typeof PERIOD} period */
export function billingSummary(p, period = PERIOD) {
  const validDate = (/** @type {string} */ d) =>
    /^\d{4}-\d{2}-\d{2}$/.test(d) &&
    !Number.isNaN(Date.parse(d)) &&
    new Date(d).toISOString().slice(0, 10) === d;
  const unique = [
    ...new Map(
      p.events.filter((e) => e.patientId === p.id).map((e) => [e.id, e]),
    ).values(),
  ];
  const accepted = unique.filter(
    (e) =>
      e.eligible && !e.duplicate && validDate(e.date) && e.date <= period.asOf,
  );
  const days = new Set(
    accepted
      .filter(
        (e) =>
          e.kind === 'data' && e.date >= period.start && e.date <= period.end,
      )
      .map((e) => e.date),
  ).size;
  const monthEvents = accepted.filter(
    (e) => e.date.slice(0, 7) === period.month,
  );
  const minutes = monthEvents
    .filter(
      (e) =>
        e.kind === 'management' && Number.isFinite(e.minutes) && e.minutes > 0,
    )
    .reduce((sum, e) => sum + e.minutes, 0);
  const interactive = monthEvents.some((e) => e.kind === 'interactive');
  const current =
    period.start >= RULESET.effectiveFrom &&
    period.end <= RULESET.effectiveThrough &&
    period.end <= RULESET.icdThrough &&
    period.asOf >= period.start;
  const common = [
    'baseline',
    'diagnosis',
    'plan',
    'consent',
    'device',
    'practitioner',
    'coverage',
    'conflicts',
  ];
  const check = (/** @type {string[]} */ keys) =>
    keys.map((key) => {
      const doc = p.documents[key];
      return {
        label: DOCUMENTS.find((d) => d.key === key)?.label || key,
        done:
          !!doc &&
          validDate(doc.date) &&
          doc.date <= period.asOf &&
          (!['note', 'coder'].includes(key) ||
            doc.date.slice(0, 7) === period.month),
        key,
      };
    });
  const shared = [
    ...check(common),
    {
      key: 'rules',
      label: 'Rule and ICD version valid for this period',
      done: current,
    },
  ];
  const supplyCode = days >= 16 ? '98977' : days >= 2 ? '98985' : null;
  const managementCode =
    minutes >= 20 ? '98980' : minutes >= 10 ? '98979' : null;
  const cards = [
    {
      code: supplyCode || '98985 / 98977',
      title: 'MSK device data',
      detail: `${days} distinct data days · 30-day window`,
      checks: [
        ...shared,
        {
          key: 'days',
          label: 'At least 2 eligible days (16+ selects 98977)',
          done: days >= 2 && days <= 30,
        },
        ...check(['note', 'coder']),
      ],
    },
    {
      code: managementCode || '98979 / 98980',
      title: 'Treatment management',
      detail: `${minutes} practitioner minutes · calendar month`,
      checks: [
        ...shared,
        {
          key: 'time',
          label: 'At least 10 eligible practitioner minutes',
          done: minutes >= 10,
        },
        {
          key: 'interaction',
          label: 'Real-time patient/caregiver interaction this month',
          done: interactive,
        },
        ...check(['note', 'coder']),
      ],
    },
  ].map((c) => ({
    ...c,
    percent: Math.round(
      (c.checks.filter((x) => x.done).length / c.checks.length) * 100,
    ),
  }));
  const complete = cards.flatMap((c) => c.checks).filter((c) => c.done).length;
  return {
    days,
    minutes,
    interactive,
    current,
    supplyCode,
    managementCode,
    additionalUnits:
      managementCode === '98980' ? Math.floor((minutes - 20) / 20) : 0,
    cards,
    percent: Math.round(
      (complete / cards.flatMap((c) => c.checks).length) * 100,
    ),
    claimEnabled: false,
    excluded: unique.filter(
      (e) =>
        !accepted.includes(e) ||
        !['data', 'management', 'interactive'].includes(e.kind),
    ),
    missing: [
      ...new Set(
        cards.flatMap((c) =>
          c.checks.filter((x) => !x.done).map((x) => x.label),
        ),
      ),
    ],
  };
}

/** Mutations are explicit simulations, isolated to the selected patient. @param {DemoPatient} p @param {string} key @param {string} date @returns {DemoPatient} */
export function recordDocument(p, key, date = PERIOD.asOf) {
  if (!DOCUMENTS.some((d) => d.key === key)) return p;
  // Downstream reviews become stale whenever upstream evidence changes.
  const documents = { ...p.documents };
  if (key !== 'coder') delete documents.coder;
  if (!['coder', 'note'].includes(key)) delete documents.note;
  documents[key] = {
    date,
    actor: 'Demo reviewer · simulated',
    detail: `Simulated review of ${DOCUMENTS.find((d) => d.key === key)?.label}; not a real attestation.`,
  };
  return { ...p, documents, noteSigned: !!documents.note };
}
/** @param {DemoPatient} p @param {Event} event @returns {DemoPatient} */
export function recordEvent(p, event) {
  if (event.patientId !== p.id || p.events.some((e) => e.id === event.id))
    return p;
  const documents = { ...p.documents };
  delete documents.note;
  delete documents.coder;
  return { ...p, events: [...p.events, event], documents, noteSigned: false };
}
/** @param {DemoPatient} p */
export function draftNote(p) {
  const first = p.points[0],
    last = p.points.at(-1);
  const b = billingSummary(p);
  return `SYNTHETIC DRAFT — ${p.name} (${p.id})\nSources: clinician-entered fixture assessments ${first.date} and ${last.date}; scenario report; dated event ledger. Not AI diagnosis or camera-derived clinical scoring.\n\nProblem / baseline: ${p.diagnoses.map((d) => d.code + ' ' + d.label).join('; ')}. ${p.goal}\n\nObserved change: clinician-timed TUG ${first.tug} → ${last.tug} seconds (${(last.tug - first.tug).toFixed(1)} seconds); clinician-scored SARA ${first.sara} → ${last.sara}/40. Falls reported over the preceding 7 days ${first.falls} → ${last.falls}; overlapping observation windows must not be summed. These observations do not establish treatment effect.\n\nReported concerns: ${p.concern}\n\nExisting plan: ${p.plan}\n\nRTM evidence: ${b.days} synthetic distinct device-data days in ${PERIOD.start}–${PERIOD.end}; ${b.minutes} eligible fixture practitioner minutes in ${PERIOD.month}; real-time interaction ${b.interactive ? 'documented in fixture' : 'missing'}. Exercise and AI processing time excluded.\n\nClinician assessment / plan changes: [Clinician must enter interpretation, disposition and next reassessment.]\n\nBilling review: candidate codes only. Device qualification, payer/MAC, modifiers, practitioner eligibility and coding-owner approval required. No claim submission from this demo.`;
}
