import test from 'node:test';
import assert from 'node:assert/strict';
import {
  billingSummary,
  makePatients,
  PERIOD,
  recordDocument,
  recordEvent,
  draftNote,
} from '../lib/mission-control.mjs';

function sample(days, minutes) {
  const p = makePatients()[4];
  p.events = Array.from({ length: days }, (_, i) => ({
    id: `d${i}`,
    patientId: p.id,
    date: `2026-09-${String(i + 1).padStart(2, '0')}`,
    kind: 'data',
    minutes: 0,
    eligible: true,
    duplicate: false,
    detail: 'fixture',
    actor: 'fixture',
  }));
  p.events.push({
    id: 'time',
    patientId: p.id,
    date: '2026-09-10',
    kind: 'management',
    minutes,
    eligible: true,
    duplicate: false,
    detail: 'fixture',
    actor: 'fixture',
  });
  p.events.push({
    id: 'call',
    patientId: p.id,
    date: '2026-09-10',
    kind: 'interactive',
    minutes: 0,
    eligible: true,
    duplicate: false,
    detail: 'fixture',
    actor: 'fixture',
  });
  return p;
}
test('device day thresholds select alternative codes; duplicates and future days do not count', () => {
  for (const [days, code] of [
    [0, null],
    [1, null],
    [2, '98985'],
    [15, '98985'],
    [16, '98977'],
    [19, '98977'],
  ])
    assert.equal(billingSummary(sample(days, 20)).supplyCode, code);
  const p = sample(16, 20);
  p.events.push({ ...p.events[0], id: 'same-day' });
  assert.equal(billingSummary(p).days, 16);
  assert.equal(billingSummary(sample(30, 20)).days, 19);
  assert.equal(
    billingSummary(sample(30, 20), { ...PERIOD, asOf: '2026-09-30' }).days,
    30,
  );
});
test('management thresholds and add-on units never stack the two base codes', () => {
  for (const [minutes, code, units] of [
    [0, null, 0],
    [9, null, 0],
    [10, '98979', 0],
    [19, '98979', 0],
    [20, '98980', 0],
    [39, '98980', 0],
    [40, '98980', 1],
    [60, '98980', 2],
  ]) {
    const b = billingSummary(sample(2, minutes));
    assert.equal(b.managementCode, code);
    assert.equal(b.additionalUnits, units);
  }
});
test('reminders, exercise and AI time do not count; interaction cannot be replaced by a message', () => {
  const p = sample(16, 20);
  p.events = p.events.filter((e) => e.kind !== 'interactive');
  for (const kind of ['reminder', 'exercise', 'ai'])
    p.events.push({ ...p.events[0], id: kind, kind, minutes: 999 });
  const b = billingSummary(p);
  assert.equal(b.minutes, 20);
  assert.equal(b.interactive, false);
  assert.ok(b.percent < 100);
  assert.ok(b.missing.some((x) => x.includes('Real-time')));
});
test('calendar month, wrong patient, invalid dates, duplicate and ineligible work excluded', () => {
  const p = sample(2, 10),
    time = p.events.find((e) => e.kind === 'management');
  p.events.push(
    { ...time, id: 'august', date: '2026-08-31' },
    { ...time, id: 'other', patientId: 'other' },
    { ...time, id: 'duplicate', duplicate: true },
    { ...time, id: 'ineligible', eligible: false },
    { ...time, id: 'bad-date', date: '2026-09-00' },
    { ...time, id: 'nan', minutes: NaN },
    { ...time, id: 'negative', minutes: -10 },
    { ...time },
  );
  assert.equal(billingSummary(p).minutes, 10);
});
test('missing clinical/device/coding evidence blocks completeness irrespective of improvement', () => {
  const p = sample(16, 40);
  assert.equal(billingSummary(p).percent, 100);
  delete p.documents.device;
  assert.ok(billingSummary(p).percent < 100);
  assert.equal(billingSummary(p).claimEnabled, false);
  p.points = p.points.map((x) => ({ ...x, tug: 40, sara: 40 }));
  assert.ok(billingSummary(p).percent < 100);
});
test('out-of-version periods cannot reach full readiness', () => {
  const b = billingSummary(sample(16, 40), {
    month: '2026-10',
    start: '2026-10-01',
    end: '2026-10-30',
    asOf: '2026-10-19',
  });
  assert.equal(b.current, false);
  assert.equal(b.days, 0);
  assert.equal(b.minutes, 0);
  assert.equal(b.claimEnabled, false);
});
test('five cases are independent and reviews invalidate when new evidence arrives', () => {
  const patients = makePatients(),
    p = patients[4];
  assert.equal(new Set(patients.map((x) => x.id)).size, 5);
  const e = { ...p.events[0], id: 'new-time', kind: 'management', minutes: 10 };
  const next = recordEvent(p, e);
  assert.equal(next.noteSigned, false);
  assert.equal(next.documents.note, undefined);
  assert.equal(next.documents.coder, undefined);
  assert.ok(p.documents.coder);
  assert.equal(recordEvent(p, { ...e, patientId: patients[0].id }), p);
  assert.equal(recordEvent(p, p.events[0]), p);
  const reviewed = recordDocument(next, 'note');
  assert.ok(reviewed.documents.note);
  assert.equal(reviewed.documents.coder, undefined);
  assert.ok(recordDocument(reviewed, 'coder').documents.coder);
  assert.equal(recordDocument(p, 'invented'), p);
});
test('notes remain evidence-linked synthetic descriptions with no treatment efficacy assertion', () => {
  for (const p of makePatients()) {
    const note = draftNote(p);
    assert.ok(note.includes(p.id));
    assert.ok(note.includes('SYNTHETIC'));
    assert.ok(note.includes('do not establish treatment effect'));
    assert.ok(note.includes('Clinician must enter'));
  }
});

test('all five simulated workflows can complete documentation without ever enabling claims', () => {
  for (const original of makePatients()) {
    let p = structuredClone(original);
    const initial = billingSummary(p);
    if (initial.minutes < 10 || !initial.interactive) {
      p = recordEvent(p, { id: p.id + '-rehearsal-time', patientId: p.id, date: PERIOD.asOf, kind: 'management', minutes: 10, eligible: true, duplicate: false, detail: 'Simulated care-plan review', actor: 'Demo qualified practitioner' });
      p = recordEvent(p, { id: p.id + '-rehearsal-call', patientId: p.id, date: PERIOD.asOf, kind: 'interactive', minutes: 0, eligible: true, duplicate: false, detail: 'Simulated synchronous call; included above', actor: 'Demo qualified practitioner' });
    }
    for (const key of ['baseline','diagnosis','plan','consent','device','practitioner','coverage','conflicts','education','note','coder']) p = recordDocument(p, key);
    const result = billingSummary(p);
    assert.equal(result.percent, 100, p.id);
    assert.equal(result.claimEnabled, false);
    assert.equal(result.days, initial.days);
    assert.equal(original.events.some(e => e.id.includes('rehearsal')), false);
  }
});

test('future-dated documents do not satisfy a current-period checklist', () => {
  const p = sample(16, 40);
  p.documents.device.date = '2026-10-01';
  p.documents.coder.date = '2026-10-01';
  assert.ok(billingSummary(p).percent < 100);
  assert.ok(billingSummary(p).missing.some(x => x.includes('medical-device')));
});
