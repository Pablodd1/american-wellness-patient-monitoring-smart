'use client';
import { rmssd } from '@/lib/monitor';
import { useState, useRef, useEffect } from 'react';
type Device = EventTarget & {
  gatt: {
    connect: () => Promise<{
      getPrimaryService: (id: string) => Promise<{
        getCharacteristic: (id: string) => Promise<Characteristic>;
      }>;
    }>;
    disconnect: () => void;
  };
};
type Characteristic = EventTarget & {
  value?: DataView;
  startNotifications: () => Promise<unknown>;
};
type Bluetooth = {
  requestDevice: (config: {
    filters: { services: string[] }[];
  }) => Promise<Device>;
};
export default function Hardware({
  room,
  allowed,
  patient,
  version,
}: {
  room: number;
  allowed: boolean;
  patient: string;
  version: number;
}) {
  const [mode, setMode] = useState('');
  const [status, setStatus] = useState('');
  const [ok, consent] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cleanup = useRef(() => {});
  function stop(message = 'Stopped') {
    cleanup.current();
    cleanup.current = () => {};
    setMode('');
    setStatus(message);
    consent(false);
    canvas.current?.getContext('2d')?.clearRect(0, 0, 640, 360);
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden) stop();
    };
    const leave = () => stop();
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', leave);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', leave);
      leave();
    };
  }, [room, allowed, patient, version]);
  async function start(kind: string) {
    if (mode || !ok || document.hidden || (kind === 'camera' && !allowed))
      return;
    setMode(kind);
    setStatus('Connecting…');
    let closed = false,
      device: Device | undefined,
      ch: Characteristic | undefined,
      timer: number | undefined;
    const controller = new AbortController();
    const lost = () => {
      if (!closed) stop('Connection lost');
    };
    const expire = window.setTimeout(
      () => stop('Session ended after one minute.'),
      60000,
    );
    const rr: number[] = [];
    // Compare reduced luminance grids only for this foreground connection.
    const grid = document.createElement('canvas');
    grid.width = 32;
    grid.height = 18;
    const sample = grid.getContext('2d', { willReadFrequently: true });
    let previous: number[] | undefined;
    function change() {
      if (!canvas.current || !sample) return '';
      sample.drawImage(canvas.current, 0, 0, 32, 18);
      const raw = sample.getImageData(0, 0, 32, 18).data;
      const next = Array.from(
        { length: 32 * 18 },
        (_, i) => (raw[4 * i] + 2 * raw[4 * i + 1] + raw[4 * i + 2]) / 4,
      );
      const before = previous;
      previous = next;
      if (!before) return ' · comparing next image';
      const changed = next.filter(
        (v, i) => Math.abs(v - before[i]) > 25,
      ).length;
      return (
        ' · scene change ' + Math.round((changed * 100) / next.length) + '%'
      );
    }
    function update() {
      const v = ch?.value;
      if (closed || !v) return;
      if (v.byteLength < 2 || (v.getUint8(0) & 1 && v.byteLength < 3)) {
        lost();
        return;
      }
      const bpm = v.getUint8(0) & 1 ? v.getUint16(1, true) : v.getUint8(1);
      const flags = v.getUint8(0);
      const offset = (flags & 1 ? 3 : 2) + (flags & 8 ? 2 : 0);
      if (
        !bpm ||
        (flags & 6) === 4 ||
        !(flags & 16) ||
        offset >= v.byteLength ||
        (v.byteLength - offset) % 2
      )
        rr.length = 0;
      else
        for (let pos = offset; pos + 1 < v.byteLength; pos += 2) {
          const interval = v.getUint16(pos, true);
          if (!interval) {
            rr.length = 0;
            break;
          }
          rr.push((interval * 1000) / 1024);
          if (rr.length > 60) rr.shift();
        }
      const variability = rr.length >= 10 ? rmssd(rr) : null;
      setStatus(
        (flags & 6) === 4
          ? 'Check sensor contact'
          : bpm
            ? bpm +
              ' bpm · ' +
              new Date().toLocaleTimeString() +
              (variability === null
                ? ' · no RR estimate'
                : ' · ' +
                  variability +
                  ' ms RMSSD · ' +
                  rr.length +
                  ' intervals · unvalidated')
            : 'No valid reading',
      );
      window.clearTimeout(timer);
      timer = window.setTimeout(lost, 10000);
    }
    cleanup.current = () => {
      closed = true;
      controller.abort();
      window.clearTimeout(timer);
      window.clearTimeout(expire);
      ch?.removeEventListener('characteristicvaluechanged', update);
      device?.removeEventListener('gattserverdisconnected', lost);
      device?.gatt?.disconnect();
    };
    try {
      if (kind === 'pattern') {
        const draw = () => {
          const ctx = canvas.current?.getContext('2d');
          if (closed || !ctx) return;
          ['#0f3344', '#00665b', '#507a82', '#203044'].forEach((color, i) => {
            ctx.fillStyle = color;
            ctx.fillRect(160 * i, 0, 160, 360);
          });
          ctx.fillStyle = 'white';
          ctx.font = 'bold 26px sans-serif';
          ctx.fillText('ROOM ' + room + '  /  SIMULATION ONLY', 30, 160);
          const stamp = new Date().toLocaleTimeString();
          ctx.fillText(stamp, 30, 205);
          ctx.fillRect(30 + (new Date().getSeconds() % 6) * 90, 260, 80, 60);
          setStatus(
            'Local pattern · ' + stamp + ' · no camera connected' + change(),
          );
          timer = window.setTimeout(draw, 1000);
        };
        draw();
        return;
      }
      if (kind === 'camera') {
        async function frame() {
          try {
            timer = window.setTimeout(
              () => stop('Snapshot timed out. View cleared.'),
              6000,
            );
            const res = await fetch('/api/room?room=' + room, {
              method: 'POST',
              headers: {
                'x-aw-view': 'confirm',
                'x-aw-patient': patient,
                'x-aw-version': String(version),
              },
              cache: 'no-store',
              signal: controller.signal,
            });
            if (!res.ok) throw Error();
            const bitmap = await createImageBitmap(await res.blob());
            if (closed) {
              bitmap.close();
              return;
            }
            const ctx = canvas.current?.getContext('2d');
            const scale = Math.min(640 / bitmap.width, 360 / bitmap.height),
              w = bitmap.width * scale,
              h = bitmap.height * scale;
            ctx?.clearRect(0, 0, 640, 360);
            ctx?.drawImage(bitmap, (640 - w) / 2, (360 - h) / 2, w, h);
            bitmap.close();
            setStatus(
              'YOLOX · ' +
                ({
                  '0': 'No detection · check view',
                  '1': 'One detection',
                  '2': 'Multiple detections · check view',
                }[res.headers.get('x-aw-people') ?? ''] ?? 'Unknown') +
                ' · Snapshot received ' +
                new Date().toLocaleTimeString() +
                ' · gateway ' +
                new Date(
                  Number(res.headers.get('x-aw-captured')),
                ).toLocaleTimeString() +
                change(),
            );
            window.clearTimeout(timer);
            timer = window.setTimeout(() => void frame(), 3000);
          } catch {
            if (!closed)
              stop('Room unavailable. Check access and camera gateway.');
          }
        }
        await frame();
        return;
      }
      const bt = (navigator as Navigator & { bluetooth?: Bluetooth }).bluetooth;
      if (!bt) {
        stop('Web Bluetooth unavailable. Try desktop Chrome or Edge.');
        return;
      }
      device = await bt.requestDevice({
        filters: [{ services: ['heart_rate'] }],
      });
      if (closed) return;
      device.addEventListener('gattserverdisconnected', lost);
      const server = await device.gatt.connect();
      if (closed) {
        device.gatt.disconnect();
        return;
      }
      ch = await (
        await server.getPrimaryService('heart_rate')
      ).getCharacteristic('heart_rate_measurement');
      if (closed) return;
      setStatus('Waiting for a heart rate…');
      timer = window.setTimeout(lost, 10000);
      ch.addEventListener('characteristicvaluechanged', update);
      await ch.startNotifications();
    } catch {
      if (!closed)
        stop('No connection. Check device compatibility and permission.');
    }
  }
  return (
    <section>
      <h2>Hardware check · Room {room}</h2>
      <p>
        {allowed
          ? 'Room access assigned. Snapshots refresh every three seconds when connected.'
          : 'Remote camera access is off.'}{' '}
        Bluetooth heart rate is a local equipment test. No readings are attached
        to the patient.
      </p>
      {!mode ? (
        <>
          <label>
            <input
              type="checkbox"
              checked={ok}
              onChange={(e) => consent(e.target.checked)}
            />{' '}
            Authorized empty room or test sensor only
          </label>
          <div className="ca-links">
            {allowed && (
              <button disabled={!ok} onClick={() => void start('camera')}>
                View room
              </button>
            )}
            {
              <button disabled={!ok} onClick={() => void start('pattern')}>
                Simulate room display
              </button>
            }
            <button disabled={!ok} onClick={() => void start('sensor')}>
              Pair heart rate sensor
            </button>
          </div>
        </>
      ) : (
        <button className="ca-stop" onClick={() => stop()}>
          Stop connection
        </button>
      )}
      <canvas
        hidden={mode !== 'camera' && mode !== 'pattern'}
        width={640}
        height={360}
        style={{ maxWidth: '100%' }}
        ref={canvas}
        aria-label="Remote room snapshot"
      />
      <output>{status}</output>
      {(mode === 'camera' || mode === 'pattern') && (
        <p>
          Scene change compares brightness between snapshots. Lighting and
          camera shifts count too. YOLOX checks gateway snapshots only while
          viewing. No fall or vital sign detection.
        </p>
      )}
    </section>
  );
}
