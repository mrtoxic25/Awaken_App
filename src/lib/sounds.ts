import { Howl } from "howler";

let soundEnabled = true;

export const setSoundEnabled = (enabled: boolean) => {
  soundEnabled = enabled;
  try {
    localStorage.setItem("awaken-sound", enabled ? "1" : "0");
  } catch {
    /* ignore */
  }
};

export const isSoundEnabled = () => soundEnabled;

try {
  soundEnabled = localStorage.getItem("awaken-sound") !== "0";
} catch {
  /* ignore */
}

/** Generate a short WAV tone as a data URL for Howler */
const toneDataUrl = (freq: number, durationMs: number, volume = 0.25): string => {
  const sampleRate = 22050;
  const numSamples = Math.floor((sampleRate * durationMs) / 1000);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, numSamples * 2, true);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const envelope = Math.min(1, (numSamples - i) / (sampleRate * 0.15));
    const sample = Math.sin(2 * Math.PI * freq * t) * volume * envelope;
    view.setInt16(44 + i * 2, sample * 32767, true);
  }

  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return `data:audio/wav;base64,${btoa(binary)}`;
};

const sounds: Record<string, Howl> = {};

const getSound = (key: string, freq: number, duration: number, volume?: number) => {
  if (!sounds[key]) {
    sounds[key] = new Howl({
      src: [toneDataUrl(freq, duration, volume)],
      volume: 0.6,
    });
  }
  return sounds[key];
};

export type SoundKey = "questComplete" | "levelUp" | "attack" | "habitComplete" | "success";

const SOUND_CONFIG: Record<SoundKey, { freq: number; duration: number; volume?: number }> = {
  questComplete: { freq: 880, duration: 120, volume: 0.2 },
  habitComplete: { freq: 660, duration: 100, volume: 0.18 },
  levelUp: { freq: 523, duration: 400, volume: 0.22 },
  attack: { freq: 110, duration: 80, volume: 0.35 },
  success: { freq: 740, duration: 90, volume: 0.15 },
};

export const playSound = (key: SoundKey) => {
  if (!soundEnabled) return;
  try {
    const cfg = SOUND_CONFIG[key];
    getSound(key, cfg.freq, cfg.duration, cfg.volume).play();
  } catch (error) {
    console.error("Sound play error:", error);
  }
};

export const playLevelUpSound = () => {
  if (!soundEnabled) return;
  try {
    playSound("levelUp");
    setTimeout(() => playSound("success"), 200);
    setTimeout(() => getSound("levelUpHigh", 1047, 300, 0.2).play(), 350);
  } catch (error) {
    console.error("Level up sound error:", error);
  }
};
