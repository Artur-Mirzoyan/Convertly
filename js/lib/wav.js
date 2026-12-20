/** 16-bit PCM WAV encoder. Works on plain Float32Array channels. No DOM access. */

export function mixDown(channels) {
  if (channels.length === 1) return channels[0];
  const n = channels[0].length;
  const out = new Float32Array(n);
  const k = 1 / channels.length;
  for (const ch of channels) for (let i = 0; i < n; i++) out[i] += ch[i] * k;
  return out;
}

/**
 * @param {Float32Array[]} channels
 * @param {number} sampleRate
 * @param {boolean} mono  mix every channel into one
 * @returns {ArrayBuffer}
 */
export function encodeWav(channels, sampleRate, mono = false) {
  const chs = mono && channels.length > 1 ? [mixDown(channels)] : channels;
  const nch = chs.length;
  const n = chs[0].length;
  const dataLength = n * nch * 2;
  if (dataLength + 44 > 0xffffffff) throw new Error('This audio is too long for a WAV file.');

  const buffer = new ArrayBuffer(44 + dataLength);
  const v = new DataView(buffer);
  const tag = (offset, s) => { for (let i = 0; i < s.length; i++) v.setUint8(offset + i, s.charCodeAt(i)); };
  tag(0, 'RIFF');
  v.setUint32(4, 36 + dataLength, true);
  tag(8, 'WAVEfmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, nch, true);
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * nch * 2, true);
  v.setUint16(32, nch * 2, true);
  v.setUint16(34, 16, true);
  tag(36, 'data');
  v.setUint32(40, dataLength, true);

  let o = 44;
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < nch; c++) {
      const s = Math.max(-1, Math.min(1, chs[c][i]));
      v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      o += 2;
    }
  }
  return buffer;
}
