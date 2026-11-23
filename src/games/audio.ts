type SoundName = "click" | "flip" | "heartbeat" | "shot" | "win" | "lose" | "step";

let sharedContext: AudioContext | undefined;

export function playSound(name: SoundName): void {
  if (typeof window === "undefined" || !("AudioContext" in window)) return;
  sharedContext ??= new window.AudioContext();
  const context = sharedContext;
  if (context.state === "suspended") void context.resume();

  const now = context.currentTime;
  const notes: Record<SoundName, { frequency: number; duration: number; type: OscillatorType; gain: number }> = {
    click: { frequency: 440, duration: 0.07, type: "square", gain: 0.035 },
    flip: { frequency: 320, duration: 0.12, type: "triangle", gain: 0.045 },
    heartbeat: { frequency: 72, duration: 0.17, type: "sine", gain: 0.12 },
    shot: { frequency: 92, duration: 0.3, type: "sawtooth", gain: 0.16 },
    win: { frequency: 660, duration: 0.48, type: "triangle", gain: 0.08 },
    lose: { frequency: 120, duration: 0.36, type: "sawtooth", gain: 0.08 },
    step: { frequency: 180, duration: 0.045, type: "square", gain: 0.025 },
  };
  const note = notes[name];
  const oscillator = context.createOscillator();
  const volume = context.createGain();
  oscillator.type = note.type;
  oscillator.frequency.setValueAtTime(note.frequency, now);
  if (name === "shot") oscillator.frequency.exponentialRampToValueAtTime(36, now + note.duration);
  volume.gain.setValueAtTime(note.gain, now);
  volume.gain.exponentialRampToValueAtTime(0.001, now + note.duration);
  oscillator.connect(volume);
  volume.connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + note.duration);

  if (name === "heartbeat") {
    const second = context.createOscillator();
    const secondGain = context.createGain();
    second.type = "sine";
    second.frequency.setValueAtTime(58, now + 0.2);
    secondGain.gain.setValueAtTime(0.1, now + 0.2);
    secondGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    second.connect(secondGain);
    secondGain.connect(context.destination);
    second.start(now + 0.2);
    second.stop(now + 0.36);
  }
}