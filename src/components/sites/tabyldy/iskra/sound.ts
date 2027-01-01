/** Sound of the greeting: one piece of music and a few effects, all quiet until the first tap. */

const FOLDER = "/sites/tabyldy/iskra/sound";
const MASTER = 0.8;
const MUSIC = 0.62;
/** A sound that was asked for while the browser kept audio locked is dropped after this. */
const TOO_LATE_MS = 8000;

const effects = {
  rumble: { gain: 1.2, echo: 0.2, takes: ["rumble"], ducks: 0 },
  blast: { gain: 1, echo: 0.5, takes: ["blast"], ducks: 0.55 },
  word: { gain: 0.55, echo: 0.12, takes: ["word1", "word2", "word3"], ducks: 0 },
  tap: { gain: 0.45, echo: 0, takes: ["tap"], ducks: 0 },
} as const;

export type Effect = keyof typeof effects;
type Stop = (fadeSeconds?: number) => void;

interface Voice {
  source: AudioBufferSourceNode;
  gain: GainNode;
}

export interface Sound {
  /** Loads the files ahead of time. */
  prepare: () => void;
  /** Must be called from a tap: browsers keep audio locked until then. */
  wake: () => void;
  effect: (name: Effect, volume?: number) => Stop;
  /** Starts the music from this second. */
  playMusic: (from: number, fadeSeconds: number) => void;
  stopMusic: (fadeSeconds: number) => void;
  mute: (isMuted: boolean) => void;
  /** Pauses everything while the page is hidden. */
  sleep: (isHidden: boolean) => void;
  dispose: () => void;
}

/** A short artificial echo of a wide valley. */
function valleyEcho(context: AudioContext) {
  const length = Math.floor(2.4 * context.sampleRate);
  const buffer = context.createBuffer(2, length, context.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let value = 0;
    for (let i = 0; i < length; i++) {
      const share = i / length;
      value += (0.3 * Math.exp(-4 * share) + 0.03) * (2 * Math.random() - 1 - value);
      data[i] = value * Math.exp(-5 * share) * Math.min(i / 600, 1) * (1 - share);
    }
  }
  return buffer;
}

function fadeOut({ source, gain }: Voice, now: number, seconds: number) {
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(gain.gain.value, now);
  gain.gain.linearRampToValueAtTime(0, now + seconds);
  source.stop(now + seconds + 0.05);
}

export function createSound(): Sound {
  let context: AudioContext | null = null;
  let output: GainNode | null = null;
  let musicOutput: GainNode | null = null;
  let echo: GainNode | null = null;
  let isMuted = false;
  let music: Voice | null = null;
  /** What the music should be doing, even while its file is still loading. */
  let score: { from: number; since: number; fade: number } | null = null;
  let lastTake = 0;
  let waiting: { since: number; start: () => void }[] = [];

  const buffers = new Map<string, Promise<AudioBuffer | null>>();
  const load = (name: string) => {
    const known = buffers.get(name);
    if (known) return known;
    const loading = fetch(`${FOLDER}/${name}.m4a`)
      .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(name))))
      .then((data) => new OfflineAudioContext(2, 1, 44100).decodeAudioData(data))
      // The greeting works without sound too.
      .catch(() => null);
    buffers.set(name, loading);
    return loading;
  };
  const open = () => {
    if (context) return context;
    try {
      context = new AudioContext();
    } catch {
      return null;
    }
    const limiter = context.createDynamicsCompressor();
    output = context.createGain();
    output.gain.value = isMuted ? 0 : MASTER;
    output.connect(limiter).connect(context.destination);
    musicOutput = context.createGain();
    musicOutput.connect(output);
    const convolver = context.createConvolver();
    convolver.buffer = valleyEcho(context);
    const highpass = context.createBiquadFilter();
    highpass.type = "highpass";
    highpass.frequency.value = 160;
    echo = context.createGain();
    echo.connect(highpass).connect(convolver).connect(output);
    context.onstatechange = () => {
      if (context?.state !== "running") return;
      const now = performance.now();
      const queue = waiting;
      waiting = [];
      for (const { since, start } of queue) if (now - since < TOO_LATE_MS) start();
      void startMusic();
    };
    return context;
  };

  const startMusic = async () => {
    const wanted = score;
    const buffer = await load("jingle");
    if (!wanted || score !== wanted || !buffer || !context || !musicOutput || context.state !== "running") return;
    const position = wanted.from + (performance.now() - wanted.since) / 1000;
    if (position >= buffer.duration) return;
    if (music) fadeOut(music, context.currentTime, wanted.fade);
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    gain.gain.setValueAtTime(0, context.currentTime);
    gain.gain.linearRampToValueAtTime(MUSIC, context.currentTime + wanted.fade);
    source.connect(gain).connect(musicOutput);
    source.start(0, position);
    music = { source, gain };
  };

  return {
    prepare() {
      for (const { takes } of Object.values(effects)) takes.forEach(load);
      void load("jingle");
    },
    wake() {
      const audio = open();
      if (audio?.state === "suspended") audio.resume().catch(() => {});
    },
    effect(name, volume = 1) {
      const { gain: level, echo: wet, takes, ducks } = effects[name];
      let voice: Voice | null = null;
      let isStopped = false;
      const start = async () => {
        lastTake = (lastTake + 1 + Math.floor(Math.random() * Math.max(takes.length - 1, 1))) % takes.length;
        const buffer = await load(takes[lastTake]);
        if (isStopped || !buffer || !context || !output || !echo || !musicOutput) return;
        const now = context.currentTime;
        const source = context.createBufferSource();
        const gain = context.createGain();
        source.buffer = buffer;
        gain.gain.value = volume * level;
        source.connect(gain).connect(output);
        if (wet) {
          const send = context.createGain();
          send.gain.value = wet;
          gain.connect(send).connect(echo);
        }
        if (ducks) {
          musicOutput.gain.cancelScheduledValues(now);
          musicOutput.gain.setTargetAtTime(ducks, now, 0.02);
          musicOutput.gain.setTargetAtTime(1, now + 0.4, 0.35);
        }
        source.start(now);
        voice = { source, gain };
      };
      if (context?.state === "running") void start();
      else if (context) waiting.push({ since: performance.now(), start: () => void start() });
      return (fadeSeconds = 0.3) => {
        if (isStopped) return;
        isStopped = true;
        if (voice && context) fadeOut(voice, context.currentTime, fadeSeconds);
      };
    },
    playMusic(from, fade) {
      score = { from, since: performance.now(), fade };
      void startMusic();
    },
    stopMusic(fadeSeconds) {
      score = null;
      if (music && context) fadeOut(music, context.currentTime, fadeSeconds);
      music = null;
    },
    mute(next) {
      isMuted = next;
      if (context && output) output.gain.setTargetAtTime(isMuted ? 0 : MASTER, context.currentTime, 0.05);
    },
    sleep(isHidden) {
      if (!context) return;
      (isHidden ? context.suspend() : context.resume()).catch(() => {});
    },
    dispose() {
      score = null;
      waiting = [];
      context?.close().catch(() => {});
      context = null;
    },
  };
}
