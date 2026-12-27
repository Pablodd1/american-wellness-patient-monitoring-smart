// Small multinomial Naive Bayes router. No chart or utterance leaves this tab.
const samples = [
  [
    'camera cameras video lens feed snapshot see view screen blurry lighting webcam',
    'Cameras|Camera|Local equipment',
    'Open a room and confirm access. For a replay, expand YOLOX replay under Cameras.',
    'Use a stable stand and good light. Keep only one person in frame for assigned tasks.',
  ],
  [
    'alerts warning needs attention waiting flagged queue paused review acknowledge alarm detections trouble',
    'Cameras|Review queue|Live demo review',
    'Check the source and room first. Acknowledge a room alert, verify the view independently, then close it.',
    'If practice is paused, stop and contact your care team directly. The demo does not contact staff.',
  ],
  [
    'insurance billing codes billed bill claim cpt payments documentation medicare reimbursement missing',
    'Billing|Billing handoff',
    'Review missing evidence and payer requirements with billing staff. This demo never files claims.',
    'Ask your clinic about coverage. The app cannot confirm payment.',
  ],
  [
    'visit consultation notes scribe microphone dictate dictation call transcript',
    'Visit & note|Initial evaluation',
    'Use fictional speech only. Check the draft against the encounter before signing.',
    'Ask your clinic how to join a visit. Use fictional details here.',
  ],
  [
    'new registration onboarding initial baseline evaluation plan intake enroll start register',
    'Initial evaluation',
    'Register a fictional case and record the baseline. A clinician chooses the goals and signs the plan.',
    'Begin with the daily questions. Only follow tasks already assigned by your clinician.',
  ],
  [
    'blood pressure scale weight cuff device heart pulse measurements vitals hrv monitor readings numbers',
    'Monitoring|Tools & activity|Local equipment',
    'Compare the source, units and time with the assigned device. A demo reading is not a device receipt.',
    'Use the device assigned by your clinic. A camera cannot verify blood pressure.',
  ],
  [
    'appointment follow reminder reminders notify email text message schedule contact',
    'Reminders|Patients|All rooms',
    'Check the patient and channel. A prepared reminder does not confirm delivery.',
    'Contact the clinic directly for appointments. This assistant cannot send messages.',
  ],
  [
    'patient find name list roster location room rooms transfer move people resident',
    'Patients|All rooms|Location',
    'Search the assigned roster by name or room. Verify the match before opening a record.',
    'Check the name shown before starting. Caregivers should identify who is answering.',
  ],
  [
    'exercise exercises practice daily answers hands arms movement walking tasks questions instructions tired caregiver help',
    'Monitoring|Overview|Mission control',
    'Compare the assigned activity with baseline and check for a hold before continuing.',
    'Answer one question at a time. Choose unsure when needed. Stop if unsafe and contact your clinic.',
  ],
  [
    'results trends progress report graph chart changed history analytics dashboard',
    'Overview|Mission control|Monitoring',
    'Compare the same task and conditions across visits. Review missing or low quality samples separately.',
    'Review the summary after your check-in. Ask your clinician about changes.',
  ],
  [
    'accessibility bigger large read text contrast letters hear voice controls',
    '',
    'Use Large shortcuts. For speech, enable local voice if your browser supports it.',
    'Try “Wellness bigger text” or “Wellness read instructions” in Voice controls.',
  ],
];
const words = samples.map((s) => s[0].split(' '));
const vocab = new Set(words.flat());
export function guideMessage(input: string, home: boolean, last = -1) {
  const q = input
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .trim();
  const reply = (answer: string, index = -1) => ({
    answer,
    index,
    labels: index < 0 ? [] : samples[index][1].split('|'),
  });
  if (
    /\b(911|emergency|fell|choking|chest pain|can t breathe|urgent)\b/.test(q)
  )
    return reply(
      'No call or alert was sent. For an emergency in the US, call 911 directly.',
    );
  if (
    /\b(sign|approve|prescribe|diagnose|delete|submit|send|dose|unlock|dispatch)\b/.test(
      q,
    )
  )
    return reply(
      'I can explain steps only. Use the authorized workflow for decisions or changes. Nothing was sent.',
    );
  if (
    last >= 0 &&
    /^(and |what |what s |then )?(next|why|how|where|again|then|after that|what next)$/.test(
      q,
    )
  ) {
    return reply(
      (home
        ? 'If you are unsure, pause and ask your caregiver or clinic. '
        : 'Use the available shortcuts below. If missing, check your workspace and selected patient. ') +
        samples[last][home ? 3 : 2],
      last,
    );
  }
  const tokens = q.split(/ +/).filter((t) => vocab.has(t));
  const scores = words
    .map((list, i) => ({
      i,
      value: tokens.reduce(
        (n, t) =>
          n +
          Math.log((list.includes(t) ? 5 : 1) / (4 * list.length + vocab.size)),
        0,
      ),
    }))
    .sort((a, b) => b.value - a.value);
  if (!tokens.length || scores[0].value - scores[1].value < 0.35)
    return reply(
      home
        ? 'Do you need help with daily questions, camera setup or larger text?'
        : 'Which task do you mean? Try a room number, a visit, or one of your shortcuts.',
    );
  const i = scores[0].i;
  return reply(samples[i][home ? 3 : 2], i);
}
