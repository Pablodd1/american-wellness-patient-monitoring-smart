import { inspectFramePixels, FRAME_QUALITY_VERSION } from './frame-quality.mjs';
// Same-origin face/body landmark worker. It only returns landmarks for local
// deterministic acquisition-quality checks; no image leaves the browser.
import {
  FaceLandmarker,
  FilesetResolver,
  PoseLandmarker,
} from './vision/vision_bundle.mjs';

const pinned = {
  face: '64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff',
  body: '59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a',
};
let detector = null;
let mode = null;
const pixelCanvas = new OffscreenCanvas(32, 32);
const pixelContext = pixelCanvas.getContext('2d', {willReadFrequently:true});

self.onmessage = async ({ data: message }) => {
  try {
    if (message.type === 'init') {
      if (!['face', 'body'].includes(message.mode))
        throw new Error('Unsupported observation mode');
      mode = message.mode;
      const manifestResponse = await fetch('/vision/manifest.json');
      if (!manifestResponse.ok) throw new Error('Assets unavailable');
      const manifest = await manifestResponse.json();
      const asset = manifest.models[mode];
      const response = await fetch(`/vision/${asset.file}`);
      if (!response.ok) throw new Error('Model unavailable');
      const bytes = await response.arrayBuffer();
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      const hash = Array.from(new Uint8Array(digest), (number) =>
        number.toString(16).padStart(2, '0'),
      ).join('');
      if (hash !== asset.sha256 || hash !== pinned[mode])
        throw new Error('Pinned model integrity mismatch');
      const fileset = await FilesetResolver.forVisionTasks('/vision', true);
      const baseOptions = {
        modelAssetBuffer: new Uint8Array(bytes),
        delegate: 'CPU',
      };
      detector =
        mode === 'face'
          ? await FaceLandmarker.createFromOptions(fileset, {
              baseOptions,
              runningMode: 'VIDEO',
              numFaces: 2,
              minFaceDetectionConfidence: 0.7,
              minFacePresenceConfidence: 0.7,
              minTrackingConfidence: 0.7,
              outputFaceBlendshapes: false,
              outputFacialTransformationMatrixes: false,
            })
          : await PoseLandmarker.createFromOptions(fileset, {
              baseOptions,
              runningMode: 'VIDEO',
              numPoses: 2,
              minPoseDetectionConfidence: 0.7,
              minPosePresenceConfidence: 0.7,
              minTrackingConfidence: 0.7,
              outputSegmentationMasks: false,
            });
      self.postMessage({ type: 'ready', asset, runtime: manifest.runtime, pixelGuard: FRAME_QUALITY_VERSION });
    } else if (message.type === 'frame' && detector && mode) {
      const inferenceStartedAt = performance.now();
      pixelContext.drawImage(message.bitmap, 0, 0, 32, 32);
      const inputQuality = inspectFramePixels(pixelContext.getImageData(0, 0, 32, 32).data);
      const result = inputQuality.usable ? detector.detectForVideo(message.bitmap, message.timeMs) : null;
      const inferenceMs = performance.now() - inferenceStartedAt;
      self.postMessage({
        type: 'result',
        mode,
        timeMs: message.timeMs,
        presentedFrames: message.presentedFrames ?? null,
        inferenceMs,
        inputQuality,
        landmarks: result ? (mode === 'face' ? result.faceLandmarks : result.landmarks) : [],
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
