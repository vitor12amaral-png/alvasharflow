import { useCallback, useEffect, useRef, useState } from "react";

type Rect = { x: number; y: number; w: number; h: number };

/**
 * Seleção por arrasto estilo Windows: clique no fundo e arraste. Os cartões
 * (`data-vid`) tocados acendem em tempo real e um contador acompanha o cursor.
 */
export function useMarquee(onSelect: (ids: string[], additive: boolean) => void) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const start = useRef<{ x: number; y: number; additive: boolean } | null>(null);
  const hits = useRef<Set<string>>(new Set());
  const [rect, setRect] = useState<Rect | null>(null);
  const [count, setCount] = useState(0);

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest("[data-vid]") || target.closest("button") || target.closest("input") || target.closest("a") || target.closest("[role=combobox]")) return;
    const box = containerRef.current?.getBoundingClientRect();
    if (!box) return;
    start.current = { x: e.clientX - box.left + (containerRef.current?.scrollLeft ?? 0), y: e.clientY - box.top, additive: e.shiftKey || e.metaKey || e.ctrlKey };
    hits.current = new Set();
    setCount(0);
    setRect({ x: start.current.x, y: start.current.y, w: 0, h: 0 });
  }, []);

  const active = !!rect;
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    function paint(clientX: number, clientY: number) {
      const container = containerRef.current;
      const s = start.current;
      if (!container || !s) return;
      const box = container.getBoundingClientRect();
      const cx = clientX - box.left + container.scrollLeft;
      const cy = clientY - box.top;
      const r = { x: Math.min(s.x, cx), y: Math.min(s.y, cy), w: Math.abs(cx - s.x), h: Math.abs(cy - s.y) };
      setRect(r);
      // retângulo em coordenadas de tela
      const L = box.left + r.x - container.scrollLeft, T = box.top + r.y, R = L + r.w, B = T + r.h;
      const next = new Set<string>();
      if (r.w > 4 || r.h > 4) {
        container.querySelectorAll<HTMLElement>("[data-vid]").forEach((el) => {
          const b = el.getBoundingClientRect();
          const hit = b.left < R && b.right > L && b.top < B && b.bottom > T;
          if (hit) { next.add(el.dataset.vid!); el.setAttribute("data-marquee-hit", ""); }
          else el.removeAttribute("data-marquee-hit");
        });
      }
      hits.current = next;
      setCount(next.size);
    }
    function move(e: PointerEvent) {
      cancelAnimationFrame(raf);
      const { clientX, clientY } = e;
      raf = requestAnimationFrame(() => paint(clientX, clientY));
    }
    function up() {
      cancelAnimationFrame(raf);
      const s = start.current;
      start.current = null;
      containerRef.current?.querySelectorAll("[data-marquee-hit]").forEach((el) => el.removeAttribute("data-marquee-hit"));
      const ids = Array.from(hits.current);
      if (s && ids.length) onSelect(ids, s.additive);
      setRect(null);
      setCount(0);
    }
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [active, onSelect]);

  const overlay = rect ? (
    <div
      data-marquee-rect
      className="marquee-rect pointer-events-none absolute z-30 rounded-md"
      style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
    >
      {count > 0 && (
        <span className="absolute bottom-1.5 right-1.5 whitespace-nowrap rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-semibold text-primary-foreground shadow-lg">
          {count} {count === 1 ? "vídeo" : "vídeos"}
        </span>
      )}
    </div>
  ) : null;

  return { containerRef, onPointerDown, overlay, active, count };
}
