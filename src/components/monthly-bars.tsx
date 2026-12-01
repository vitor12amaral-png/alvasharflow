import { useState } from "react";
import { cn } from "@/lib/utils";
import { formatBRL } from "@/lib/format";
import type { MonthPoint } from "@/lib/monthly-series";

const FULL: Record<string, string> = { jan: "Janeiro", fev: "Fevereiro", mar: "Março", abr: "Abril", mai: "Maio", jun: "Junho", jul: "Julho", ago: "Agosto", set: "Setembro", out: "Outubro", nov: "Novembro", dez: "Dezembro" };

/** Frase simples comparando com o mês anterior, sem porcentagens soltas. */
export function compareText(cur: number, prev: number | undefined, prevLabel: string | undefined, money = false) {
  if (prev === undefined || !prevLabel) return "Primeiro mês com dados";
  const diff = cur - prev;
  const fmt = (n: number) => (money ? formatBRL(Math.abs(n)) : String(Math.abs(n)));
  if (diff === 0) return `Igual a ${prevLabel}`;
  return diff > 0 ? `${fmt(diff)} a mais que ${prevLabel}` : `${fmt(diff)} a menos que ${prevLabel}`;
}

/** Barras mensais estilo Nubank: cada barra é um mês, com o número em cima; passe o mouse para ver detalhes. */
export function MonthlyBars({ points, title = "Entregas por mês", metric = "done", className }: {
  points: MonthPoint[]; title?: string; metric?: "done" | "revenue"; className?: string;
}) {
  const [active, setActive] = useState<number>(points.length - 1);
  const val = (p: MonthPoint) => (metric === "revenue" ? p.revenue : p.done);
  const max = Math.max(1, ...points.map((p) => Math.max(val(p), metric === "done" ? p.total : 0)));
  const p = points[active] ?? points[points.length - 1];
  if (!p) return null;
  const prev = points[active - 1];
  const money = metric === "revenue";

  return (
    <div className={cn("rounded-2xl border border-border/60 bg-landing-panel/70 p-4 backdrop-blur-xl", className)} onPointerLeave={() => setActive(points.length - 1)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] text-muted-foreground">{title} · <span className="font-medium text-foreground">{FULL[p.label]}</span></p>
          <p className="mt-1 font-display text-2xl font-semibold tabular-nums tracking-tight">
            {money ? formatBRL(p.revenue) : <>{p.done} <span className="text-sm font-normal text-muted-foreground">de {p.total} vídeos entregues</span></>}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {compareText(val(p), prev ? val(prev) : undefined, prev ? FULL[prev.label] : undefined, money)}
          </p>
        </div>
        {!money && p.total > 0 && (
          <div className="min-w-[120px] text-right">
            <p className="text-[11px] text-muted-foreground">{p.pct}% concluído</p>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-foreground/[0.08]">
              <div className="h-full rounded-full bg-[image:var(--gradient-cta)] transition-all duration-500" style={{ width: `${p.pct}%` }} />
            </div>
          </div>
        )}
      </div>
      <div className="mt-5 flex h-36 items-end gap-2 sm:gap-3">
        {points.map((pt, i) => {
          const h = (val(pt) / max) * 100;
          const ghost = metric === "done" ? (pt.total / max) * 100 : 0;
          const on = i === active;
          return (
            <button key={pt.ym} type="button" onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)}
              aria-label={`${FULL[pt.label]}: ${pt.done} de ${pt.total} entregues`}
              className="group relative flex h-full flex-1 flex-col items-center justify-end gap-1.5 outline-none">
              <span className={cn("text-[10px] tabular-nums transition", on ? "font-semibold text-foreground" : "text-muted-foreground")}>
                {money ? (pt.revenue ? `${Math.round(pt.revenue / 100) / 10}k` : "–") : pt.done}
              </span>
              <div className="relative flex w-full max-w-[44px] flex-1 items-end">
                {ghost > 0 && <div className="absolute bottom-0 w-full rounded-lg bg-foreground/[0.07]" style={{ height: `${ghost}%` }} />}
                <div className={cn("relative w-full rounded-lg transition-all duration-300",
                  on ? "bg-[image:var(--gradient-cta)] shadow-[0_0_18px_-4px_var(--primary)]" : "bg-primary/35 group-hover:bg-primary/60")}
                  style={{ height: `${Math.max(val(pt) ? 6 : 2, h)}%` }} />
              </div>
              <span className={cn("text-[10px] capitalize", on ? "font-semibold text-foreground" : "text-muted-foreground")}>{pt.label}</span>
            </button>
          );
        })}
      </div>
      {!money && (
        <div className="mt-3 flex items-center gap-4 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-primary" /> Entregues</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-foreground/15" /> Total do mês</span>
        </div>
      )}
    </div>
  );
}
