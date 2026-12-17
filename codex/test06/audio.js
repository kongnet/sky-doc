// A slow, layered synthesizer score. Start the audio context on a user gesture.
const sound = (() => {
  let ctx, master, delay, clock, beat = 0, next = 0, volume = 0, duckUntil = 0;
  const synth = window.speechSynthesis;
  const chords = [
    [38,45,53,60,64],[34,41,53,57,60],[41,48,55,57,64],[36,43,50,55,62],
    [38,45,52,53,60],[34,41,48,55,62],[33,40,48,55,60],[36,43,50,55,64]
  ];
  const pitch = n => 440 * 2 ** ((n - 69) / 12);
  function ready() {
    if (!ctx && window.AudioContext) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      delay = ctx.createDelay(2);
      delay.delayTime.value = 0.94;
      const echo = ctx.createGain();
      echo.gain.value = 0.36;
      delay.connect(echo);
      echo.connect(delay);
      echo.connect(master);
    }
    if (ctx?.state === 'suspended') ctx.resume();
    return !!ctx;
  }
  function note(freq, at, peak, attack, length, out = master, type = 'sine') {
    const source = ctx.createOscillator(), gain = ctx.createGain();
    source.type = type;
    source.frequency.value = freq;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(peak, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(gain);
    gain.connect(out);
    if (out === master) gain.connect(delay);
    source.start(at);
    source.stop(at + length + .02);
  }
  function compose() {
    if (next < ctx.currentTime) next = ctx.currentTime + .02;
    while (next < ctx.currentTime + .45) {
      const chord = chords[Math.floor(beat / 8) % chords.length];
      if (beat % 8 === 0) {
        chord.forEach((n, i) => {
          const hz = pitch(n), level = [.28,.16,.11,.08,.07][i];
          note(hz, next, level, 1.7, 12);
          note(hz * 1.003, next, level * .48, 2.4, 13);
        });
      }
      const melody = [3,null,4,2,null,1,3,null,4,null,null,3,2,null,4,null][beat % 16];
      if (melody !== null) {
        const hz = pitch(chord[melody] + 12);
        note(hz,next,.062,.025,3.9);
        note(hz*2.01,next,.013,.02,1.2);
      }
      next += .82;
      beat++;
    }
  }
  function mix() {
    if (!ctx) return;
    const gain = volume * (performance.now() < duckUntil ? .28 : 1);
    master.gain.setTargetAtTime(gain, ctx.currentTime, .1);
  }
  function music(amount) {
    volume = amount * .54;
    if (volume && ready() && !clock) {
      next = ctx.currentTime + .03;
      compose();
      clock = setInterval(compose, 240);
    } else if (!volume && clock) {
      clearInterval(clock);
      clock = null;
    }
    mix();
  }
  let noise, lastImpact=-1;
  function crack(at,frequency,peak,length) {
    if (!noise) {
      noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.4),ctx.sampleRate);
      const samples=noise.getChannelData(0);
      for(let i=0;i<samples.length;i++) samples[i]=2*Math.random()-1;
    }
    const src=ctx.createBufferSource(), filter=ctx.createBiquadFilter(), amp=ctx.createGain();
    src.buffer=noise;
    filter.type='bandpass';
    filter.frequency.value=frequency;
    amp.gain.setValueAtTime(peak,at);
    amp.gain.exponentialRampToValueAtTime(.0001,at+length);
    src.connect(filter).connect(amp).connect(ctx.destination);
    src.start(at);
    src.stop(at+length);
  }
  function smash(at) {
    // A brief low punch, a brittle crack and a few trailing splinters.
    const body=ctx.createOscillator(), amp=ctx.createGain();
    body.frequency.setValueAtTime(185,at);
    body.frequency.exponentialRampToValueAtTime(46,at+.16);
    amp.gain.setValueAtTime(.24,at);
    amp.gain.exponentialRampToValueAtTime(.0001,at+.31);
    body.connect(amp).connect(ctx.destination);
    body.start(at);
    body.stop(at+.32);
    crack(at,590,.38,.29);
    crack(at+.012,4050,.21,.135);
    for (let i=0;i<6;i++) {
      const t=at+.025+Math.random()*.145;
      crack(t,2400+Math.random()*3800,.08,.058);
      note(1350+Math.random()*2300,t,.017,.002,.12,ctx.destination);
    }
  }
  function effect(type) {
    if (!ready()) return;
    const now=ctx.currentTime;
    if (type==='hit') {
      if (now-lastImpact<.025) return;
      lastImpact=now;
      crack(now,2650,.08,.065);
      note(164,now,.065,.003,.085,ctx.destination);
      const pulse=ctx.createOscillator(), gain=ctx.createGain(), at=ctx.currentTime;
      pulse.frequency.setValueAtTime(1060,at);
      pulse.frequency.exponentialRampToValueAtTime(180,at+.115);
      gain.gain.setValueAtTime(.067,at);
      gain.gain.exponentialRampToValueAtTime(.0001,at+.145);
      pulse.connect(gain).connect(ctx.destination);
      pulse.start(at);
      pulse.stop(at+.15);
      return;
    }
    if (type!=='miss') {
      smash(now);
      lastImpact=now;
    }
    const notes = {miss:[40], win:[81], level:[69,74,78,81,86]}[type];
    notes.forEach((n, i) => note(pitch(n), ctx.currentTime + i*.105,
      type==='win' ? .043 : .075, .006, type==='miss' ? .115 : .55,
      ctx.destination, type === 'miss' ? 'triangle' : 'sine'));
  }
  function read(text, unavailable, queue=false) {
    if (!synth || !window.SpeechSynthesisUtterance) return unavailable();
    if (!queue) synth.cancel();
    const msg = new SpeechSynthesisUtterance(text);
    const voices = synth.getVoices().filter(v => /^en[-_]/i.test(v.lang));
    const british = voices.filter(v => /^en[-_]GB/i.test(v.lang));
    const voice = british.find(v => /Daniel|Serena|Natural/i.test(v.name)) || british[0]
      || voices.find(v => /Samantha|Alex/i.test(v.name)) || voices[0];
    msg.lang = voice?.lang || 'en-GB';
    if (voice) msg.voice = voice;
    msg.rate = .9;
    msg.onerror = event => {
      if (!['interrupted','canceled'].includes(event.error)) unavailable();
    };
    duckUntil = performance.now() + 1650;
    mix();
    setTimeout(mix, 1680);
    synth.speak(msg);
  }
  synth?.getVoices();
  return {music, effect, read, stop:() => synth?.cancel()};
})();
