import { useEffect, useId, useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AdjustableSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const contentId = useId();
  useEffect(() => { setCollapsed(localStorage.getItem(`af-section-${id}`) === "collapsed"); }, [id]);
  return <section className="mt-3 min-w-0">
    <Button size="sm" variant="ghost" className="mb-2 text-muted-foreground" aria-expanded={!collapsed} aria-controls={contentId} onClick={() => {
      const next = !collapsed;
      setCollapsed(next);
      localStorage.setItem(`af-section-${id}`, next ? "collapsed" : "expanded");
    }}>
      {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      {title}
    </Button>
    <div id={contentId} hidden={collapsed}>{!collapsed && children}</div>
  </section>;
}