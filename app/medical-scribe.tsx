'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import LocalDictation from './local-dictation';
import {
  SCRIBE_SECTIONS,
  scribeEntry,
  appendScribeSection,
} from '@/lib/medical-scribe.mjs';
import type { Intake } from './use-test-case';
export default function MedicalScribe({
  active,
  record,
  onPassage,
  onCapture,
}: {
  onCapture: (value: boolean) => void;
  active: boolean;
  record: Intake;
  onPassage: (draft: Partial<Intake>) => void;
}) {
  const [dictated, setDictated] = useState(false);
  const [speaker, setSpeaker] = useState('Clinician'),
    [section, setSection] = useState('transcript'),
    [captured, setCaptured] = useState(''),
    [listening, setListening] = useState(false),
    [reviewed, setReviewed] = useState(false),
    [status, setStatus] = useState('');
  function clear() {
    setCaptured('');
    setReviewed(false);
    setDictated(false);
    onCapture(false);
  }
  function append() {
    if (!active || listening || !reviewed || !captured.trim()) return;
    try {
      const entry = scribeEntry(
        captured,
        speaker,
        section,
        undefined,
        dictated ? 'reviewed passage with dictation' : 'reviewed typed passage',
      );
      const transcript = [record.transcript, entry].filter(Boolean).join('\n');
      if (transcript.length > 20000)
        throw Error(
          'Shorten the passage. The transcript limit is 20,000 characters.',
        );
      const fields =
        section === 'transcript'
          ? {}
          : { [section]: appendScribeSection(record, section, captured) };
      onPassage({ ...fields, transcript, transcriptReviewed: false });
      clear();
      setStatus(
        'Reviewed passage added. Check the full transcript and rebuild the note before approval.',
      );
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'Unable to add passage.');
    }
  }
  return (
    <section className="care-card">
      <h3>Medical scribe · evaluation dictation</h3>
      <p>
        1. Choose who is speaking. 2. Dictate or type a fictional passage. 3.
        Review and add it once. Rebuild or update the draft note after adding a
        passage. English dictation only; speaker labels are selected by you, not
        detected.
      </p>
      <p>
        Fictional demonstrations only. Audio is processed on-device and is not
        recorded or uploaded. This is guided dictation and note assembly, not an
        autonomous medical interpretation service.
      </p>
      <div className="ce-grid">
        <label className="care-field">
          Speaker
          <select
            value={speaker}
            disabled={listening || !!captured}
            onChange={(e) => setSpeaker(e.target.value)}
          >
            {['Clinician', 'Patient', 'Caregiver'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="care-field">
          Dictation destination
          <select
            value={section}
            disabled={listening || !!captured}
            onChange={(e) => setSection(e.target.value)}
          >
            {SCRIBE_SECTIONS.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <LocalDictation
        active={active}
        onListening={(value) => {
          setListening(value);
          onCapture(value || !!captured.trim());
        }}
        onText={(text) => {
          setCaptured((p) => [p, text].filter(Boolean).join(' '));
          setReviewed(false);
          setDictated(true);
          onCapture(true);
          setStatus('');
        }}
      />
      <label className="care-field">
        Current passage — type or correct dictation
        <textarea
          rows={5}
          value={captured}
          onChange={(e) => {
            setCaptured(e.target.value);
            setReviewed(false);
            onCapture(!!e.target.value.trim());
            setStatus('');
            if (!e.target.value.trim()) setDictated(false);
          }}
          disabled={!active || listening}
        />
      </label>
      <label className="care-ready">
        <input
          type="checkbox"
          disabled={listening || !captured.trim()}
          checked={reviewed}
          onChange={(e) => setReviewed(e.target.checked)}
        />{' '}
        I checked the speaker, negations, medication names, units and numbers.
        This passage belongs in the selected evaluation section.
      </label>
      <div className="care-choices">
        <Button
          disabled={!active || listening || !reviewed || !captured.trim()}
          onClick={append}
        >
          {section === 'transcript'
            ? 'Add reviewed passage to transcript'
            : 'Add reviewed passage to evaluation'}
        </Button>
        <Button
          variant="outline"
          disabled={listening || !captured}
          onClick={() => {
            clear();
            setStatus('Passage discarded. The saved text is unchanged.');
          }}
        >
          Clear passage / next section
        </Button>
      </div>
      <output className="care-notice">{status}</output>
      <p>
        Unadded passages are temporary. Save the evaluation to retain reviewed
        text. Leaving this workspace turns the microphone off.
      </p>
    </section>
  );
}
