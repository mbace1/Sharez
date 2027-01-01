// lib/audio.js — synthesised sound through one master gain.
//
//   import { createAudio } from '../lib/audio.js';
//   const sfx = createAudio();
//   sfx.beep({ freq: 880, dur: 0.08 });                  // a blip
//   sfx.beep({ freq: 220, to: 55, dur: 0.3, type: 'sawtooth' });   // a slide down
//   sfx.noise({ dur: 0.25 });                            // a burst: hits, explosions
//
// Browsers start audio suspended until the first key, click, tap or pad press;
// this unlocks on the first of those by itself. Every voice goes through one
// master gain, so sfx.mute(true) really mutes and anything added later obeys it.
// The mute choice is remembered per browser (localStorage 'sharezMute').

export function createAudio({ volume = 0.5 } = {}) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return { beep() {}, noise() {}, mute() {}, get muted() { return true; }, ctx: null, master: null };
  const ctx = new AC();
  const master = ctx.createGain();
  let muted = false;
  try { muted = localStorage.getItem('sharezMute') === '1'; } catch {}
  master.gain.value = muted ? 0 : volume;
  master.connect(ctx.destination);

  const unlock = () => { if (ctx.state !== 'running') ctx.resume().catch(() => {}); };
  for (const ev of ['keydown', 'pointerdown', 'touchend']) addEventListener(ev, unlock, { capture: true });
  addEventListener('gamepadconnected', unlock);

  function env(g, t, dur, vol) {
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }

  return {
    ctx, master,
    /** an oscillator blip: type 'square' | 'sawtooth' | 'triangle' | 'sine'; `to` slides the pitch */
    beep({ freq = 440, to = null, dur = 0.1, type = 'square', vol = 0.3, when = 0 } = {}) {
      const t = ctx.currentTime + when;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (to) o.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + dur);
      env(g, t, dur, vol);
      o.connect(g).connect(master);
      o.start(t); o.stop(t + dur + 0.02);
    },
    /** white noise through a low-pass that closes over the burst */
    noise({ dur = 0.2, vol = 0.3, cutoff = 4000, when = 0 } = {}) {
      const t = ctx.currentTime + when;
      const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = buf; f.type = 'lowpass';
      f.frequency.setValueAtTime(cutoff, t); f.frequency.exponentialRampToValueAtTime(80, t + dur);
      env(g, t, dur, vol);
      src.connect(f).connect(g).connect(master);
      src.start(t);
    },
    mute(on) {
      muted = on;
      master.gain.setTargetAtTime(on ? 0 : volume, ctx.currentTime, 0.02);
      try { localStorage.setItem('sharezMute', on ? '1' : '0'); } catch {}
    },
    get muted() { return muted; },
  };
}
