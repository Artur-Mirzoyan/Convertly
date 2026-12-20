/* MP3 encoder worker. Classic worker: lamejs is a plain script that defines a global. */
importScripts('../../vendor/lame.min.js');

const BLOCK = 1152 * 8;

/** Keep the bitrate within what the MPEG version for this sample rate allows. */
function limitBitrate(bitrate, sampleRate) {
  if (sampleRate >= 32000) return bitrate;
  return Math.min(bitrate, sampleRate >= 16000 ? 160 : 64);
}

function toInt16(float) {
  const out = new Int16Array(float.length);
  for (let i = 0; i < float.length; i++) {
    const s = Math.max(-1, Math.min(1, float[i]));
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return out;
}

function mix(channels) {
  const out = new Float32Array(channels[0].length);
  const k = 1 / channels.length;
  for (const ch of channels) for (let i = 0; i < out.length; i++) out[i] += ch[i] * k;
  return out;
}

self.onmessage = ({ data }) => {
  try {
    const { channels, sampleRate, mono } = data;
    const bitrate = limitBitrate(data.bitrate, sampleRate);
    const useMono = mono || channels.length === 1;
    const left = toInt16(useMono && channels.length > 1 ? mix(channels) : channels[0]);
    const right = useMono ? null : toInt16(channels[1]);

    const encoder = new lamejs.Mp3Encoder(useMono ? 1 : 2, sampleRate, bitrate);
    const parts = [];
    const total = left.length;
    let lastReport = 0;
    for (let i = 0; i < total; i += BLOCK) {
      const l = left.subarray(i, i + BLOCK);
      const chunk = right ? encoder.encodeBuffer(l, right.subarray(i, i + BLOCK)) : encoder.encodeBuffer(l);
      if (chunk.length) parts.push(new Uint8Array(chunk).buffer);
      const pct = Math.floor((i / total) * 100);
      if (pct >= lastReport + 2) { lastReport = pct; self.postMessage({ type: 'progress', value: pct / 100 }); }
    }
    const tail = encoder.flush();
    if (tail.length) parts.push(new Uint8Array(tail).buffer);
    self.postMessage({ type: 'done', parts }, parts);
  } catch (e) {
    self.postMessage({ type: 'error', message: 'MP3 encoding failed: ' + (e && e.message ? e.message : 'unknown error') });
  }
};
