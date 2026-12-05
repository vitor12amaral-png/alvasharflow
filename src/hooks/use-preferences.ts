import { resolveEffects } from "@/lib/visual-effects";
import { useCallback, useEffect, useState } from "react";
import { setSfxEnabled, setSfxVolume } from "@/lib/sfx";
import { applyTemplate, resolveTemplate, type TemplateId } from "@/lib/themes";

const KEY = "alvashar-prefs";

export type Preferences = {
  /** Sons de interface ligados. */
  sound: boolean;
  voiceProvider: "device" | "openai";
  openaiVoice: string;
  glow: number;
  spotlight: boolean;
  motion: "fluid" | "quick" | "off";
  glass: "full" | "light";
  /** 0 a 1 */
  volume: number;
  /** Reduz/remove animações e transições. */
  reduceMotion: boolean;
  /** Densidade da interface. */
  density: "confortavel" | "compacto";
  /** Aumenta o contraste das bordas e textos secundários. */
  highContrast: boolean;
  /** Modelo visual do app inteiro. */
  template: TemplateId;
  /** Cor do modelo Personalizado (hex). */
  customColor: string;
  /** Fundo do modelo Personalizado. */
  customMode: "dark" | "light";
};

export const DEFAULT_PREFS: Preferences = {
  sound: true,
  voiceProvider: "device",
  openaiVoice: "nova",
  glow: 0.45,
  spotlight: true,
  motion: "quick",
  glass: "light",
  volume: 0.5,
  reduceMotion: false,
  density: "confortavel",
  highContrast: false,
  template: "marca",
  customColor: "#7c5cff",
  customMode: "dark",
};

export function readPrefs(): Preferences {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<Preferences>) };
  } catch {
    return DEFAULT_PREFS;
  }
}

function persist(p: Preferences) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(p));
  window.dispatchEvent(new CustomEvent("alvashar-prefs", { detail: p }));
}

/** Aplica as preferências no <html> (classes usadas pelo CSS global). */
export function applyPrefs(p: Preferences) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const effects = resolveEffects(p);
  root.classList.toggle("reduce-motion", effects.reduceMotion);
  root.classList.toggle("quick-motion", effects.quick);
  root.classList.toggle("light-glass", effects.lightGlass);
  root.classList.toggle("no-spotlight", effects.noSpotlight);
  root.classList.toggle("no-glow", effects.noGlow);
  root.style.setProperty("--glow-strength", String(effects.glow));
  root.classList.toggle("compact-ui", p.density === "compacto");
  root.classList.toggle("high-contrast", p.highContrast);
  setSfxEnabled(p.sound, { silent: true });
  setSfxVolume(p.volume);
  const themeKey = `${p.template}:${p.customColor}:${p.customMode}`;
  if (root.dataset["preferenceTheme"] !== themeKey) {
    applyTemplate(resolveTemplate(p.template, p.customColor, p.customMode));
    root.dataset["preferenceTheme"] = themeKey;
  }
}

/** Hook reativo — todas as telas ficam em sincronia. */
export function usePreferences() {
  const [prefs, setPrefs] = useState<Preferences>(DEFAULT_PREFS);

  useEffect(() => {
    const initial = readPrefs();
    setPrefs(initial);
    applyPrefs(initial);
    const onChange = (e: Event) => setPrefs((e as CustomEvent<Preferences>).detail);
    window.addEventListener("alvashar-prefs", onChange);
    return () => window.removeEventListener("alvashar-prefs", onChange);
  }, []);

  const update = useCallback((patch: Partial<Preferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      persist(next);
      applyPrefs(next);
      return next;
    });
  }, []);

  return { prefs, update };
}
