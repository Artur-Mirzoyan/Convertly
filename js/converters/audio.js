import { encodeWav } from '../lib/wav.js';

/** Sample rates the MP3 encoder accepts. */
const MP3_RATES = [8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000];
const MAX_BYTES = 400 * 1024 * 1024;

function createContext(needsMp3Rate) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) throw new Error('This browser can’t process audio.');
  let ctx = new AC();
  if (needsMp3Rate && !MP3_RATES.includes(ctx.sampleRate)) {
    ctx.close();
    try { ctx = new AC({ sampleRate: 44100 }); } catch { ctx = new AC(); }
  }
  return ctx;
}

async function decode(file, forMp3) {
  if (file.size > MAX_BYTES) throw new Error('This audio file is too large to convert in a browser (400 MB limit).');
  const ctx = createContext(forMp3);
  try {
    return await ctx.decodeAudioData(await file.arrayBuffer());
  } catch {
    throw new Error('This browser couldn’t decode that audio file. It may be damaged or use an unsupported codec.');
  } finally {
    ctx.close();
  }
}

/** MP3 encoding runs in a worker so the page stays responsive. */
function encodeMp3(buffer, { bitrate, mono }, onProgress) {
  return new Promise((resolve, reject) => {
    let worker;
    try {
      worker = new Worker(new URL('../workers/mp3.worker.js', import.meta.url));
    } catch {
      return reject(new Error('Your browser couldn’t start the MP3 encoder.'));
    }
    const done = () => worker.terminate();
    worker.onmessage = ({ data }) => {
      if (data.type === 'progress') onProgress(data.value);
      else if (data.type === 'done') { done(); resolve(new Blob(data.parts, { type: 'audio/mpeg' })); }
      else if (data.type === 'error') { done(); reject(new Error(data.message)); }
    };
    worker.onerror = () => { done(); reject(new Error('The MP3 encoder failed to load. Reload the page and try again.')); };

    // Copy each channel so the audio buffer stays intact while the copies move to the worker.
    const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i).slice());
    worker.postMessage({ channels, sampleRate: buffer.sampleRate, bitrate, mono }, channels.map((c) => c.buffer));
  });
}

export async function convert(file, ext, target, settings, onProgress = () => {}) {
  const buffer = await decode(file, target === 'mp3');
  if (target === 'mp3') return encodeMp3(buffer, settings, onProgress);
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i));
  return new Blob([encodeWav(channels, buffer.sampleRate, settings.mono)], { type: 'audio/wav' });
}
