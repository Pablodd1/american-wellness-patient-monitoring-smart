import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

// Same-origin assets: no runtime CDN dependency or camera-frame upload.
const folder = new URL('../public/vision/', import.meta.url);
async function copyFile(source, target) {
  const content = await readFile(source);
  try {
    if (content.equals(await readFile(target))) return;
  } catch {}
  await writeFile(target, content);
}
await mkdir(folder, { recursive: true });
await copyFile(
  new URL(
    '../node_modules/@mediapipe/tasks-vision/vision_bundle.mjs',
    import.meta.url,
  ),
  new URL('vision_bundle.mjs', folder),
);
for (const name of [
  'vision_wasm_internal',
  'vision_wasm_nosimd_internal',
  'vision_wasm_module_internal',
]) {
  for (const ext of ['js', 'wasm']) {
    await copyFile(
      new URL(
        `../node_modules/@mediapipe/tasks-vision/wasm/${name}.${ext}`,
        import.meta.url,
      ),
      new URL(`${name}.${ext}`, folder),
    );
  }
}
const specifications = {
  hand: {
    file: 'hand_landmarker.task',
    model: 'MediaPipe Hand Landmarker float16 v1',
    source:
      'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
    sha256: 'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1',
  },
  face: {
    file: 'face_landmarker.task',
    model: 'MediaPipe Face Landmarker float16 v1',
    source:
      'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
    sha256: '64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff',
  },
  body: {
    file: 'pose_landmarker_lite.task',
    model: 'MediaPipe Pose Landmarker Lite float16 v1',
    source:
      'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
    sha256: '59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a',
  },
};
const models = {};
for (const [key, specification] of Object.entries(specifications)) {
  const target = new URL(specification.file, folder);
  let bytes;
  try {
    bytes = await readFile(target);
  } catch {
    const response = await fetch(specification.source);
    if (!response.ok)
      throw new Error(`${key} model download failed: ${response.status}`);
    bytes = Buffer.from(await response.arrayBuffer());
    await writeFile(target, bytes);
  }
  const actual = createHash('sha256').update(bytes).digest('hex');
  if (actual !== specification.sha256)
    throw new Error(
      `Pinned ${key} model hash mismatch; refusing unreviewed model change`,
    );
  models[key] = { ...specification, bytes: bytes.length };
}
const hand = models.hand;
await writeFile(
  new URL('manifest.json', folder),
  JSON.stringify(
    {
      // Preserve the hand fields for the existing hand-only worker.
      model: hand.model,
      runtime: '@mediapipe/tasks-vision@1.0.1',
      source: hand.source,
      sha256: hand.sha256,
      bytes: hand.bytes,
      models,
    },
    null,
    2,
  ),
);
console.log(
  Object.fromEntries(
    Object.entries(models).map(([key, model]) => [
      key,
      { sha256: model.sha256, bytes: model.bytes },
    ]),
  ),
);
