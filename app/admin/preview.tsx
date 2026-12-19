'use client';
import { useRef, useState, useEffect } from 'react';
import { Video, VideoOff } from 'lucide-react';
export default function Preview() {
  const video = useRef<HTMLVideoElement>(null);
  const epoch = useRef(0);
  const stream = useRef<MediaStream | null>(null);
  const [state, setState] = useState('Off');
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [choice, setChoice] = useState('');
  const [agreed, setAgreed] = useState(false);
  const active = state === 'Live on this device' || state === 'Starting…';
  function stop(reason = 'Off') {
    epoch.current++;
    const current = stream.current;
    stream.current = null;
    current?.getTracks().forEach((t) => {
      t.onended = null;
      t.stop();
    });
    if (video.current) video.current.srcObject = null;
    setState(reason);
    setAgreed(false);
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
  }, []);
  async function start() {
    if (!agreed || active || document.hidden) return;
    const id = ++epoch.current;
    setState('Starting…');
    try {
      const local = await navigator.mediaDevices.getUserMedia({
        video: choice ? { deviceId: { exact: choice } } : true,
        audio: false,
      });
      if (id !== epoch.current || !video.current || document.hidden) {
        local.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = local;
      local.getVideoTracks()[0].onended = () => {
        if (id === epoch.current) stop('Camera disconnected');
      };
      video.current.srcObject = local;
      await video.current.play();
      if (id !== epoch.current) return;
      setState('Live on this device');
      const devices = await navigator.mediaDevices
        .enumerateDevices()
        .catch(() => []);
      if (id === epoch.current)
        setCameras(devices.filter((d) => d.kind === 'videoinput'));
    } catch {
      if (id === epoch.current) {
        setChoice('');
        stop('Camera unavailable. Check permission and reconnect the camera.');
      }
    }
  }
  return (
    <section className="ca-preview">
      <div>
        <h2>Camera check</h2>
        <p>
          Preview this computer or phone in an empty space. The preview stays
          local, with no sound or recording. Switching tabs or rooms stops it.
        </p>
        {cameras.length > 1 && (
          <label>
            Local camera
            <select
              disabled={active}
              value={choice}
              onChange={(e) => setChoice(e.target.value)}
            >
              <option value="">Default camera</option>
              {cameras.map((d, i) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label || 'Camera ' + (i + 1)}
                </option>
              ))}
            </select>
          </label>
        )}
        {!active && (
          <label>
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
            />{' '}
            I have permission and the space is empty.
          </label>
        )}
        {active ? (
          <button className="ca-stop" onClick={() => stop()}>
            <VideoOff /> Stop camera
          </button>
        ) : (
          <button disabled={!agreed} onClick={() => void start()}>
            <Video /> Start local preview
          </button>
        )}
        <output>{state}</output>
      </div>
      <div className="ca-feed">
        <video
          muted
          playsInline
          ref={video}
          aria-label="Local camera preview"
        />
        {!active && <VideoOff size={36} />}
      </div>
    </section>
  );
}
