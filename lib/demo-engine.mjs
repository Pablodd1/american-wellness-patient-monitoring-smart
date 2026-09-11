// Executable synthetic fixtures. No model, messaging or emergency service is connected.
export const profiles = {
  ataxia: {
    label: 'Ataxia · coordination',
    task: 'Seated hand movement',
    support: 'Caregiver present; seated tasks only in this demo.',
    tags: ['ataxia', 'coordination'],
  },
  mobility: {
    label: 'Mobility · fall precautions',
    task: 'Seated coordination',
    support:
      'Walking assessment requires a live therapist. This demo remains seated.',
    tags: ['mobility', 'coordination'],
  },
  cognition: {
    label: 'Cognitive support',
    task: 'Caregiver-guided hand movement',
    support:
      'Caregiver leads one instruction at a time. No cognitive diagnosis from video.',
    tags: ['cognition', 'coordination'],
  },
};

export const knowledge = [
  {
    id: 'protocol-demo-1',
    corpus: 'knowledge',
    title: 'Demo seated-task protocol',
    text: 'Illustrative instructions: stable seat, clear view, caregiver present; stop for reported pain. Counts are simulated.',
    tags: ['ataxia', 'coordination', 'mobility', 'cognition'],
    url: '',
    expires: '2027-01-01',
    approved: true,
    status: 'Demo fixture only',
  },
  {
    id: 'sara-2006',
    corpus: 'knowledge',
    title: 'SARA development study',
    text: 'Clinical ataxia scale validation. Does not validate this camera, population or algorithm.',
    tags: ['ataxia'],
    url: 'https://pubmed.ncbi.nlm.nih.gov/16769946/',
    expires: '2027-01-01',
    approved: true,
    status: 'Published reference',
  },
  {
    id: 'gmlp',
    corpus: 'knowledge',
    title: 'FDA / IMDRF model evaluation',
    text: 'Representative datasets, independent testing and human-AI evaluation are required parts of the validation strategy.',
    tags: ['coordination', 'mobility', 'cognition'],
    url: 'https://www.fda.gov/medical-devices/software-medical-device-samd/good-machine-learning-practice-medical-device-development-guiding-principles',
    expires: '2027-01-01',
    approved: true,
    status: 'Published reference',
  },
];
export const patientEvidence = [
  {
    id: 'plan-je-1',
    corpus: 'patient',
    title: 'Jordan · synthetic care plan',
    text: 'Seated tasks with caregiver; task examples are not a prescription.',
    tags: ['ataxia', 'coordination', 'mobility', 'cognition'],
    organizationId: 'demo-office',
    patientId: 'demo-jordan',
    expires: '2027-01-01',
    approved: true,
    status: 'Synthetic record',
  },
  {
    id: 'baseline-je-1',
    corpus: 'patient',
    title: 'Jordan · synthetic baseline',
    text: 'Same seated setup requested for repeat sessions. No validated severity score available.',
    tags: ['coordination'],
    organizationId: 'demo-office',
    patientId: 'demo-jordan',
    expires: '2027-01-01',
    approved: true,
    status: 'Synthetic record',
  },
];

/** Retrieval policy is applied BEFORE ranking. Production authorization must be enforced server-side. */
export function retrieve(
  documents,
  { corpus, organizationId, patientId, tags, now = '2026-09-10' },
) {
  return documents
    .filter(
      (doc) =>
        doc.corpus === corpus &&
        doc.approved &&
        doc.expires >= now &&
        (corpus !== 'patient' ||
          (doc.organizationId === organizationId &&
            doc.patientId === patientId)),
    )
    .map((doc) => ({
      ...doc,
      score: doc.tags.filter((tag) => tags.includes(tag)).length,
    }))
    .filter((doc) => doc.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}

export function evaluateFixture({
  quality,
  reps,
  disagree = false,
  citations,
}) {
  const a = {
    reps,
    citations,
    finding: quality
      ? 'Synthetic repetitions available for review.'
      : 'Insufficient acquisition quality.',
  };
  const b = {
    reps: disagree ? reps + 2 : reps,
    citations,
    finding:
      'Independent fixture count checked; clinical meaning remains unassessed.',
  };
  const held = !quality || a.reps !== b.reps || !citations.length || reps === 0;
  return {
    a,
    b,
    status: held ? 'held' : 'review',
    reason: !quality
      ? 'Acquisition quality failed.'
      : !citations.length
        ? 'No usable citations.'
        : reps === 0
          ? 'No repetitions captured.'
          : disagree
            ? 'Independent counts disagree; specialist adjudication required.'
            : 'Checks agree. Clinician sign-off still required.',
  };
}

/**
 * Scripted two-pass review contract for the usability demo. The two passes are
 * derived independently from the same structured evidence and never produce a
 * clinical approval or interpretation.
 * @param {{
 *   safetyHold: boolean,
 *   actor: string,
 *   symptom: string,
 *   profile: string,
 *   protocol: string,
 *   handEvidence?: null | {
 *     source: string,
 *     protocol: string,
 *     algorithm: string,
 *     model: string,
 *     sha256: string,
 *     cameraLabel: string,
 *     startedAt: string,
 *     endedAt: string | null,
 *   },
 *   visualEvidence?: Array<{
 *     source: string,
 *     protocol: string,
 *     algorithm: string,
 *     model: string,
 *     sha256: string,
 *     cameraLabel: string,
 *     startedAt: string,
 *     endedAt: string | null,
 *   }>,
 *   visionReadiness?: null | {
 *     schemaVersion: string,
 *     recommendation: { id: string },
 *     capabilities: { checkedAt: string },
 *     engines: Array<{ ok: boolean }>,
 *   },
 *   forceDisagreement?: boolean,
 * }} input
 */
export function evaluateCheckInFixture({
  safetyHold,
  actor,
  symptom,
  profile,
  protocol,
  handEvidence = null,
  visualEvidence = [],
  visionReadiness = null,
  forceDisagreement = false,
}) {
  const cameraEvidence = [
    ...(handEvidence === null ? [] : [handEvidence]),
    ...visualEvidence,
  ];
  const hasCameraEvidence = cameraEvidence.length > 0;
  const modalities = [
    ...(handEvidence === null ? [] : ['hand']),
    ...visualEvidence.map((item) => item.mode ?? 'visual'),
  ];
  const provenanceComplete =
    !hasCameraEvidence ||
    cameraEvidence.every((item) =>
      [
        item.source,
        item.protocol,
        item.algorithm,
        item.model,
        item.sha256,
        item.cameraLabel,
        item.startedAt,
        item.endedAt,
        item.endReason,
      ].every((value) => typeof value === 'string' && value.length > 0),
    );
  const readinessComplete =
    !hasCameraEvidence ||
    (visionReadiness !== null &&
      typeof visionReadiness.schemaVersion === 'string' &&
      typeof visionReadiness.capabilities?.checkedAt === 'string' &&
      visionReadiness.recommendation?.id !== 'manual-check-in-v1' &&
      Array.isArray(visionReadiness.engines) &&
      visionReadiness.engines.length === 3 &&
      visionReadiness.engines.every((engine) => engine.ok === true));
  const acquisitionUsable =
    !hasCameraEvidence ||
    cameraEvidence.every(
      (item) =>
        Number.isFinite(item.summary?.attempted) &&
        item.summary.attempted >= 5 &&
        Number.isFinite(item.summary?.usable) &&
        item.summary.usable >= 3 &&
        item.summary.usable <= item.summary.attempted &&
        Number.isFinite(item.summary?.coveragePercent) &&
        item.summary.coveragePercent >= 50,
    );
  const agentA = {
    pass: 'A',
    priority: safetyHold ? 'Safety hold' : 'Routine clinician review',
    summary: `${actor} reported “${symptom}” for ${profile}; ${hasCameraEvidence ? `experimental ${modalities.join(', ')} acquisition evidence is attached` : 'no camera evidence is attached'}.`,
    sources: ['Patient/caregiver report', protocol],
    interpretation: 'None',
  };
  const agentBPriority = forceDisagreement
    ? safetyHold
      ? 'Routine clinician review'
      : 'Safety hold'
    : safetyHold
      ? 'Safety hold'
      : 'Routine clinician review';
  const agentB = {
    pass: 'B',
    priority: agentBPriority,
    summary: `${provenanceComplete ? 'Required source fields are present' : 'Camera provenance is incomplete'}; ${readinessComplete ? 'the patient-device readiness record is present' : 'the patient-device readiness record is missing or failed'}; ${acquisitionUsable ? 'the demo acquisition gate passed' : 'camera evidence is missing or below the demo acquisition gate'}; evidence remains unapproved until clinician review.`,
    sources: [
      'Structured session record',
      ...cameraEvidence.map((item) => item.protocol),
    ],
    interpretation: 'None',
  };
  const disagreement = agentA.priority !== agentB.priority;
  const held =
    safetyHold ||
    disagreement ||
    !provenanceComplete ||
    !readinessComplete ||
    !acquisitionUsable;
  return {
    reviewerMode: 'Scripted local test fixture',
    agentA,
    agentB,
    comparator: {
      agreement: !disagreement,
      provenanceComplete,
      readinessComplete,
      acquisitionUsable,
      status: held ? 'held' : 'review',
      reason: safetyHold
        ? 'Participant safety hold remains active; qualified staff must follow the approved escalation workflow.'
        : !provenanceComplete
          ? 'Required camera provenance is missing; measurement review is held.'
          : !readinessComplete
            ? 'Patient-device readiness is missing or failed; measurement review is held.'
            : !acquisitionUsable
              ? 'Camera evidence is missing or below the demo acquisition gate; measurement review is held. This gate does not establish clinical validity.'
              : disagreement
                ? 'Independent passes disagree; specialist adjudication is required.'
                : 'Independent passes agree on evidence state. Clinician sign-off is still required.',
    },
  };
}

export function reminderAllowed({ channel, consent, optedOut }) {
  return ['SMS', 'Email'].includes(channel) && consent && !optedOut;
}

export function canStart({ caregiver, framing, consent, paused }) {
  return caregiver && framing && consent && !paused;
}
