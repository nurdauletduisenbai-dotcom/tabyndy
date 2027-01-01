export interface ClickSound {
  mute: (muted: boolean) => void;
  play: (pitch?: number, volume?: number) => void;
  close: () => void;
}

/** Frequency, sharpness and loudness of the three ringing parts of a click. */
const RINGS = [
  [3400, 3, 1],
  [1500, 5, 0.9],
  [6200, 2, 0.35],
] as const;

/** A short burst of noise through three filters over a falling tone: a plastic spring snapping. */
export function createClickSound(): ClickSound {
  let context: AudioContext | null = null;
  let noise: AudioBuffer | null = null;
  let isMuted = false;

  const burst = (audio: AudioContext) => {
    const buffer = audio.createBuffer(1, 0.05 * audio.sampleRate, audio.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      samples[i] = (2 * Math.random() - 1) * Math.exp(-i / (0.0035 * audio.sampleRate));
    }
    return buffer;
  };

  return {
    mute: (muted) => {
      isMuted = muted;
    },
    play: (pitch = 1, volume = 1) => {
      if (isMuted) return;
      try {
        context ??= new AudioContext();
        if (context.state === "suspended") void context.resume();
        noise ??= burst(context);
        const start = context.currentTime + 0.002;
        const output = context.createGain();
        output.gain.value = 0.5 * volume;
        output.connect(context.destination);

        for (const [frequency, sharpness, loudness] of RINGS) {
          const source = context.createBufferSource();
          const filter = context.createBiquadFilter();
          const gain = context.createGain();
          source.buffer = noise;
          filter.type = "bandpass";
          filter.frequency.value = frequency * pitch;
          filter.Q.value = sharpness;
          gain.gain.value = loudness;
          source.connect(filter).connect(gain).connect(output);
          source.start(start);
        }

        const tone = context.createOscillator();
        const toneGain = context.createGain();
        tone.frequency.setValueAtTime(240 * pitch, start);
        tone.frequency.exponentialRampToValueAtTime(110 * pitch, start + 0.03);
        toneGain.gain.setValueAtTime(0.28, start);
        toneGain.gain.exponentialRampToValueAtTime(0.001, start + 0.045);
        tone.connect(toneGain).connect(output);
        tone.start(start);
        tone.stop(start + 0.05);
      } catch {
        // No sound on this device: the model still moves.
      }
    },
    close: () => {
      context?.close().catch(() => {});
    },
  };
}
