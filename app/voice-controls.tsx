'use client';
import { useEffect, useRef, useState } from 'react';
import { guideMessage } from '@/lib/guide';
import { Button } from '@/components/ui/button';
import { parseVoiceCommand, voiceCommands } from '@/lib/voice-commands.mjs';

type Recognition = {
  processLocally: boolean;
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult:
    | ((event: {
        resultIndex: number;
        results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
      }) => void)
    | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  abort: () => void;
};
type Constructor = {
  new (): Recognition;
  available?: (options: {
    langs: string[];
    processLocally: boolean;
  }) => Promise<string>;
  install?: (options: { langs: string[] }) => Promise<boolean>;
};
export default function VoiceControls({
  scope,
  navigate,
  display,
  answerDaily,
  es = false,
}: {
  scope: string;
  display?: (large: boolean, contrast: boolean) => void;
  navigate?: (words: string) => string;
  answerDaily: (question: number, answer: number) => string;
  es?: boolean;
}) {
  const language = es ? 'es-ES' : 'en-US';
  const context = useRef(-1);
  function execute(phrase: string, typed = false) {
    if (navigate) {
      const words = phrase
        .toLowerCase()
        .replace(/[,.!?]/g, ' ')
        .trim();
      if (/^(wellness +)?(voice off|stop)$/.test(words)) {
        stop();
        setStatus('Voice is off.');
        return;
      }
      if (
        !typed &&
        (!/^wellness +/.test(words) || window.speechSynthesis?.speaking)
      )
        return;
      setStatus(navigate(words.replace(/^wellness +/, '')));
      return;
    }
    const request = phrase
      .toLowerCase()
      .replace(/[,.!?]/g, '')
      .trim();
    if (
      display &&
      /^(wellness (larger text|bigger text|high contrast|normal display)|bienestar (letra grande|alto contraste|pantalla normal))$/.test(
        request,
      )
    ) {
      display(!/normal/.test(request), /contrast/.test(request));
      setStatus(es ? 'Pantalla actualizada.' : 'Display updated.');
      return;
    }
    const command = parseVoiceCommand(phrase, es ? 'es' : 'en');
    if (
      window.speechSynthesis?.speaking &&
      command !== 'stop' &&
      command !== 'i need help' &&
      command !== 'voice off'
    )
      return;
    if (command?.startsWith('daily-')) {
      const [, question, answer] = command.split('-');
      const field = document.querySelector(
        'select[data-question="' + question + '"]',
      );
      if (field?.checkVisibility() && !field.matches(':disabled')) {
        setStatus(
          question + ' · ' + answerDaily(Number(question), Number(answer)),
        );
      } else
        setStatus(es ? 'Pregunta no disponible.' : 'Question unavailable.');
      return;
    }
    if (!command && !es && (typed || /^wellness\b/i.test(phrase))) {
      const reply = guideMessage(
        request.replace(/^wellness +/, ''),
        true,
        context.current,
      );
      context.current = reply.index;
      if (
        reply.index !== -1 ||
        typed ||
        /emergency|911|choking|fell|urgent|chest pain|breathe/.test(request)
      ) {
        setStatus(reply.answer);
        return;
      }
    }
    if (!command && !es && /^wellness\b/i.test(phrase)) {
      setStatus(
        /arm|body|hand|move/i.test(phrase)
          ? 'For an assigned task, try “Wellness arm task”, “Wellness hand view” or “Wellness read task”.'
          : /face|camera/i.test(phrase)
            ? 'Try “Wellness face task” or “Wellness camera off”.'
            : /help|hurt|pain|dizzy/i.test(phrase)
              ? 'Stop and contact your care team. Say “Stop” to leave practice. No alert was sent.'
              : 'Try “Wellness read instructions” or “Wellness repeat instruction”. No action taken.',
      );
      return;
    }
    if (!command) {
      setStatus(
        es
          ? 'No reconocido. Use Bienestar y una acción de la lista.'
          : 'Command not recognized. Say “Wellness” followed by a listed command.',
      );
      return;
    }
    if (command === 'voice off') {
      stop();
      setStatus('Voice is off.');
      return;
    }
    if (command === 'i am ready') {
      const checkbox = Array.from(
        document.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'),
      ).find((el) => !!el.closest('.care-ready') && el.checkVisibility());
      if (checkbox && !checkbox.checked) checkbox.click();
      setStatus(
        checkbox
          ? 'Readiness confirmed. Use the visible start button or its voice command.'
          : 'Readiness is not available on this screen.',
      );
      return;
    }
    const label = voiceCommands[command as keyof typeof voiceCommands];
    const button = Array.from(
      document.querySelectorAll<HTMLButtonElement>('button'),
    ).find(
      (el) =>
        (el.dataset.voiceLabel ?? el.textContent?.trim()) === label &&
        !el.disabled &&
        el.checkVisibility(),
    );
    if (button) {
      button.click();
      setStatus(es ? 'Acción aceptada.' : `Command accepted: ${command}.`);
    } else
      setStatus(
        es
          ? 'Acción no disponible en este paso.'
          : 'That action is not available yet. Follow the current step.',
      );
  }
  const anchor = useRef<HTMLElement>(null);
  const [listening, setListening] = useState(false);
  const [status, setStatus] = useState(
    es
      ? 'Voz desactivada. Puede usar los botones.'
      : 'Voice is off. A caregiver can enable it once, or use your device’s accessibility voice controls.',
  );
  const [installable, setInstallable] = useState(false);
  const recognition = useRef<Recognition | null>(null);
  const wanted = useRef(false);
  const generation = useRef(0);
  function stop() {
    wanted.current = false;
    generation.current++;
    recognition.current?.abort();
    recognition.current = null;
    setListening(false);
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden) {
        stop();
        setStatus('Voice stopped when the page was hidden.');
      }
    };
    const panel = anchor.current?.closest('details');
    const collapse = () => {
      if (!panel?.open) stop();
    };
    panel?.addEventListener('toggle', collapse);
    document.addEventListener('visibilitychange', hide);
    return () => {
      panel?.removeEventListener('toggle', collapse);
      document.removeEventListener('visibilitychange', hide);
      stop();
    };
  }, [scope]);
  function constructor() {
    const w = window as unknown as {
      SpeechRecognition?: Constructor;
      webkitSpeechRecognition?: Constructor;
    };
    return w.SpeechRecognition ?? w.webkitSpeechRecognition;
  }
  async function start(install = false) {
    stop();
    const ticket = generation.current;
    try {
      const C = constructor();
      if (!C)
        throw new Error(
          'Local voice commands are unavailable in this browser. Use your device’s Voice Control or Voice Access.',
        );
      const engine = new C();
      if (!('processLocally' in engine) || !C.available)
        throw new Error(
          'This browser cannot guarantee on-device recognition. Use your device’s accessibility voice controls.',
        );
      engine.processLocally = true;
      let state = await C.available({
        langs: [language],
        processLocally: true,
      });
      if (ticket !== generation.current) return;
      if (state === 'downloadable' && !install) {
        setInstallable(true);
        setStatus(
          es
            ? 'Instale el paquete de voz en español.'
            : 'Download the browser’s voice pack to enable local commands.',
        );
        return;
      }
      if (install && C.install) {
        setStatus('Installing local voice pack…');
        await C.install({ langs: [language] });
        state = await C.available({ langs: [language], processLocally: true });
      }
      if (ticket !== generation.current) return;
      if (state !== 'available')
        throw new Error(
          'Local voice pack is not ready. Device accessibility voice controls remain available.',
        );
      engine.lang = language;
      engine.continuous = true;
      engine.interimResults = false;
      recognition.current = engine;
      wanted.current = true;
      engine.onresult = (event) => {
        if (ticket !== generation.current || !wanted.current) return;
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (!event.results[i].isFinal) continue;
          execute(event.results[i][0].transcript);
          break;
        }
      };
      engine.onerror = () => {
        if (ticket !== generation.current) return;
        stop();
        setStatus(
          'Voice stopped or microphone permission was declined. Use the visible buttons or device accessibility controls.',
        );
      };
      engine.onend = () => {
        if (
          ticket === generation.current &&
          wanted.current &&
          !document.hidden
        ) {
          try {
            engine.start();
          } catch {
            stop();
            setStatus('Voice stopped. Enable it again when ready.');
          }
        }
      };
      engine.start();
      setListening(true);
      setInstallable(false);
      setStatus(
        es
          ? 'Escuchando en el dispositivo. Diga “apagar voz” para salir.'
          : navigate
            ? 'Listening locally. Say “Wellness” before your request.'
            : 'Listening locally. Say “Wellness read instructions”. Say “voice off” to stop listening.',
      );
    } catch (error) {
      if (ticket !== generation.current) return;
      stop();
      setStatus(
        es
          ? 'Voz local no disponible. Use los botones o escriba un comando.'
          : error instanceof Error
            ? error.message
            : 'Voice unavailable.',
      );
    }
  }
  return (
    <section
      ref={anchor}
      className="care-voice"
      aria-label="Hands-free controls"
    >
      <div>
        <strong>
          {es ? 'Control por voz' : 'Hands-free controls'} ·{' '}
          {es
            ? listening
              ? 'Escuchando'
              : 'Desactivado'
            : listening
              ? 'Listening'
              : 'Off'}
        </strong>
        <Button
          variant="outline"
          onClick={() =>
            listening ? (stop(), setStatus('Voice is off.')) : void start()
          }
        >
          {es
            ? listening
              ? 'Apagar voz'
              : 'Activar voz local'
            : listening
              ? 'Stop voice controls'
              : 'Enable local voice controls'}
        </Button>
        {installable && (
          <Button onClick={() => void start(true)}>
            {es ? 'Instalar voz' : 'Install voice pack'}
          </Button>
        )}
      </div>
      <output>{status}</output>
      <details open={navigate ? true : undefined}>
        <summary>{es ? 'Comandos disponibles' : 'What can I say?'}</summary>
        {navigate ? (
          <p>Say “voice off” to stop. Use fictional names only.</p>
        ) : es ? (
          <>
            <p>
              Diga “Bienestar” seguido de iniciar registro, leer instrucciones,
              igual, mejor, peor, ayuda para responder, marcar para revisión,
              continuar, abrir cámara, cerrar cámara, seguir brazos, revisar
              cara, leer tarea, pausar, reanudar o terminar registro.
            </p>
            <p>
              “Bienestar pregunta 2 sin cambios”. Opciones del 1 al 6 · sin
              respuesta, sin cambios, peor, no sé. Revise las respuestas antes
              de seguir.
            </p>
            <p>
              “Estoy listo” solo si está sentado con apoyo. “Alto” detiene la
              sesión. “Apagar voz” cierra el micrófono. No se llama a
              emergencias.
            </p>
          </>
        ) : (
          <>
            <p>
              “Wellness question 2 no change”. Questions 1–6 accept unreported,
              no change, worse or unsure. Check each answer before continuing.
              Say “Wellness flag for review” to save a stopped report.
            </p>
            <p>
              Say “Wellness” before: load test plan, start check in, about the
              same, better today, something feels worse, continue, open camera,
              camera off, body view, hand view, track body, track hand, track
              face, pause demo, resume demo, repeat instruction, read task,
              caregiver mode, i am the patient, read instructions, finish check
              in, show results, patient view.
            </p>
            <p>
              Say “I am ready” only when seated with support. “Stop” or “I need
              help” pauses the check-in. “Voice off” closes voice controls.
              These commands do not contact emergency services.
            </p>
            <p>
              Browser permission still requires a person’s approval. Audio is
              processed on-device; no cloud speech fallback, transcript storage
              or automatic clinical actions.
            </p>
          </>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = e.currentTarget;
            const phrase = new FormData(f).get('phrase');
            f.reset();
            if (typeof phrase === 'string') execute(phrase, true);
          }}
        >
          <label className="care-field">
            {es ? 'Escriba un comando' : 'Ask a question or type a command'}
            <input name="phrase" autoComplete="off" maxLength={160} required />
          </label>
          <Button type="submit">{es ? 'Ejecutar' : 'Run command'}</Button>
        </form>
      </details>
    </section>
  );
}
