import { usePreferences, DEFAULT_PREFS } from "@/hooks/use-preferences";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Gauge, RotateCcw } from "lucide-react";

export function EffectsSettings() {
  const { prefs, update } = usePreferences();
  return <section className="space-y-5 border-y border-border py-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 font-display text-lg font-semibold"><Gauge className="h-5 w-5 text-primary" />Efeitos e desempenho</h2>
      <Button variant="outline" size="sm" onClick={() => update({ glow: 0, spotlight: false, motion: "off", glass: "light", reduceMotion: true })}>Máximo desempenho</Button>
    </div>
    <div className="grid gap-6 md:grid-cols-2">
      <div className="space-y-3"><div className="flex justify-between"><Label htmlFor="glow-intensity">Intensidade do glow</Label><span className="text-xs text-muted-foreground">{Math.round(prefs.glow * 100)}%</span></div>
        <Slider id="glow-intensity" aria-label="Intensidade do glow" value={[prefs.glow * 100]} max={100} step={5} onValueChange={([v]) => update({ glow: (v ?? 0) / 100 })} />
      </div>
      <div className="flex items-center justify-between gap-3"><Label htmlFor="spotlight-switch">Luz seguindo o mouse</Label><Switch id="spotlight-switch" checked={prefs.spotlight} onCheckedChange={(spotlight) => update({ spotlight })} /></div>
      <div className="space-y-2"><Label htmlFor="motion-mode">Animações</Label><select id="motion-mode" className="h-10 w-full px-3" value={prefs.reduceMotion ? "off" : prefs.motion} onChange={(e) => update({ motion: e.target.value === "fluid" ? "fluid" : e.target.value === "quick" ? "quick" : "off", reduceMotion: e.target.value === "off" })}>
        <option value="fluid">Suaves</option><option value="quick">Rápidas</option><option value="off">Sem animações</option>
      </select></div>
      <div className="space-y-2"><Label htmlFor="glass-mode">Transparência do vidro</Label><select id="glass-mode" className="h-10 w-full px-3" value={prefs.glass} onChange={(e) => update({ glass: e.target.value === "full" ? "full" : "light" })}><option value="light">Leve · menor processamento</option><option value="full">Vidro com desfoque</option></select></div>
    </div>
    <Button variant="ghost" size="sm" onClick={() => update({ glow: DEFAULT_PREFS.glow, spotlight: DEFAULT_PREFS.spotlight, motion: DEFAULT_PREFS.motion, glass: DEFAULT_PREFS.glass, reduceMotion: false })}><RotateCcw className="h-3.5 w-3.5" />Restaurar efeitos</Button>
  </section>;
}