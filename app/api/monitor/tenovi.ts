import { env } from 'cloudflare:workers';
import type { Person } from '@/lib/monitor';
import { normalizeMeasurements } from '@/lib/tenovi-measurements.mjs';

type Link = {
  owner: string;
  patient: string;
  external: string;
  device: string;
  kind: 'scale' | 'cuff';
  version: number;
  since: string;
  until: string;
  unit: string;
};
export function connections(
  owner: string,
  p: Pick<Person, 'patient' | 'version'>,
) {
  try {
    const c = JSON.parse(
      (env as unknown as { AW_TENOVI?: string }).AW_TENOVI || '{}',
    );
    const all: Link[] = c.links;
    if (
      c.mode !== 'fictional-bench' ||
      typeof c.key !== 'string' ||
      !c.key.trim() ||
      typeof c.domain !== 'string' ||
      !/^[a-zA-Z0-9_-]+$/.test(c.domain) ||
      !Array.isArray(all)
    )
      return [];
    return all
      .filter(
        (x) =>
          x.owner === owner &&
          x.patient === p.patient &&
          x.version === p.version &&
          typeof x.external === 'string' &&
          x.external.trim() &&
          typeof x.device === 'string' &&
          /^[a-zA-Z0-9_-]+$/.test(x.device) &&
          (x.kind === 'scale'
            ? x.unit === 'lb'
            : x.kind === 'cuff' && x.unit === 'mmHg') &&
          Date.parse(x.since) <= Date.now() &&
          Date.parse(x.until) > Date.now() &&
          all.filter((y) => y.device === x.device).length === 1 &&
          !all.some(
            (y) =>
              y.external === x.external &&
              (y.owner !== owner || y.patient !== p.patient),
          ),
      )
      .map((x) => ({ ...x, key: c.key, domain: c.domain }));
  } catch {
    return [];
  }
}
export async function fetchBench(owner: string, p: Person, now: string) {
  const links = connections(owner, p);
  if (!links.length || links.length > 2) throw Error();
  const sets = await Promise.all(
    links.map(async (link) => {
      const response = await fetch(
        'https://api2.tenovi.com/clients/' +
          link.domain +
          '/hwi/hwi-devices/' +
          link.device +
          '/measurements/',
        {
          headers: {
            Authorization: 'Api-Key ' + link.key,
            Accept: 'application/json',
            'Cache-Control': 'no-cache',
          },
          redirect: 'error',
          signal: AbortSignal.timeout(7500),
        },
      );
      if (!response.ok || !response.body) throw Error();
      const reader = response.body.getReader();
      let raw = '';
      const decoder = new TextDecoder();
      while (true) {
        const part = await reader.read();
        if (part.done) break;
        raw += decoder.decode(part.value, { stream: true });
        if (raw.length > 1500000) {
          await reader.cancel();
          throw Error();
        }
      }
      const batch = JSON.parse(raw + decoder.decode());
      if (
        !Array.isArray(batch) ||
        batch.length >= 1000 ||
        Date.parse(link.until) <= Date.now()
      )
        throw Error();
      const rows = batch.filter(
        (r) =>
          r.patient_id === link.external &&
          r.hwi_device_id === link.device &&
          r.estimated_timestamp === false &&
          Date.parse(r.timestamp) >= Date.parse(link.since) &&
          Date.parse(r.timestamp) <= Date.parse(now) &&
          (link.kind === 'scale'
            ? r.metric === 'weight'
            : ['blood_pressure', 'pulse'].includes(r.metric)),
      );
      if (!rows.length) return [];
      if (rows.length > 40) throw Error();
      return normalizeMeasurements(
        rows,
        {
          organizationId: owner,
          patientId: p.patient,
          externalPatientId: link.external,
          hwiDeviceId: link.device,
          kind: link.kind,
        },
        now,
      ).map((r) => {
        const bp = r.metric === 'blood_pressure',
          scale = r.metric === 'weight';
        if (bp && r.values[0].value <= r.values[1].value) throw Error();
        return {
          source: 'bench:' + r.eventKey,
          device: link.kind + ' · Tenovi bench',
          metric: bp ? 'Blood pressure' : scale ? 'Weight' : 'Heart rate',
          value: r.values.map((v) => v.value).join('/'),
          unit: bp ? 'mmHg' : scale ? 'lb' : 'bpm',
          observed: new Date(r.sourceObservedAt).toISOString(),
        };
      });
    }),
  );
  return sets.flat();
}
