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
const target = new URL('hand_landmarker.task', folder);
const source =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
let bytes;
try {
  bytes = await readFile(target);
} catch {
  const response = await fetch(source);
  if (!response.ok)
    throw new Error(`Model download failed: ${response.status}`);
  bytes = Buffer.from(await response.arrayBuffer());
  await writeFile(target, bytes);
}
const sha256 = createHash('sha256').update(bytes).digest('hex');
if (
  sha256 !== 'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1'
)
  throw new Error(
    'Pinned hand model hash mismatch; refusing unreviewed model change',
  );
await writeFile(
  new URL('manifest.json', folder),
  JSON.stringify(
    {
      model: 'MediaPipe Hand Landmarker float16 v1',
      runtime: '@mediapipe/tasks-vision@1.0.1',
      source,
      sha256,
      bytes: bytes.length,
    },
    null,
    2,
  ),
);
console.log({ sha256, bytes: bytes.length });
