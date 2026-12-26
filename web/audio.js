// ── Sound: everything is synthesised, no samples ───────────────────────────────────────────────
const snd = (() => {
  let tune = true; try { tune = localStorage.getItem('fast-serious-music') !== 'off'; } catch { }
  let ac, master, eng, skid, wind, siren, music, muted = false, noise, step = 0, nextT = 0;
  const node = (type, f, g, dest) => { const o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.value = f; a.gain.value = g; o.connect(a).connect(dest); o.start(); return { o, a }; };
  const loop = (freq, q, type = 'bandpass') => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(master); s.start(); return { f, g }; };
  function start() {
    if (ac) { ac.resume?.(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); master = ac.createGain(); const c = ac.createDynamicsCompressor(); master.connect(c).connect(ac.destination); master.gain.value = muted ? 0 : .7;
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'lowpass'; f.frequency.value = 500; f.Q.value = 2; g.gain.value = 0; f.connect(g).connect(master); eng = { f, g, a: node('sawtooth', 60, .5, f), b: node('square', 30, .4, f), c: node('sawtooth', 91, .22, f) };
    skid = loop(1500, 5); wind = loop(600, .6); const sg = ac.createGain(); sg.gain.value = 0; sg.connect(master); siren = { g: sg, o: node('triangle', 700, 1, sg).o }; music = ac.createGain(); music.gain.value = tune ? .34 : 0; music.connect(master);
  }
  const env = (g, t, peak, dur) => { g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); };
  function tone(f0, f1, dur, vol, type = 'sine', t = ac?.currentTime, dest = master) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); env(g, t, vol, dur); o.connect(g).connect(dest); o.start(t); o.stop(t + dur + .02); }
  function hiss(freq, dur, vol, type = 'lowpass', t = ac?.currentTime, dest = master) { if (!ac) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.frequency.value = freq; env(g, t, vol, dur); s.connect(f).connect(g).connect(dest); s.start(t); s.stop(t + dur + .02); }
  const BASS = [0, 0, 12, 0, 0, 10, 0, 7, 0, 0, 12, 0, 3, 0, 5, 7], ROOT = [41, 41, 37, 39];
  function beat() { // a small original loop: four-bar bass line, kick, clap, hats
    if (!ac || muted || !tune) return; if (nextT < ac.currentTime) nextT = ac.currentTime + .05; const st = 60 / 126 / 4;
    while (nextT < ac.currentTime + .12) { const i = step % 16, bar = (step >> 4) % 4, f = 440 * 2 ** ((ROOT[bar] + BASS[i] - 69) / 12); if (i % 4 === 0) tone(130, 42, .16, .9, 'sine', nextT, music); if (i % 8 === 4) hiss(1800, .13, .35, 'highpass', nextT, music); if (i % 2) hiss(7000, .035, .16, 'highpass', nextT, music); if ([0, 2, 3, 5, 6, 8, 10, 11, 13, 14].includes(i)) tone(f, f * .99, .15, .32, 'sawtooth', nextT, music); step++; nextT += st; }
  }
  return {
    start, tone, hiss, get tune() { return tune; }, setTune(v) { tune = v; if (music) music.gain.value = v ? .34 : 0; try { localStorage.setItem('fast-serious-music', v ? 'on' : 'off'); } catch { } }, get on() { return !muted; }, toggle() { muted = !muted; if (master) master.gain.value = muted ? 0 : .7; return !muted; },
    quiet() { if (!ac) return; for (const g of [eng.g, skid.g, wind.g, siren.g]) g.gain.setTargetAtTime(0, ac.currentTime, .1); },
    drive(rpm, gas, speed, slide, boost, cops) { if (!ac) return; const t = ac.currentTime, f = 38 + rpm * 125; eng.a.o.frequency.setTargetAtTime(f, t, .03); eng.b.o.frequency.setTargetAtTime(f / 2, t, .03); eng.c.o.frequency.setTargetAtTime(f * 1.505, t, .03); eng.f.frequency.setTargetAtTime(260 + rpm * 900 + gas * 900 + boost * 1500, t, .05); eng.g.gain.setTargetAtTime(.1 + gas * .13, t, .05); skid.g.gain.setTargetAtTime(slide * .22, t, .05); wind.g.gain.setTargetAtTime(Math.min(.12, speed * .0015) + boost * .14, t, .1); siren.g.gain.setTargetAtTime(cops ? .035 : 0, t, .2); siren.o.frequency.setTargetAtTime(700 + 260 * Math.sin(t * 7), t, .03); beat(); },
    crash() { hiss(900, .5, .9); tone(150, 40, .3, .7, 'square'); }, boom() { hiss(420, 1.1, 1.1); tone(90, 25, .9, 1); }, good() { tone(660, 670, .1, .3, 'triangle'); tone(990, 1000, .22, .3, 'triangle', ac?.currentTime + .08); }, bad() { tone(200, 110, .25, .35, 'square'); }, nitro() { hiss(2600, .7, .45, 'bandpass'); }, beep(hi) { tone(hi ? 1040 : 520, hi ? 1040 : 520, hi ? .5 : .16, .3, 'square'); }, whoosh() { hiss(900, .4, .5, 'bandpass'); },
    win() { [0, 4, 7, 12].forEach((n, i) => tone(392 * 2 ** (n / 12), 392 * 2 ** (n / 12), .3, .3, 'triangle', ac?.currentTime + i * .11)); }, lose() { [0, -2, -4, -9].forEach((n, i) => tone(294 * 2 ** (n / 12), 290 * 2 ** (n / 12), .36, .3, 'triangle', ac?.currentTime + i * .2)); },
  };
})();
