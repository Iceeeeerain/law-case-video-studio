import { staticFile } from "remotion";

/** 音频资产注册表（public/audio/ 下，scripts/gen-audio.mjs 生成） */
export const SFX = {
  whoosh: staticFile("audio/whoosh.wav"),
  slash: staticFile("audio/slash.wav"),
  thud: staticFile("audio/thud.wav"),
  stamp: staticFile("audio/stamp.wav"),
  tick: staticFile("audio/tick.wav"),
  ding: staticFile("audio/ding.wav"),
  buzzer: staticFile("audio/buzzer.wav"),
  riser: staticFile("audio/riser.wav"),
  pop: staticFile("audio/pop.wav"),
} as const;

export const BGM = staticFile("bgm/clair_de_lune.mp3");
