// Native same-origin module worker: do not run vendor WASM imports through Vite.
import { FilesetResolver, HandLandmarker } from './vision/vision_bundle.mjs';

let detector = null;
self.onmessage = async ({ data: message }) => {
  try {
    if (message.type === 'init') {
      const manifestResponse = await fetch('/vision/manifest.json');
      if (!manifestResponse.ok) throw new Error('Assets unavailable');
      const manifest = await manifestResponse.json();
      const response = await fetch('/vision/hand_landmarker.task');
      if (!response.ok) throw new Error('Model unavailable');
      const bytes = await response.arrayBuffer();
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      const hash = Array.from(new Uint8Array(digest), (n) =>
        n.toString(16).padStart(2, '0'),
      ).join('');
      if (
        hash !== manifest.sha256 ||
        hash !==
          'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1'
      )
        throw new Error('Pinned model integrity mismatch');
      detector = await HandLandmarker.createFromOptions(
        await FilesetResolver.forVisionTasks('/vision', true),
        {
          baseOptions: {
            modelAssetBuffer: new Uint8Array(bytes),
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.7,
          minHandPresenceConfidence: 0.7,
          minTrackingConfidence: 0.7,
        },
      );
      self.postMessage({ type: 'ready', manifest });
    } else if (message.type === 'frame' && detector) {
      const inferenceStartedAt = performance.now();
      const result = detector.detectForVideo(message.bitmap, message.timeMs);
      const inferenceMs = performance.now() - inferenceStartedAt;
      self.postMessage({
        type: 'result',
        timeMs: message.timeMs,
        presentedFrames: message.presentedFrames ?? null,
        inferenceMs,
        landmarks: result.landmarks,
      });
    }
  } catch (error) {
    self.postMessage({
      type: 'error',
      detail: error instanceof Error ? error.message : 'Unknown engine failure',
    });
  } finally {
    message.bitmap?.close();
  }
};
