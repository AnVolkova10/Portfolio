/** How long a purr lasts, in seconds: a breath in and a breath out. */
export const PURR_SECONDS = 1.9;

/** How loud she is heard, out of 1. What reads her purr gets it whole. */
const PURR_VOLUME = 0.2;

let context: AudioContext | null = null;
let rumble: AudioBuffer | null = null;
// What listens to her purr without changing it: the looks that draw it.
let ear: AnalyserNode | null = null;

/** Two seconds of low noise: what a purr is made of before it is shaped. */
const rumbleOf = (audio: BaseAudioContext): AudioBuffer => {
  const buffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
  const samples = buffer.getChannelData(0);
  let last = 0;

  for (let index = 0; index < samples.length; index += 1) {
    // Each sample stays near the one before: the hiss goes, the rumble stays.
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    // Kept low: a purr is heard from close, not across the room.
    samples[index] = last * 1.2;
  }

  return buffer;
};

/**
 * Builds a purr in an audio context, to start at `at`: a low rumble cut
 * into some twenty-five beats a second, a little faster and brighter while
 * she breathes in than while she breathes out. What is given as `heard`
 * gets the same sound, to read it: it changes nothing of what plays.
 */
export const shapePurr = (
  audio: BaseAudioContext,
  noise: AudioBuffer,
  at: number,
  heard?: AudioNode,
): void => {
  const source = audio.createBufferSource();
  const body = audio.createBiquadFilter();
  const beat = audio.createGain();
  const pulse = audio.createOscillator();
  const depth = audio.createGain();
  const breath = audio.createGain();
  const volume = audio.createGain();
  const half = PURR_SECONDS / 2;

  source.buffer = noise;
  source.loop = true;
  body.type = 'lowpass';
  body.Q.value = 1.2;
  // In: quicker and brighter. Out: slower and deeper.
  body.frequency.setValueAtTime(520, at);
  body.frequency.linearRampToValueAtTime(340, at + half + 0.15);
  pulse.type = 'sawtooth';
  pulse.frequency.setValueAtTime(27, at);
  pulse.frequency.setValueAtTime(27, at + half - 0.1);
  pulse.frequency.linearRampToValueAtTime(23, at + half + 0.15);
  // The beat opens and shuts the rumble: that is the "rrr".
  beat.gain.value = 0.5;
  depth.gain.value = 0.5;
  breath.gain.setValueAtTime(0, at);
  breath.gain.linearRampToValueAtTime(1.15, at + 0.16);
  breath.gain.linearRampToValueAtTime(1, at + half - 0.12);
  // The turn of the breath: she almost stops.
  breath.gain.linearRampToValueAtTime(0.3, at + half);
  breath.gain.linearRampToValueAtTime(1.3, at + half + 0.16);
  breath.gain.linearRampToValueAtTime(0, at + PURR_SECONDS);

  volume.gain.value = PURR_VOLUME;

  pulse.connect(depth).connect(beat.gain);
  source.connect(body).connect(beat).connect(breath);
  breath.connect(volume).connect(audio.destination);

  if (heard) {
    breath.connect(heard);
  }

  source.start(at);
  pulse.start(at);
  source.stop(at + PURR_SECONDS + 0.05);
  pulse.stop(at + PURR_SECONDS + 0.05);
};

/**
 * Ravenna purrs: a sound made here, with no file to fetch. It is asked for
 * by a click, so the browser lets it play; where there is no sound to make
 * it with, nothing happens.
 */
export const playPurr = (): void => {
  const Audio = window.AudioContext;

  if (!Audio) {
    return;
  }

  context ??= new Audio();
  rumble ??= rumbleOf(context);

  if (!ear) {
    ear = context.createAnalyser();
    // Long enough to hold a few beats of the purr.
    ear.fftSize = 4096;
  }

  void context.resume();
  shapePurr(context, rumble, context.currentTime + 0.02, ear);
};

/**
 * Reads the sound of her purr as it is right now into `wave`, a number for
 * each instant from -1 to 1. False where there is no sound to read: she
 * never purred yet, or this browser has no audio.
 */
export const readPurr = (wave: Float32Array<ArrayBuffer>): boolean => {
  if (!ear || context?.state !== 'running') {
    return false;
  }

  ear.getFloatTimeDomainData(wave);

  return true;
};
