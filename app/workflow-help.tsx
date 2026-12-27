'use client';
import { useState } from 'react';
import VoiceControls from './voice-controls';

type Choice = { label: string; run: () => void; terms?: string };
const topics: Record<string, string> = {
  Cameras: 'room|rooms|camera|cameras|see the room|video',
  Patients: 'roster|patient|patients|who is here|find someone|schedule|list',
  'Review queue':
    'who needs help|who needs attention|review|flagged|alerts|paused|waiting',
  'Local equipment': 'webcam|test camera|equipment|my camera|camera setup',
  'Visit & note': 'note|scribe|consult|call|visit|documentation|charting',
  Monitoring:
    'pressure|bp|scale|weight|pulse|heart rate|hrv|movement|vitals|measurements|devices|numbers',
  Reminders: 'remind|text|email|reminder|follow up|message',
  Location: 'transfer|location|move|change rooms',
  Billing: 'billing|codes|insurance|cpt|claim|medicare|medicaid',
  'Initial evaluation':
    'registration|register|intake|baseline|new patient|scribe|evaluation',
  'Mission control': 'dashboard|results|monitoring|mission control',
  'Billing handoff': 'billing|claims|codes|insurance',
  'Cognitive assessments': 'memory|cognition|cognitive',
  'Live demo review': 'review|pending|attention',
  'Tools & activity': 'tools|devices|activity',
  'System health': 'system|errors|health',
};
const clean = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .trim()
    .replace(/ +/g, ' ');
export default function WorkflowHelp({
  choices,
  scope,
}: {
  choices: Choice[];
  scope: string;
}) {
  const [options, set] = useState<string[]>([]);
  const [large, enlarge] = useState(false);
  function guide(words: string) {
    const q = clean(words);
    const hits = choices.filter((c) =>
      [c.label, ...(c.terms ?? topics[c.label] ?? '').split('|')].some(
        (t) => t && (' ' + q + ' ').includes(' ' + clean(t) + ' '),
      ),
    );
    const found = hits.length ? hits : choices;
    set(found.map((x) => x.label));
    return hits.length
      ? 'Choose a destination below. No changes made.'
      : 'Try one of these destinations or ask a colleague. No changes made.';
  }
  return (
    <section
      style={{
        padding: '12px',
        border: '1px solid #bdd7d4',
        borderRadius: 14,
        background: 'white',
        color: '#133c46',
        marginBlock: 12,
      }}
    >
      <details>
        <summary style={{ cursor: 'pointer', fontSize: 18, fontWeight: 700 }}>
          Find a task · voice or text
        </summary>
        <p>
          Ask in your own words. Say “Wellness, who needs attention?” Then say
          “Wellness, open” and the exact destination. Only navigation is
          available.
        </p>
        <button
          type="button"
          onClick={() => enlarge(!large)}
          aria-pressed={large}
        >
          Large shortcuts
        </button>
        <VoiceControls
          scope={scope}
          answerDaily={() => ''}
          navigate={(words) => {
            const names = choices.filter(
              (c) => clean(words) === 'open ' + clean(c.label),
            );
            if (names.length === 1) {
              names[0].run();
              set([]);
              return 'Selected ' + names[0].label;
            }
            return guide(words);
          }}
        />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {choices
            .filter((c) => !options.length || options.includes(c.label))
            .map((c) => (
              <button
                type="button"
                style={{ fontSize: large ? 23 : 17, minHeight: 48 }}
                key={c.label}
                onClick={() => {
                  set([]);
                  c.run();
                }}
              >
                {c.label}
              </button>
            ))}
        </div>
        {options.length > 0 && (
          <button type="button" onClick={() => set([])}>
            All shortcuts
          </button>
        )}
      </details>
    </section>
  );
}
