'use client';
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
}: {
  room: number;
  allowed: boolean;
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
  }, [room, allowed]);
  async function start(kind: string) {
    if (mode || !ok || document.hidden || (kind !== 'sensor' && !allowed))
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
    function update() {
      const v = ch?.value;
      if (closed || !v) return;
      if (v.byteLength < 2 || (v.getUint8(0) & 1 && v.byteLength < 3)) {
        lost();
        return;
      }
      const bpm = v.getUint8(0) & 1 ? v.getUint16(1, true) : v.getUint8(1);
      setStatus(
        bpm
          ? bpm + ' bpm · ' + new Date().toLocaleTimeString()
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
          setStatus('Local pattern · ' + stamp + ' · no camera connected');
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
              headers: { 'x-aw-view': 'confirm' },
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
              'Snapshot received ' +
                new Date().toLocaleTimeString() +
                ' · capture time unverified',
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
            {allowed && (
              <button disabled={!ok} onClick={() => void start('pattern')}>
                Simulate room display
              </button>
            )}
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
    </section>
  );
}
