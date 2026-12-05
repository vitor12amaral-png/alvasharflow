import { test } from "node:test";
import { strict as assert } from "node:assert";
import { resolveEffects, type EffectsInput } from "./visual-effects";
const base: EffectsInput = { glow: .45, spotlight: true, motion: "quick", glass: "light", reduceMotion: false };
test("zero glow disables lighting and cursor spotlight", () => {
  const effects = resolveEffects({ ...base, glow: 0 });
  assert.equal(effects.glow, 0);
  assert.equal(effects.noGlow, true);
  assert.equal(effects.noSpotlight, true);
});
test("cursor spotlight can be disabled without losing ambient light", () => {
  const effects = resolveEffects({ ...base, spotlight: false });
  assert.equal(effects.noSpotlight, true);
  assert.equal(effects.noGlow, false);
});
test("animation off enables reduced motion", () => {
  assert.equal(resolveEffects({ ...base, motion: "off" }).reduceMotion, true);
  assert.equal(resolveEffects({ ...base, motion: "fluid" }).reduceMotion, false);
});
test("light glass mode removes blur but full glass keeps it", () => {
  assert.equal(resolveEffects(base).lightGlass, true);
  assert.equal(resolveEffects({ ...base, glass: "full" }).lightGlass, false);
});