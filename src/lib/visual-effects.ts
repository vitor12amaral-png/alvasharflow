export type EffectsInput = {
  glow: number;
  spotlight: boolean;
  motion: "fluid" | "quick" | "off";
  glass: "full" | "light";
  reduceMotion: boolean;
};
export function resolveEffects(p: EffectsInput) {
  const glow = Number.isFinite(p.glow) ? Math.max(0, Math.min(1, p.glow)) : 0.45;
  return { glow, reduceMotion: p.reduceMotion || p.motion === "off", quick: p.motion === "quick", lightGlass: p.glass === "light", noSpotlight: !p.spotlight || glow === 0, noGlow: glow === 0 };
}