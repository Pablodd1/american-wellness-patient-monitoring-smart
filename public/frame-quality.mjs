// Engineering rejection of blank/near-uniform camera input; not clinical confidence.
export const FRAME_QUALITY_VERSION = 'pixel-range-guard-v1';
export function inspectFramePixels(rgba) {
  if (!rgba || rgba.length < 16 || rgba.length % 4) return {usable:false, reason:'Camera image unavailable'};
  let low=255, high=0;
  for(let i=0;i<rgba.length;i+=4) {
    const value=0.2126*rgba[i]+0.7152*rgba[i+1]+0.0722*rgba[i+2];
    if (!Number.isFinite(value)) return {usable:false, reason:'Camera image unavailable'};
    low=Math.min(low,value); high=Math.max(high,value);
  }
  return high-low < 8
    ? {usable:false, reason:'Camera image is blank or nearly uniform'}
    : {usable:true, reason:'Pixel range available'};
}
