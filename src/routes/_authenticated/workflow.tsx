import { AdjustableSection } from "@/components/adjustable-section";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DeleteAction } from "@/components/delete-action";
import { useMarquee } from "@/components/marquee-select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Plus, Loader2, Layers3, Rows3, LayoutGrid, SplitSquareVertical, Link2, Trash2, ExternalLink, ArrowLeft, Folder, X, Users, ChevronDown, ChevronRight, Layers, GripVertical, CalendarClock, ListChecks, Sun, AlarmClock, Inbox, CheckCircle2, EyeOff, Eye, ArrowUp, ArrowDown, ArrowRight, Clock } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { DndContext, PointerSensor, useSensor, useSensors, useDroppable, useDraggable, DragOverlay, type DragEndEvent, type DragStartEvent } from "@dnd-kit/core";
import { VIDEO_STAGES, STAGE_LABEL, STAGE_ACCENT, PRIORITY_LABEL, PRIORITY_COLOR } from "@/lib/video-workflow";
import type { VideoStatus, VideoPriority } from "@/lib/video-workflow";
import { formatBRL, formatDate, naturalCompare } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useCurrentUser } from "@/hooks/use-current-user";
import { MonthPicker, useMonthFromSearch } from "@/components/month-picker";
import { StopwatchConsole, type TimerBatch } from "@/components/stopwatch-console";
import { Segmented } from "@/components/segmented";
import { BatchVideosDialog } from "@/components/batch-videos-dialog";
import { WorkflowBatches } from "@/components/workflow-batches";

import { NEXT_ACTION, useWorkflowTeam, VideoHistory } from "@/components/workflow-operations";
import { sfx } from "@/lib/sfx";
import { ColorPicker, colorValue, TAG_COLORS } from "@/components/color-tag";
import { DueDatePopover, DueBadge } from "@/components/due-date-popover";
import { MonthlyBars } from "@/components/monthly-bars";
import { buildMonthlySeries } from "@/lib/monthly-series";
import { VideoChecklist, parseChecklist } from "@/components/video-checklist";
import { WeekBoard } from "@/components/week-board";
import { suggestPerVideo } from "@/lib/pricing";
import { ShortcutsHint } from "@/components/shortcuts-hint";
import { SubclientPicker } from "@/components/subclient-picker";
import { BLOCK_REASONS, blockLabel, editorLoad, overloadedDays } from "@/lib/editor-load";

export const Route = createFileRoute("/_authenticated/workflow")({
  component: WorkflowPage,
  validateSearch: (search: Record<string, unknown>): {
    month?: string; view?: "kanban" | "fila" | "semana"; client?: string; video?: string; new?: "video";
  } => ({
    month: typeof search.month === "string" ? search.month : undefined,
    view: search.view === "fila" || search.view === "semana" || search.view === "kanban" ? search.view : undefined,
    client: typeof search.client === "string" ? search.client : undefined,
    video: typeof search.video === "string" ? search.video : undefined,
    new: search.new === "video" ? "video" : undefined,
  }),
  head: () => ({ meta: [
    { title: "Workflow de produção — AlvasharFlow" },
    { name: "description", content: "Kanban, fila diária e planejamento semanal de demandas de vídeo." },
    { property: "og:title", content: "Workflow de produção — AlvasharFlow" },
    { property: "og:description", content: "Gerencie demandas no Kanban, na fila diária e na semana." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});

type GroupId = "sem_material" | "na_fila" | "em_producao" | "enviado" | "em_revisao" | "aprovado";

const GROUPS: { id: GroupId; label: string; statuses: VideoStatus[]; dot: string }[] = [
  { id: "sem_material", label: "Sem material", statuses: ["recebido", "briefing"], dot: "bg-[oklch(0.72_0.16_30)]" },
  { id: "na_fila", label: "Na fila para edição", statuses: ["fila"], dot: "bg-[oklch(0.72_0.16_200)]" },
  { id: "em_producao", label: "Em produção", statuses: ["organizacao", "editando"], dot: "bg-[oklch(0.78_0.16_75)]" },
  { id: "enviado", label: "Enviado", statuses: ["aguardando_cliente"], dot: "bg-[oklch(0.72_0.19_235)]" },
  { id: "em_revisao", label: "Em revisão", statuses: ["revisao", "alteracoes"], dot: "bg-[oklch(0.72_0.15_300)]" },
  { id: "aprovado", label: "Aprovado", statuses: ["aprovado", "entregue"], dot: "bg-[oklch(0.68_0.17_155)]" },
];

const STATUS_TO_GROUP: Record<VideoStatus, GroupId> = GROUPS.reduce((acc, g) => {
  g.statuses.forEach((s) => (acc[s] = g.id));
  return acc;
}, {} as Record<VideoStatus, GroupId>);

const ALL_STATUSES: VideoStatus[] = Object.keys(STAGE_LABEL) as VideoStatus[];

type VideoRow = {
  id: string;
  title: string;
  status: VideoStatus;
  priority: VideoPriority;
  due_date: string | null;
  due_time: string | null;
  created_at: string;
  competence_month: string;
  batch_id: string | null;
  batch_label: string | null;
  client_id: string;
  color: string | null;
  position: number;
  editor_id: string | null;
  estimated_hours: number | null;
  checklist: unknown;
  group_name: string | null;
  group_color: string | null;
  block_reason?: string | null;
  block_note?: string | null;
  revision_count?: number;
  clients: { name: string } | null;
};

type QuickFilter = "atrasados" | "hoje" | "sem_prazo" | "sem_resp" | "revisao" | "parados";
const QUICK_FILTERS: { id: QuickFilter; label: string }[] = [
  { id: "atrasados", label: "Atrasados" },
  { id: "hoje", label: "Para hoje" },
  { id: "sem_prazo", label: "Sem prazo" },
  { id: "sem_resp", label: "Sem responsável" },
  { id: "revisao", label: "Em revisão" },
  { id: "parados", label: "Parados" },
];
function matchQuick(f: QuickFilter, v: VideoRow): boolean {
  const open = v.status !== "aprovado" && v.status !== "entregue";
  const today = new Date().toISOString().slice(0, 10);
  if (f === "atrasados") return open && !!v.due_date && v.due_date < today;
  if (f === "hoje") return open && v.due_date === today;
  if (f === "sem_prazo") return open && !v.due_date;
  if (f === "sem_resp") return open && !v.editor_id;
  if (f === "parados") return open && !!v.block_reason;
  return v.status === "revisao" || v.status === "alteracoes" || v.status === "aguardando_cliente";
}

function groupByName(rows: VideoRow[]): [string, VideoRow[]][] {
  const map = new Map<string, VideoRow[]>();
  for (const v of rows) { const k = v.group_name ?? ""; const group = map.get(k); if (group) group.push(v); else map.set(k, [v]); }
  return Array.from(map.entries()).sort(([a], [b]) => (a ? 0 : 1) - (b ? 0 : 1) || a.localeCompare(b));
}

type ClientMin = { id: string; name: string; parent_client_id: string | null };

function WorkflowPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const selectedClient = search.client ?? null;

  const { data: clients } = useQuery({
    queryKey: ["clients-min"],
    queryFn: async () =>
      ((await supabase.from("clients").select("id, name, parent_client_id").order("name")).data ?? []) as ClientMin[],
  });

  if (!selectedClient) {
    return <ClientPicker clients={clients ?? []} onPick={(client) => navigate({ search: (prev) => ({ ...prev, client }) })} />;
  }
  return (
    <WorkflowBoard
      clientId={selectedClient}
      clients={clients ?? []}
      primaryView={search.view ?? "kanban"}
      initialVideoId={search.video}
      openNew={search.new === "video"}
      onViewChange={(view) => navigate({ search: (prev) => ({ ...prev, view }) })}
      onBack={() => navigate({ search: (prev) => ({ ...prev, client: undefined, video: undefined }) })}
    />
  );
}

function ClientPicker({ clients, onPick }: { clients: ClientMin[]; onPick: (id: string) => void }) {
  const [q, setQ] = useState("");
  const { ym } = useMonthFromSearch();
  const { data: counts } = useQuery({
    queryKey: ["clients-video-counts", ym],
    queryFn: async () => {
      const today = new Date().toISOString().slice(0, 10);
      const { data } = await supabase.from("videos").select("client_id, status, competence_month, due_date");
      const map = new Map<string, { total: number; pendentes: number; concluidos: number; anteriores: number; atrasados: number }>();
      (data ?? []).forEach((v) => {
        if (v.competence_month.slice(0, 7) !== ym) return;
        const c = map.get(v.client_id) ?? { total: 0, pendentes: 0, concluidos: 0, anteriores: 0, atrasados: 0 };
        c.total++;
        if (v.status === "entregue" || v.status === "aprovado") c.concluidos++;
        else {
          c.pendentes++;
          if (v.due_date && v.due_date < today) c.atrasados++;
        }
        map.set(v.client_id, c);
      });
      return map;
    },
  });

  const term = q.toLowerCase();
  const parents = clients.filter((c) => !c.parent_client_id);
  const childrenOf = (id: string) => clients.filter((c) => c.parent_client_id === id);

  const visible = parents
    .map((p) => {
      const kids = childrenOf(p.id);
      const matches = p.name.toLowerCase().includes(term);
      const matchedKids = kids.filter((k) => k.name.toLowerCase().includes(term));
      if (!term || matches) return { parent: p, kids };
      if (matchedKids.length) return { parent: p, kids: matchedKids };
      return null;
    })
    .filter(Boolean) as { parent: ClientMin; kids: ClientMin[] }[];

  const sum = (ids: string[]) =>
    ids.reduce(
      (acc, id) => {
        const i = counts?.get(id);
        return { total: acc.total + (i?.total ?? 0), pendentes: acc.pendentes + (i?.pendentes ?? 0), concluidos: acc.concluidos + (i?.concluidos ?? 0), anteriores: 0, atrasados: acc.atrasados + (i?.atrasados ?? 0) };
      },
      { total: 0, pendentes: 0, concluidos: 0, anteriores: 0, atrasados: 0 },
    );

  return (
    <div className="px-6 pt-6 md:px-8 md:pt-8">
      <PageHeader title="Workflow" subtitle="Escolha o cliente para abrir o quadro de demandas" />
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <Input className="max-w-md" placeholder="Buscar cliente ou marca…" value={q} onChange={(e) => setQ(e.target.value)} />
        <MonthPicker />
      </div>
      <div className="mt-6 grid grid-cols-1 gap-3 pb-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <button
          onClick={() => onPick("all")}
          className="group flex items-center gap-3 self-start rounded-lg border border-dashed border-border bg-card/30 px-4 py-4 text-left transition hover:border-primary/50 hover:bg-card/60"
        >
          <div className="rounded-md bg-primary/10 p-2 text-primary"><Users className="h-4 w-4" /></div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">Todos os clientes</p>
            <p className="text-xs text-muted-foreground">Visão consolidada</p>
          </div>
        </button>
        {visible.map(({ parent, kids }) => {
          const info = sum([parent.id, ...kids.map((k) => k.id)]);
          return (
            <div key={parent.id} className="self-start rounded-lg border border-border bg-card/40 transition hover:border-primary/40">
              <button
                onClick={() => onPick(parent.id)}
                className="group flex w-full items-center gap-3 px-4 py-4 text-left"
              >
                <div className="rounded-md bg-muted/60 p-2 text-muted-foreground group-hover:text-foreground">
                  {kids.length > 0 ? <Layers className="h-4 w-4" /> : <Folder className="h-4 w-4" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{parent.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {info.total > 0 ? `${info.concluidos}/${info.total} concluídos · ${info.pendentes} em andamento` : "Sem vídeos neste mês"}
                    {kids.length > 0 && ` · ${kids.length} marca${kids.length > 1 ? "s" : ""}`}
                  </p>
                  {info.total > 0 && (
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted/50">
                      <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.round((info.concluidos / info.total) * 100)}%` }} />
                    </div>
                  )}
                  {info.atrasados > 0 && <p className="mt-1 text-[10px] font-medium text-destructive">{info.atrasados} atrasado{info.atrasados > 1 ? "s" : ""}</p>}
                </div>
              </button>
              {kids.length > 0 && (
                <div className="border-t border-border/60 px-2 pb-2 pt-1.5">
                  {kids.map((k) => {
                    const ki = counts?.get(k.id);
                    return (
                      <button
                        key={k.id}
                        onClick={() => onPick(k.id)}
                        className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition hover:bg-muted/50"
                      >
                        <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground/60" />
                        <span className="min-w-0 flex-1 truncate text-xs">{k.name}</span>
                        <span className="text-[10px] text-muted-foreground">{ki?.concluidos ?? 0}/{ki?.total ?? 0}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}


function WorkflowBoard({ clientId, clients, primaryView, initialVideoId, openNew, onViewChange, onBack }: {
  clientId: string;
  clients: ClientMin[];
  primaryView: "kanban" | "fila" | "semana";
  initialVideoId?: string;
  openNew: boolean;
  onViewChange: (view: "kanban" | "fila" | "semana") => void;
  onBack: () => void;
}) {
  const [open, setOpen] = useState(openNew);
  const [batchOpen, setBatchOpen] = useState(false);
  const [boardView, setBoardView] = useState<"split" | "kanban" | "list" | "batches">("kanban");
  const [queueMode, setQueueMode] = useState<"hoje" | "geral">("hoje");
  const [detailId, setDetailId] = useState<string | null>(initialVideoId ?? null);
  const [pendingDueIds, setPendingDueIds] = useState<string[]>([]);
  const [pendingDue, setPendingDue] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [dragId, setDragId] = useState<string | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [q, setQ] = useState("");
  const [showDone, setShowDone] = useState(() => {
    if (typeof window === "undefined") return true;
    return localStorage.getItem("alvashar-hide-completed") !== "true";
  });
  const searchRef = useRef<HTMLInputElement>(null);
  const qc = useQueryClient();
  const { data: me } = useCurrentUser();

  function toggleGroup(key: string) {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  }

  const { data: team = [] } = useWorkflowTeam();

  const clientName = clientId === "all" ? "Todos os clientes" : clients.find((c) => c.id === clientId)?.name ?? "Cliente";
  const scopeIds = useMemo(
    () => (clientId === "all" ? [] : [clientId, ...clients.filter((c) => c.parent_client_id === clientId).map((c) => c.id)]),
    [clientId, clients],
  );

  const { data: allVideos, isLoading } = useQuery({
    queryKey: ["videos-workflow", clientId, scopeIds.join(",")],
    staleTime: 30_000,
    placeholderData: (prev) => prev,
    queryFn: async () => {
      let q = supabase.from("videos").select("id, title, status, priority, due_date, due_time, created_at, competence_month, batch_id, batch_label, client_id, color, checklist, position, editor_id, estimated_hours, group_name, group_color, block_reason, block_note, revision_count, clients(name)").order("position").order("created_at");
      if (clientId !== "all") q = q.in("client_id", scopeIds);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as VideoRow[];
    },
  });

  const { data: priceByClient } = useQuery({
    queryKey: ["workflow-pricing", me?.workspaceId],
    enabled: !!me?.workspaceId,
    queryFn: async () => {
      const [packages, clientRows] = await Promise.all([
        supabase.from("client_packages").select("client_id, price, total_videos, price_per_video").eq("status", "ativo"),
        supabase.from("clients").select("id, parent_client_id, price_per_video"),
      ]);
      if (packages.error) throw packages.error;
      if (clientRows.error) throw clientRows.error;
      const packagePrice = new Map((packages.data ?? []).map((item) => [item.client_id, suggestPerVideo(item.price_per_video, item.price, item.total_videos)]));
      return Object.fromEntries((clientRows.data ?? []).map((client) => [client.id, packagePrice.get(client.id) ?? (client.parent_client_id ? packagePrice.get(client.parent_client_id) : undefined) ?? Number(client.price_per_video ?? 0)]));
    },
  });

  const { ym } = useMonthFromSearch();
  const term = q.trim().toLowerCase();
  const currentMonthVideos = useMemo(() => (allVideos ?? []).filter((v) => v.competence_month.slice(0, 7) === ym), [allVideos, ym]);
  const [quick, setQuick] = useState<QuickFilter | null>(null);
  const videos = useMemo(
    () =>
      currentMonthVideos
        .filter((v) => showDone || (v.status !== "aprovado" && v.status !== "entregue"))
        .filter((v) => !quick || matchQuick(quick, v))
        .filter((v) => !term || v.title.toLowerCase().includes(term) || (v.clients?.name ?? "").toLowerCase().includes(term))
        .sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at) || naturalCompare(a.title, b.title)),
    [currentMonthVideos, showDone, term, quick],
  );

  const completedCount = useMemo(
    () => currentMonthVideos.filter((v) => v.status === "aprovado" || v.status === "entregue").length,
    [currentMonthVideos],
  );

  function toggleDone() {
    setShowDone((current) => {
      const next = !current;
      localStorage.setItem("alvashar-hide-completed", next ? "false" : "true");
      return next;
    });
  }

  const completedHiddenCount = showDone ? 0 : completedCount;
  const searchHiddenCount = currentMonthVideos.length - videos.length - completedHiddenCount;
  const weekRevenue = useMemo(() => {
    const now = new Date();
    const day = (now.getDay() + 6) % 7;
    const start = new Date(now); start.setDate(now.getDate() - day); start.setHours(0, 0, 0, 0);
    const end = new Date(start); end.setDate(start.getDate() + 7);
    const created = (allVideos ?? []).filter((video) => { const date = new Date(video.created_at); return date >= start && date < end; });
    return { count: created.length, total: created.reduce((sum, video) => sum + (priceByClient?.[video.client_id] ?? 0), 0) };
  }, [allVideos, priceByClient]);



  const qkey = useMemo(() => ["videos-workflow", clientId, scopeIds.join(",")], [clientId, scopeIds]);

  type VideoPatch = { status?: VideoStatus; due_date?: string | null; due_time?: string | null; priority?: VideoPriority; title?: string; client_id?: string; competence_month?: string; editor_id?: string | null; estimated_hours?: number | null; group_name?: string | null; group_color?: string | null; block_reason?: string | null; block_note?: string | null };
  const patch = useMutation({
    mutationFn: async ({ ids, changes }: { ids: string[]; changes: VideoPatch }) => {
      const { error } = await supabase.from("videos").update(changes).in("id", ids);
      if (error) throw error;
    },
    onMutate: async ({ ids, changes }) => {
      await qc.cancelQueries({ queryKey: qkey });
      const prev = qc.getQueryData<VideoRow[]>(qkey);
      qc.setQueryData<VideoRow[]>(qkey, (old) =>
        (old ?? []).map((v) => (ids.includes(v.id) ? { ...v, ...changes } as VideoRow : v)),
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      qc.setQueryData(qkey, ctx?.prev);
      toast.error("Falha ao atualizar");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["videos-workflow"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["video-history"] });
      qc.invalidateQueries({ queryKey: ["video-detail"] });
    },
  });

  // Criação rápida direto na coluna (estilo Trello).
  const quickAdd = useMutation({
    mutationFn: async ({ title, status, client_id, due_date }: { title: string; status: VideoStatus; client_id: string; due_date?: string | null }) => {
      const { data: cli, error: ce } = await supabase.from("clients").select("workspace_id").eq("id", client_id).single();
      if (ce) throw ce;
      if (!cli) throw new Error("Cliente indisponível");
      const { data: pkg } = await supabase
        .from("client_packages").select("id").eq("client_id", client_id).eq("status", "ativo").maybeSingle();
      const { error } = await supabase.from("videos").insert({
        workspace_id: cli.workspace_id,
        client_id,
        title,
        status,
        due_date: due_date ?? null,
        competence_month: `${ym}-01`,
        package_id: pkg?.id ?? null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      sfx.success();
      qc.invalidateQueries({ queryKey: ["videos-workflow"] });
      qc.invalidateQueries({ queryKey: ["fila-videos"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (e: Error) => { sfx.error(); toast.error(e.message); },
  });


  const marquee = useMarquee((ids, additive) => {
    if (ids.length) sfx.select();
    setSelected((prev) => {
      const next = additive ? new Set(prev) : new Set<string>();
      ids.forEach((id) => next.add(id));
      return next;
    });
  });

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const grouped = useMemo(() => {
    const out: Record<GroupId, VideoRow[]> = {
      sem_material: [], na_fila: [], em_producao: [], enviado: [], em_revisao: [], aprovado: [],
    };
    (videos ?? []).forEach((v) => {
      const g = STATUS_TO_GROUP[v.status];
      if (g) out[g].push(v);
    });
    return out;
  }, [videos]);

  // Levas disponíveis no cronômetro: um grupo por cliente/etapa do período.
  const timerBatches = useMemo<TimerBatch[]>(() => {
    const map = new Map<string, TimerBatch>();
    (videos ?? []).forEach((v) => {
      const g = STATUS_TO_GROUP[v.status];
      if (!g) return;
      const key = `${v.client_id}::${g}`;
      const label = `${v.clients?.name ?? "—"} · ${GROUPS.find((x) => x.id === g)?.label ?? ""}`;
      const cur = map.get(key) ?? { id: key, label, videoIds: [], remaining: 0 };
      cur.videoIds.push(v.id);
      cur.remaining = cur.videoIds.length;
      map.set(key, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.remaining - a.remaining);
  }, [videos]);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); sfx.deselect(); } else { next.add(id); sfx.select(); }
      return next;
    });
  }
  function clearSel() { if (selected.size) sfx.close(); setSelected(new Set()); }

  // Cliente principal comum à seleção — habilita vincular a uma marca/subcliente.
  const selectionParentId = useMemo(() => {
    const rows = (videos ?? []).filter((v) => selected.has(v.id));
    if (!rows.length) return null;
    const roots = new Set(rows.map((v) => {
      const c = clients.find((item) => item.id === v.client_id);
      return c?.parent_client_id ?? v.client_id;
    }));
    return roots.size === 1 ? Array.from(roots)[0] : null;
  }, [selected, videos, clients]);

  function setStatus(ids: string[], status: VideoStatus) {
    const rows = (allVideos ?? []).filter((v) => ids.includes(v.id));
    if (status === "entregue") {
      const pending = rows.reduce((sum, v) => sum + parseChecklist(v.checklist).filter((item) => !item.done).length, 0);
      if (pending > 0 && !window.confirm(`${pending} item(ns) do checklist ainda estão pendentes. Entregar mesmo assim?`)) return;
    }
    patch.mutate({ ids, changes: { status } });
    if (status === "editando") {
      const withoutDue = rows.filter((v) => !v.due_date).map((v) => v.id);
      if (withoutDue.length) {
        const d = new Date();
        d.setDate(d.getDate() + 2);
        setPendingDue(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
        setPendingDueIds(withoutDue);
      }
    }
  }

  const reorder = useMutation({
    mutationFn: async (items: { id: string; position: number; status?: VideoStatus }[]) => {
      const { error } = await supabase.rpc("reorder_workflow_videos", { _items: items });
      if (error) throw error;
    },
    onMutate: async (items) => {
      await qc.cancelQueries({ queryKey: qkey });
      const prev = qc.getQueryData<VideoRow[]>(qkey);
      qc.setQueryData<VideoRow[]>(qkey, old => old?.map(v => {
        const update = items.find(item => item.id === v.id);
        return update ? { ...v, ...update } : v;
      }));
      return { prev };
    },
    onError: (_error, _items, context) => {
      qc.setQueryData(qkey, context?.prev);
      toast.error("Não foi possível salvar a ordem. Movimento desfeito.");
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["videos-workflow"] });
      qc.invalidateQueries({ queryKey: ["video-history"] });
      qc.invalidateQueries({ queryKey: ["video-detail"] });
    },
  });

  function moveInColumn(id: string, direction: -1 | 1) {
    if (reorder.isPending) return;
    const current = videos.find(v => v.id === id);
    if (!current) return;
    const rows = videos.filter(v => v.client_id === current.client_id && STATUS_TO_GROUP[v.status] === STATUS_TO_GROUP[current.status]);
    const index = rows.findIndex(v => v.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= rows.length) return;
    [rows[index], rows[target]] = [rows[target], rows[index]];
    reorder.mutate(rows.map((v, position) => ({ id: v.id, position })));
  }

  function onDragStart(e: DragStartEvent) { setDragId(String(e.active.id)); sfx.select(); }
  function onDragEnd(e: DragEndEvent) {
    setDragId(null);
    if (!e.over || reorder.isPending) return;
    const dragId = String(e.active.id);
    const overId = String(e.over.id);
    const overVideo = videos.find(v => `drop::${v.id}` === overId);
    const toGroup = overVideo ? STATUS_TO_GROUP[overVideo.status] : overId;
    const target = GROUPS.find(g => g.id === toGroup);
    if (!target) return;
    if (dragId.startsWith("stack::")) {
      const [, fromGroup, cid] = dragId.split("::");
      if (fromGroup === toGroup) return;
      const rows = videos.filter(v => v.client_id === cid && STATUS_TO_GROUP[v.status] === fromGroup);
      setStatus(rows.map(v => v.id), target.statuses[0]);
      return;
    }
    const current = videos.find(v => v.id === dragId);
    if (!current) return;
    const ids = selected.has(dragId) ? Array.from(selected) : [dragId];
    const moved = videos.filter(v => ids.includes(v.id));
    const peers = videos.filter(v => STATUS_TO_GROUP[v.status] === toGroup && !ids.includes(v.id));
    const index = overVideo ? peers.findIndex(v => v.id === overVideo.id) : peers.length;
    peers.splice(index < 0 ? peers.length : index, 0, ...moved);
    reorder.mutate(peers.map((v, position) => ({ id: v.id, position,
      ...(ids.includes(v.id) && STATUS_TO_GROUP[v.status] !== toGroup ? { status: target.statuses[0] } : {}),
    })));
    sfx.drop();
    setSelected(new Set());
  }

  // Atalhos de teclado — operação rápida sem sair do quadro.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const el = e.target as HTMLElement | null;
      const typing = !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
      if (e.key === "Escape") { setSelected(new Set()); return; }
      if (typing) return;
      if (e.key === "/") { e.preventDefault(); searchRef.current?.focus(); return; }
      if (e.key.toLowerCase() === "n" && !e.metaKey && !e.ctrlKey) { e.preventDefault(); setOpen(true); return; }
      if (e.key.toLowerCase() === "a" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setSelected(new Set(videos.map((v) => v.id)));
        sfx.select();
        return;
      }
      if (!selected.size) return;
      const ids = Array.from(selected);
      const idx = Number(e.key);
      if (idx >= 1 && idx <= GROUPS.length) {
        e.preventDefault();
        setStatus(ids, GROUPS[idx - 1].statuses[0]);
        sfx.drop();
        setSelected(new Set());
        return;
      }
      if (e.key.toLowerCase() === "t") {
        e.preventDefault();
        const d = new Date();
        const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        patch.mutate({ ids, changes: { due_date: iso } });
        setSelected(new Set());
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, videos, patch]);


  return (
    <div className="flex min-h-[calc(100vh-3rem)] flex-col md:min-h-screen">
      <div className="px-6 pt-6 md:px-8 md:pt-8">
        <button onClick={onBack} className="mb-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground transition hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5" /> Trocar cliente
        </button>
        <PageHeader
          title={clientName}
          subtitle={`${currentMonthVideos.length} vídeo(s) no mês${completedHiddenCount ? ` · ${completedHiddenCount} concluído(s) oculto(s)` : ""}${searchHiddenCount > 0 ? ` · ${searchHiddenCount} fora da busca` : ""}`}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Input
                ref={searchRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar vídeo ou cliente…  /"
                className="h-9 w-52 rounded-full"
              />
              <MonthPicker />
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="h-9">
                    <ListChecks className="h-4 w-4" />Filtros
                    {(quick || !showDone) && <span className="ml-1 h-1.5 w-1.5 rounded-full bg-primary" />}
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-64 p-2">
                  <p className="px-2 pb-1 pt-1 text-[11px] uppercase tracking-wider text-muted-foreground">Filtros rápidos</p>
                  {QUICK_FILTERS.map((f) => {
                    const count = currentMonthVideos.filter((v) => matchQuick(f.id, v)).length;
                    const on = quick === f.id;
                    return (
                      <button key={f.id} type="button" onClick={() => setQuick(on ? null : f.id)}
                        className={cn("flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-sm transition", on ? "bg-primary/15 text-primary" : "hover:bg-muted")}>
                        {f.label}<span className="text-xs opacity-70">{count}</span>
                      </button>
                    );
                  })}
                  <div className="my-2 h-px bg-border" />
                  <button type="button" onClick={toggleDone} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted">
                    {showDone ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    {showDone ? `Ocultar concluídas (${completedCount})` : `Mostrar concluídas (${completedCount})`}
                  </button>
                  <p className="px-2 pt-2 text-[11px] text-muted-foreground">
                    {currentMonthVideos.filter((v) => v.status === "aprovado").length} aprovados · {currentMonthVideos.filter((v) => v.status === "entregue").length} entregues
                  </p>
                </PopoverContent>
              </Popover>
              {overloadedDays(currentMonthVideos).length > 0 && (
                <Popover>
                  <PopoverTrigger asChild>
                    <button className="h-9 rounded-full border border-destructive/50 bg-destructive/10 px-3 text-xs text-destructive">
                      {overloadedDays(currentMonthVideos).length} alerta(s)
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-72 space-y-1 p-3 text-sm">
                    {overloadedDays(currentMonthVideos).slice(0, 8).map((o) => (
                      <p key={o.editorId + o.date}>
                        {team.find((p) => p.id === o.editorId)?.full_name ?? "Editor"} tem {o.hours}h para {new Date(o.date + "T12:00").toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit" })}
                      </p>
                    ))}
                  </PopoverContent>
                </Popover>
              )}



              <Dialog open={batchOpen} onOpenChange={setBatchOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" data-tour="new-batch"><Layers3 className="mr-1 h-4 w-4" />Nova leva</Button>
                </DialogTrigger>
                <BatchVideosDialog onClose={() => setBatchOpen(false)} clients={clients} defaultClientId={clientId === "all" ? "" : clientId} month={ym} />
              </Dialog>
              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild><Button><Plus className="mr-1 h-4 w-4" />Novo vídeo</Button></DialogTrigger>
                <NewVideoDialog onClose={() => setOpen(false)} clients={clients} defaultClientId={clientId === "all" ? "" : clientId} month={ym} />
              </Dialog>
            </div>
          }
        />
        <AdjustableSection id="workflow-performance" title="Desempenho do mês"><MonthStats videos={currentMonthVideos} allVideos={allVideos ?? []} ym={ym} priceByClient={priceByClient ?? {}} /></AdjustableSection>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
          <Segmented
            value={primaryView}
            onChange={onViewChange}
            options={[
              { value: "kanban", label: "Kanban", icon: <LayoutGrid className="h-3.5 w-3.5" /> },
              { value: "fila", label: "Fila", icon: <Inbox className="h-3.5 w-3.5" /> },
              { value: "semana", label: "Semana", icon: <CalendarClock className="h-3.5 w-3.5" /> },
            ]}
          />
          {primaryView === "kanban" && (
            <Segmented value={boardView} onChange={setBoardView} options={[
              { value: "kanban", label: "Quadro", icon: <LayoutGrid className="h-3.5 w-3.5" /> },
              { value: "batches", label: "Levas", icon: <Layers3 className="h-3.5 w-3.5" /> },
              { value: "list", label: "Lista", icon: <Rows3 className="h-3.5 w-3.5" /> },
              { value: "split", label: "Ambos", icon: <SplitSquareVertical className="h-3.5 w-3.5" /> },
            ]} />
          )}
          {primaryView === "fila" && (
            <Segmented value={queueMode} onChange={setQueueMode} options={[
              { value: "hoje", label: "Hoje", icon: <Sun className="h-3.5 w-3.5" /> },
              { value: "geral", label: "Fila geral", icon: <Inbox className="h-3.5 w-3.5" /> },
            ]} />
          )}
        </div>
      </div>



      {isLoading ? (
        <div className="flex flex-1 items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
      ) : (
        <div className="mt-4 flex flex-1 flex-col gap-6 px-6 pb-24 md:px-8">
          {primaryView === "kanban" && (boardView === "kanban" || boardView === "split") && (
            <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setDragId(null)}>
              <div
                data-tour="board"
                ref={marquee.containerRef}
                onPointerDown={marquee.onPointerDown}
                className="relative select-none overflow-x-auto snap-x snap-mandatory md:snap-none"
              >
                {marquee.overlay}
                <div className="flex gap-3 md:min-w-max [&>*]:w-[85vw] [&>*]:snap-start md:[&>*]:w-72">

                  {GROUPS.map((g, gi) => {
                    const vids = grouped[g.id];
                    // group cards by client inside column for visual organization
                    const byClient = new Map<string, VideoRow[]>();
                    vids.forEach((v) => {
                      const arr = byClient.get(v.client_id) ?? [];
                      arr.push(v);
                      byClient.set(v.client_id, arr);
                    });
                    return (
                      <Column
                        key={g.id}
                        id={g.id}
                        label={g.label}
                        dot={g.dot}
                        count={vids.length}
                        shortcut={gi + 1}
                        onQuickAdd={
                          clientId === "all"
                            ? undefined
                            : (title) => quickAdd.mutate({ title, status: g.statuses[0], client_id: clientId })
                        }
                      >

                        {Array.from(byClient.entries()).map(([cid, arr]) => {
                          const key = `${g.id}::${cid}`;
                          const isExpanded = expandedGroups.has(key);
                          return (
                            <ClientStack
                              key={cid}
                              stackId={`stack::${g.id}::${cid}`}
                              name={arr[0].clients?.name ?? "—"}
                              parentName={
                                clients.find((c) => c.id === clients.find((x) => x.id === cid)?.parent_client_id)?.name ?? null
                              }
                              count={arr.length}
                              expanded={isExpanded}
                              onToggle={() => toggleGroup(key)}
                              ids={arr.map((v) => v.id)}
                              onSetStatus={(s) => setStatus(arr.map((v) => v.id), s)}
                            >
                              {groupByName(arr).map(([gname, rows]) => {
                                const cards = rows.map((v) => (
                                <VideoCard key={v.id} video={v}
                                  selected={selected.has(v.id)}
                                  onToggle={() => toggle(v.id)}
                                  onExpand={() => setDetailId(v.id)}
                                  anySelected={selected.size > 0}
                                  selectedCount={selected.size}
                                  onSetStatus={(status) => setStatus([v.id], status)}
                                  team={team}
                                  onAssign={(editorId) => patch.mutate({ ids: [v.id], changes: { editor_id: editorId } })}
                                  onEstimate={() => {}}
                                />
                                ));
                                if (!gname) return <div key="_none" className="space-y-1.5">{cards}</div>;
                                const gc = colorValue(rows[0].group_color) ?? "var(--primary)";
                                return (
                                  <div key={gname} className="space-y-1.5 rounded-lg border p-1.5" style={{ borderColor: `color-mix(in oklch, ${gc} 50%, transparent)`, background: `color-mix(in oklch, ${gc} 10%, transparent)` }}>
                                    <div className="flex items-center gap-1.5 px-1">
                                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: gc }} />
                                      <span className="truncate text-[11px] font-semibold text-foreground">{gname}</span>
                                      <span className="ml-auto text-[10px] text-muted-foreground">{rows.length}</span>
                                      <button className="text-[10px] text-muted-foreground hover:text-foreground" onClick={() => setSelected(new Set(rows.map((r) => r.id)))}>selecionar</button>
                                    </div>
                                    {cards}
                                  </div>
                                );
                              })}
                            </ClientStack>
                          );
                        })}
                      </Column>
                    );
                  })}
                </div>
              </div>
              <DragOverlay dropAnimation={{ duration: 220, easing: "cubic-bezier(.2,.8,.2,1)" }}>
                {dragId?.startsWith("stack::") ? (() => {
                  const [, fromGroup, cid] = dragId.split("::");
                  const n = videos.filter((v) => v.client_id === cid && STATUS_TO_GROUP[v.status] === fromGroup).length;
                  return (
                    <div className="drag-ghost w-72 rounded-xl border border-primary bg-card px-3 py-2.5">
                      <p className="truncate text-xs font-semibold">{clients.find((c) => c.id === cid)?.name ?? "Leva"}</p>
                      <p className="text-[10px] text-muted-foreground">Arrastando {n} {n === 1 ? "vídeo" : "vídeos"}</p>
                    </div>
                  );
                })() : dragId ? (() => {
                  const v = videos.find((x) => x.id === dragId);
                  if (!v) return null;
                  const n = selected.has(dragId) ? selected.size : 1;
                  return (
                    <div className="relative w-72">
                      {n > 1 && <div className="absolute inset-0 translate-x-1.5 translate-y-1.5 rounded-md border border-primary/40 bg-card" />}
                      {n > 2 && <div className="absolute inset-0 translate-x-3 translate-y-3 rounded-md border border-primary/25 bg-card" />}
                      <div className="drag-ghost relative rounded-md border border-primary bg-card px-3 py-2.5">
                        <p className="truncate text-xs font-medium">{v.title}</p>
                        <p className="mt-0.5 text-[10px] text-muted-foreground">{STAGE_LABEL[v.status]}</p>
                        {n > 1 && <span className="absolute -right-2 -top-2 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground shadow">Arrastando {n} vídeos</span>}
                      </div>
                    </div>
                  );
                })() : null}
              </DragOverlay>
            </DndContext>
          )}

          {primaryView === "kanban" && boardView === "batches" && (
            <WorkflowBatches
              key={`${clientId}::${ym}`}
              allVideos={currentMonthVideos}
              visibleVideos={videos}
              month={ym}
              renderVideos={(rows) => <ListView
                videos={rows}
                selected={selected}
                onToggle={toggle}
                onToggleAll={(ids, on) => setSelected((prev) => {
                  const next = new Set(prev);
                  ids.forEach((id) => { if (on) next.add(id); else next.delete(id); });
                  return next;
                })}
                onStatusChange={(id, status) => setStatus([id], status)}
                onDueChange={(id, due_date) => patch.mutate({ ids: [id], changes: { due_date } })}
                onOpen={setDetailId}
              />}
            />
          )}

          {primaryView === "kanban" && (boardView === "list" || boardView === "split") && (
            <ListView
              videos={videos ?? []}
              selected={selected}
              onToggle={toggle}
              onToggleAll={(ids, on) => setSelected((prev) => {
                const next = new Set(prev);
                ids.forEach((id) => { if (on) next.add(id); else next.delete(id); });
                return next;
              })}
              onStatusChange={(id, status) => setStatus([id], status)}
              onDueChange={(id, due_date) => patch.mutate({ ids: [id], changes: { due_date } })}
              onOpen={(id) => setDetailId(id)}
            />
          )}

          {primaryView === "fila" && (
            <QueueView
              videos={videos}
              mode={queueMode}
              onOpen={setDetailId}
              onToday={(ids) => patch.mutate({ ids, changes: { due_date: todayISO() } })}
              onStatus={setStatus}
            />
          )}

          {primaryView === "semana" && (
            <div className="space-y-3">
              <div className="flex justify-end">
                <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/70 px-3 py-1.5 shadow-sm backdrop-blur-xl" title="Produção calculada pela data de criação">
                  <span className="h-2 w-2 rounded-full bg-success shadow-[0_0_9px_var(--success)]" />
                  <span className="text-[10px] font-semibold uppercase text-muted-foreground">Produção semanal</span>
                  <span className="text-xs font-semibold text-foreground">{weekRevenue.count} vídeo{weekRevenue.count === 1 ? "" : "s"}</span>
                  <span className="h-3 w-px bg-border" />
                  <span className="text-xs font-semibold text-success">{formatBRL(weekRevenue.total)}</span>
                </div>
              </div>
              <WeekBoard
                items={videos}
                clients={clients}
                onPatch={(ids, changes) => changes.status ? setStatus(ids, changes.status) : patch.mutate({ ids, changes })}
                onCreate={(payload) => quickAdd.mutate({ ...payload, status: "recebido" })}
                onOpen={setDetailId}
              />
            </div>
          )}
        </div>
      )}

      <VideoDetailSheet videoId={detailId} onClose={() => setDetailId(null)} />
      <StopwatchConsole batches={timerBatches} />

      {selected.size > 0 && (
        <BulkBar
          count={selected.size}
          onClear={clearSel}
          onSetStatus={(s) => { setStatus(Array.from(selected), s); clearSel(); }}
          onSetPriority={(p) => { patch.mutate({ ids: Array.from(selected), changes: { priority: p } }); clearSel(); }}
          ids={Array.from(selected)}
          clients={clients}
          parentId={selectionParentId}
          onSetClient={(cid) => { patch.mutate({ ids: Array.from(selected), changes: { client_id: cid } }); clearSel(); }}
          onGroup={(group_name, group_color) => { patch.mutate({ ids: Array.from(selected), changes: { group_name, group_color } }); clearSel(); }}
          onDueDone={clearSel}
          onDeleted={() => { clearSel(); qc.invalidateQueries({ queryKey: ["videos-workflow"] }); }}
        />
      )}

      <Dialog open={pendingDueIds.length > 0} onOpenChange={(value) => { if (!value) setPendingDueIds([]); }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Definir prazo de produção</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">{pendingDueIds.length} demanda(s) entraram em produção sem prazo.</p>
          <Input type="date" value={pendingDue} onChange={(e) => setPendingDue(e.target.value)} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingDueIds([])}>Agora não</Button>
            <Button disabled={!pendingDue} onClick={() => { patch.mutate({ ids: pendingDueIds, changes: { due_date: pendingDue } }); setPendingDueIds([]); }}>Salvar prazo</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function QueueView({ videos, mode, onOpen, onToday, onStatus }: {
  videos: VideoRow[];
  mode: "hoje" | "geral";
  onOpen: (id: string) => void;
  onToday: (ids: string[]) => void;
  onStatus: (ids: string[], status: VideoStatus) => void;
}) {
  const today = todayISO();
  // A fila mostra somente o que está em produção ou aguardando edição.
  const active = videos.filter((v) => ["fila", "organizacao", "editando"].includes(v.status));
  const rows = mode === "hoje" ? active.filter((v) => v.due_date === today || (v.due_date && v.due_date < today)) : active;
  const groups = Array.from(rows.reduce((map, video) => {
    const current = map.get(video.client_id) ?? { name: video.clients?.name ?? "—", rows: [] as VideoRow[] };
    current.rows.push(video);
    map.set(video.client_id, current);
    return map;
  }, new Map<string, { name: string; rows: VideoRow[] }>()).entries());
  const late = active.filter((v) => v.due_date && v.due_date < today).length;
  const editing = active.filter((v) => v.status === "editando").length;
  const pending = active.filter((v) => v.status === "fila").length;

  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-4">
        {[
          { Icon: AlarmClock, value: late, label: "Atrasados", color: late ? "text-destructive" : "text-muted-foreground" },
          { Icon: Sun, value: active.filter((v) => v.due_date === today).length, label: "Para hoje", color: "text-primary" },
          { Icon: Layers3, value: editing, label: "Em edição", color: "text-[oklch(0.72_0.17_155)]" },
          { Icon: Inbox, value: pending, label: "Na fila", color: "text-muted-foreground" },
        ].map(({ Icon, value, label, color }) => (
          <div key={label} className="rounded-lg border border-border/70 bg-card p-3">
            <Icon className={cn("h-4 w-4", color)} />
            <p className="mt-2 text-xl font-semibold">{value}</p><p className="text-xs text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>
      {groups.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-10 text-center text-sm text-muted-foreground">Nenhuma demanda nesta fila.</div>
      ) : groups.map(([clientId, group]) => (
        <div key={clientId} className="overflow-hidden rounded-lg border border-border/70 bg-card">
          <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
            <div><p className="text-sm font-semibold">{group.name}</p><p className="text-[11px] text-muted-foreground">{group.rows.length} demanda(s)</p></div>
            <div className="flex gap-1.5">
              <Button size="sm" variant="outline" onClick={() => onToday(group.rows.map((v) => v.id))}><Sun className="mr-1 h-3.5 w-3.5" />Hoje</Button>
              <Select onValueChange={(value) => onStatus(group.rows.map((v) => v.id), value as VideoStatus)}>
                <SelectTrigger className="h-8 w-36 text-xs"><SelectValue placeholder="Mover grupo" /></SelectTrigger>
                <SelectContent>{Object.keys(STAGE_LABEL).map((s) => <SelectItem key={s} value={s}>{STAGE_LABEL[s as VideoStatus]}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="divide-y divide-border/50">
            {group.rows.map((video) => (
              <div key={video.id} className={cn("flex w-full items-center gap-3 px-4 py-3 transition hover:bg-muted/35", (video.status === "entregue" || video.status === "aprovado") && "opacity-55")}>
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: STAGE_ACCENT[video.status] }} />
                <button onClick={() => onOpen(video.id)} className={cn("min-w-0 flex-1 truncate text-left text-sm hover:text-primary", (video.status === "entregue" || video.status === "aprovado") && "line-through")}>{video.title}</button>
                <Badge variant="outline" className="shrink-0 text-[10px]">{PRIORITY_LABEL[video.priority]}</Badge>
                <Badge variant="outline" className="hidden shrink-0 text-[10px] sm:inline-flex">{STAGE_LABEL[video.status]}</Badge>
                <span className={cn("shrink-0 text-xs", video.due_date && video.due_date < today ? "text-destructive" : "text-muted-foreground")}>{video.due_date ? formatDate(video.due_date) : "Sem prazo"}</span>
                {video.status !== "entregue" && (
                  <Button size="sm" variant="ghost" title={NEXT_ACTION[video.status]?.label} aria-label={NEXT_ACTION[video.status]?.label} onClick={() => { const next = NEXT_ACTION[video.status]; if (next) onStatus([video.id], next.status); }}>
                    <CheckCircle2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function BulkBar({ count, onClear, onSetStatus, onSetPriority, ids, onDeleted, onDueDone, clients, parentId, onSetClient, onGroup }: {
  onGroup: (name: string | null, color: string | null) => void;
  count: number;
  onClear: () => void;
  onSetStatus: (s: VideoStatus) => void;
  onSetPriority: (p: VideoPriority) => void;
  ids: string[];
  onDeleted: () => void;
  onDueDone: () => void;
  clients: ClientMin[];
  parentId: string | null;
  onSetClient: (clientId: string) => void;
}) {
  return (
    <div className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
      <div className="flex items-center gap-2 rounded-full border border-border bg-card px-3 py-2 shadow-lg">
        <span className="pl-1 text-xs font-medium">{count} selecionado{count > 1 ? "s" : ""}</span>
        <div className="mx-1 h-4 w-px bg-border" />
        <Popover>
          <PopoverTrigger asChild>
            <Button size="sm" variant="outline" className="h-7 text-xs">Alterar situação</Button>
          </PopoverTrigger>
          <PopoverContent className="w-52 p-1" align="center">
            {ALL_STATUSES.map((s) => (
              <button key={s} onClick={() => onSetStatus(s)}
                className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-xs hover:bg-muted">
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: STAGE_ACCENT[s] }} />
                {STAGE_LABEL[s]}
              </button>
            ))}
          </PopoverContent>
        </Popover>
        <DueDatePopover
          table="videos"
          ids={ids}
          invalidate={[["videos-workflow"], ["fila-videos"], ["dashboard"]]}
          align="center"
          onDone={onDueDone}
        >
          <Button size="sm" variant="outline" className="h-7 text-xs">Prazo</Button>
        </DueDatePopover>
        <Popover>
          <PopoverTrigger asChild>
            <Button size="sm" variant="outline" className="h-7 text-xs">Prioridade</Button>
          </PopoverTrigger>
          <PopoverContent className="w-40 p-1" align="center">
            {(["baixa","media","alta","urgente"] as VideoPriority[]).map((p) => (
              <button key={p} onClick={() => onSetPriority(p)}
                className="flex w-full items-center rounded-sm px-2 py-1.5 text-xs hover:bg-muted">
                {PRIORITY_LABEL[p]}
              </button>
            ))}
          </PopoverContent>
        </Popover>
        <SubclientPicker clients={clients} parentId={parentId} onPick={onSetClient} align="center">
          <Button size="sm" variant="outline" className="h-7 text-xs">Marca</Button>
        </SubclientPicker>
        <GroupPopover onGroup={onGroup} />
        <DeleteAction
          table="videos"
          id={ids}
          variant="button"
          label={`Excluir ${count}`}
          title={`Excluir ${count} vídeo${count > 1 ? "s" : ""}?`}
          description="Os vídeos selecionados serão removidos permanentemente."
          successMessage="Vídeos excluídos"
          invalidate={[["videos-workflow"], ["videos-all"], ["dashboard"], ["clients"]]}
          onDeleted={onDeleted}
          className="h-7"
        />
        <button onClick={onClear} className="ml-1 rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Limpar">

          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

function ViewBtn({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button type="button" onClick={onClick} className={cn(
      "flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs transition",
      active ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground",
    )}>{icon}{label}</button>
  );
}

function Column({ id, label, dot, count, shortcut, onQuickAdd, children }: {
  id: GroupId;
  label: string;
  dot: string;
  count: number;
  shortcut?: number;
  onQuickAdd?: (title: string) => void;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");

  function submit() {
    const t = title.trim();
    if (!t || !onQuickAdd) return;
    onQuickAdd(t);
    setTitle("");
  }

  return (
    <div ref={setNodeRef} className={cn(
      "flex w-full shrink-0 flex-col rounded-2xl border border-border/60 bg-landing-panel/50 backdrop-blur-xl transition-all duration-200 md:w-72",
      isOver && "border-primary/60 bg-primary/5 shadow-[0_0_0_1px_var(--primary),0_12px_32px_-18px_var(--primary)]",
    )}>
      <div className="sticky top-0 z-10 flex items-center gap-2 rounded-t-2xl px-3 pb-1 pt-3">
        <span className={cn("h-2 w-2 rounded-full", dot)} />
        <p className="text-[11px] font-semibold text-muted-foreground">{label} · <span className="tabular-nums">{count}</span></p>
        {shortcut ? (
          <kbd className="rounded border border-border/70 bg-muted/40 px-1 text-[9px] text-muted-foreground">{shortcut}</kbd>
        ) : null}
      </div>
      <div className="min-h-24 space-y-2 p-2">{children}</div>
      {onQuickAdd && (
        <div className="p-2 pt-0">
          {adding ? (
            <Input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") { e.preventDefault(); submit(); }
                if (e.key === "Escape") { setAdding(false); setTitle(""); }
              }}
              onBlur={() => { submit(); setAdding(false); }}
              placeholder="Título do vídeo… Enter"
              className="h-8 text-xs"
            />
          ) : (
            <button
              onClick={() => setAdding(true)}
              className="flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] text-muted-foreground transition hover:bg-muted/50 hover:text-foreground"
            >
              <Plus className="h-3.5 w-3.5" />Adicionar vídeo
            </button>
          )}
        </div>
      )}
    </div>
  );
}


function ClientStack({ stackId, name, parentName, count, expanded, onToggle, children, ids, onSetStatus }: {
  stackId: string;
  name: string;
  parentName?: string | null;
  count: number;
  expanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  ids: string[];
  onSetStatus: (s: VideoStatus) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: stackId });

  const parentBadge = parentName ? (
    <span
      title={`Marca de ${parentName}`}
      className="inline-flex h-4 shrink-0 items-center rounded-sm bg-primary/10 px-1 text-[9px] font-semibold uppercase text-primary"
    >
      {parentName.slice(0, 1)}
    </span>
  ) : null;
  if (expanded) {
    return (
      <div className="space-y-1 rounded-md border border-border/60 bg-background/40 p-1.5">
        <button
          onClick={onToggle}
          className="flex w-full items-center gap-1.5 rounded-sm px-1 py-0.5 text-left transition hover:bg-muted/40"
        >
          <ChevronDown className="h-3 w-3 text-muted-foreground" />
          {parentBadge}
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{name}</span>
          <span className="ml-auto text-[10px] text-muted-foreground/60">{count}</span>
        </button>
        <div className="space-y-1.5">{children}</div>
      </div>
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined}
      className={cn(
        "group flex items-center gap-2 rounded-md border border-border bg-card px-2.5 py-2 shadow-sm transition hover:border-primary/40",
        isDragging && "opacity-40",
      )}
    >
      <button
        onClick={onToggle}
        className="flex min-w-0 flex-1 items-center gap-2 text-left"
        aria-label="Expandir"
      >
        <div className="rounded-md bg-muted/60 p-1 text-muted-foreground group-hover:text-foreground">
          <Layers className="h-3.5 w-3.5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 truncate text-xs font-medium">{parentBadge}{name}</p>
          <p className="text-[10px] text-muted-foreground">
            {count} vídeo{count > 1 ? "s" : ""}{parentName ? ` · ${parentName}` : ""}
          </p>
        </div>
        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/70" />
      </button>
      <div
        {...listeners}
        {...attributes}
        className="cursor-grab rounded p-1 text-muted-foreground/40 hover:bg-muted hover:text-foreground active:cursor-grabbing"
        aria-label="Arrastar"
        title="Arrastar para mover todos"
      >
        <GripVertical className="h-3.5 w-3.5" />
      </div>
      <Popover>
        <PopoverTrigger asChild>
          <button
            onClick={(e) => e.stopPropagation()}
            title="Alterar situação e prazo de todos"
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-muted-foreground/40 text-muted-foreground transition hover:border-primary hover:text-primary"
          >
            <span className="sr-only">Ações</span>
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-64 p-1">
          <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            {count} vídeo{count > 1 ? "s" : ""} de {name}
          </p>
          <DueDatePopover
            table="videos"
            ids={ids}
            align="end"
            invalidate={[["videos-workflow"], ["fila-videos"], ["dashboard"]]}
          >
            <button className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-xs hover:bg-muted">
              <CalendarClock className="h-3.5 w-3.5" />Definir prazo
            </button>
          </DueDatePopover>
          <div className="my-1 h-px bg-border" />
          {ALL_STATUSES.map((s) => (
            <button key={s} onClick={() => onSetStatus(s)}
              className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-xs hover:bg-muted">
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: STAGE_ACCENT[s] }} />
              {STAGE_LABEL[s]}
            </button>
          ))}
        </PopoverContent>
      </Popover>
    </div>
  );
}

/** Progresso do checklist direto no cartão. */
function ChecklistBadge({ value }: { value: unknown }) {
  const items = parseChecklist(value);
  if (!items.length) return null;
  const done = items.filter((i) => i.done).length;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-border/60 px-1.5 py-px",
        done === items.length && "border-[oklch(0.68_0.17_155)]/50 text-[oklch(0.68_0.17_155)]",
      )}
      title="Checklist de entrega"
    >
      <ListChecks className="h-2.5 w-2.5" />
      {done}/{items.length}
    </span>
  );
}

function VideoCard({ video, selected, onToggle, onExpand, anySelected, selectedCount, clients, parentId, brandName, onSetClient, onSetStatus, onMove, moving, team, onAssign, onEstimate, mutedDue }: {
  video: VideoRow;
  selected: boolean;
  onToggle: () => void;
  onExpand: () => void;
  anySelected: boolean;
  selectedCount: number;
  clients?: ClientMin[];
  parentId?: string | null;
  brandName?: string | null;
  onSetClient?: (clientId: string) => void;
  onSetStatus?: (status: VideoStatus) => void;
  onMove?: (direction: -1 | 1) => void;
  moving?: boolean;
  team: { id: string; full_name: string | null }[];
  onAssign: (id: string | null) => void;
  onEstimate: (hours: number | null) => void;
  mutedDue?: boolean;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: video.id });
  const drop = useDroppable({ id: `drop::${video.id}` });
  const tint = colorValue(video.color);
  const done = video.status === "entregue" || video.status === "aprovado";
  void onMove; void moving; void onEstimate; void mutedDue; void anySelected; void clients; void parentId; void brandName; void onSetClient;
  return (
    <div ref={(node) => { setNodeRef(node); drop.setNodeRef(node); }} data-vid={video.id}
      className={cn(
        "group flex flex-col rounded-md border border-border/60 bg-landing px-2.5 py-2 text-sm transition-all hover:border-primary/40 hover:bg-primary/[0.06] hover:shadow-[0_0_14px_-8px_var(--primary)]",
        video.block_reason && !done && "border-l-2 border-l-[oklch(0.78_0.16_75)]",
        selected && "card-selected",
        isDragging && "opacity-30 scale-[0.98]",
        drop.isOver && "ring-1 ring-primary",
      )}
      style={{
        ...(tint ? { background: `color-mix(in oklch, ${tint} 22%, var(--card))`, borderColor: `color-mix(in oklch, ${tint} 55%, transparent)` } : {}),
      }}
    >
      <div className="flex items-center gap-2">
      <div onClick={(e) => e.stopPropagation()}>
        <Checkbox checked={selected} onCheckedChange={onToggle} className="h-3.5 w-3.5" />
      </div>
      <div {...listeners} {...attributes} onClick={(e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) { e.preventDefault(); onToggle(); } }} onDoubleClick={onExpand} className="min-w-0 flex-1 cursor-grab active:cursor-grabbing">
        <p className={cn("truncate text-xs font-medium text-foreground", done && "line-through opacity-60")}>{video.title}</p>
        {video.block_reason && !done && (
          <p className="mt-0.5 truncate text-[10px] text-[oklch(0.78_0.16_75)]" title={video.block_note ?? undefined}>⏸ {blockLabel(video.block_reason)}</p>
        )}
      </div>
      {(video.revision_count ?? 0) > 0 && (
        <span className={cn("shrink-0 rounded px-1 text-[10px] font-semibold", (video.revision_count ?? 0) >= 3 ? "bg-destructive/15 text-destructive" : "bg-muted text-muted-foreground")} title="Rodadas de revisão">v{(video.revision_count ?? 0) + 1}</span>
      )}
      {selected && selectedCount > 1 && <span className="rounded-full bg-primary px-1.5 text-[9px] font-bold text-primary-foreground">{selectedCount}</span>}
      <ColorPicker table="videos" id={video.id} color={video.color} invalidate={[["videos-workflow"], ["fila-videos"]]} />
      {onSetStatus && <Select value={video.status} onValueChange={(value) => onSetStatus(value as VideoStatus)}><SelectTrigger className="h-6 w-6 shrink-0 border-0 p-0 md:opacity-0 md:group-hover:opacity-100" aria-label="Mover para outra etapa"><ChevronRight className="h-3.5 w-3.5" /></SelectTrigger><SelectContent>{ALL_STATUSES.map((status) => <SelectItem key={status} value={status}>{STAGE_LABEL[status]}</SelectItem>)}</SelectContent></Select>}
      <button onClick={onExpand} className="opacity-0 transition group-hover:opacity-100" aria-label="Abrir">
        <ExternalLink className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground" />
      </button>
      </div>
      {/* Linha fixa (sem expandir no hover): prazo e editor */}
      <div className="mt-1.5 flex items-center gap-1.5 pl-5">
        <DueDatePopover table="videos" ids={[video.id]} due={video.due_date} time={video.due_time} invalidate={[["videos-workflow"], ["fila-videos"], ["dashboard"]]}>
          <button onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()} aria-label="Definir prazo" className="shrink-0">
            <DueBadge due={video.due_date} time={video.due_time} muted={done} />
          </button>
        </DueDatePopover>
        <select
          value={video.editor_id ?? ""}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          onChange={(e) => onAssign(e.target.value || null)}
          className="h-5 min-w-0 flex-1 truncate rounded border-0 bg-transparent py-0 pl-1 text-[10px] text-muted-foreground hover:text-foreground"
          aria-label="Editor responsável"
        >
          <option value="">Sem editor</option>
          {team.map((m) => <option key={m.id} value={m.id}>{m.full_name ?? "Sem nome"}</option>)}
        </select>
      </div>
    </div>
  );
}

function ListView({ videos, selected, onToggle, onToggleAll, onStatusChange, onDueChange, onOpen }: {
  videos: VideoRow[];
  selected: Set<string>;
  onToggle: (id: string) => void;
  onToggleAll: (ids: string[], on: boolean) => void;
  onStatusChange: (id: string, status: VideoStatus) => void;
  onDueChange: (id: string, due: string | null) => void;
  onOpen: (id: string) => void;
}) {
  const allIds = videos.map((v) => v.id);
  const allSelected = allIds.length > 0 && allIds.every((id) => selected.has(id));
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card/30">
      <table className="w-full text-sm">
        <thead className="text-xs text-muted-foreground">
          <tr className="border-b border-border">
            <th className="w-10 px-3 py-2.5">
              <Checkbox checked={allSelected} onCheckedChange={(v) => onToggleAll(allIds, !!v)} />
            </th>
            <th className="w-32 px-4 py-2.5 text-left font-medium">Prazo</th>
            <th className="px-4 py-2.5 text-left font-medium">Título</th>
            <th className="px-4 py-2.5 text-left font-medium">Cliente</th>
            <th className="px-4 py-2.5 text-left font-medium">Situação</th>
            <th className="px-4 py-2.5 text-left font-medium">Prioridade</th>
            <th className="w-10 px-2" />
          </tr>
        </thead>
        <tbody>
          {videos.length === 0 ? (
            <tr><td colSpan={7} className="px-4 py-10 text-center text-xs text-muted-foreground">Nenhum vídeo</td></tr>
          ) : videos.map((v) => (
            <tr key={v.id} className={cn("border-b border-border/60 last:border-0 hover:bg-muted/20", selected.has(v.id) && "bg-primary/5", (v.status === "entregue" || v.status === "aprovado") && "opacity-55")}>
              <td className="px-3 py-1.5">
                <Checkbox checked={selected.has(v.id)} onCheckedChange={() => onToggle(v.id)} />
              </td>
              <td className="px-4 py-1.5">
                <DueDatePopover
                  table="videos"
                  ids={[v.id]}
                  due={v.due_date}
                  time={v.due_time}
                  invalidate={[["videos-workflow"], ["fila-videos"], ["dashboard"]]}
                >
                  <button aria-label="Prazo"><DueBadge due={v.due_date} time={v.due_time} /></button>
                </DueDatePopover>
              </td>
              <td className="px-4 py-2 font-medium">
                <span className="flex items-center gap-2">
                  <ColorPicker table="videos" id={v.id} color={v.color} invalidate={[["videos-workflow"], ["fila-videos"]]} />
                  <span className={cn((v.status === "entregue" || v.status === "aprovado") && "line-through")}>{v.title}</span>
                </span>
              </td>
              <td className="px-4 py-2 text-xs text-muted-foreground">{v.clients?.name ?? "—"}</td>
              <td className="px-4 py-2">
                <StatusBadge status={v.status} onChange={(s) => onStatusChange(v.id, s)} />
              </td>
              <td className={cn("px-4 py-2 text-xs font-medium", PRIORITY_COLOR[v.priority])}>{PRIORITY_LABEL[v.priority]}</td>
              <td className="px-2">
                <div className="flex items-center justify-end gap-1">

                  <button onClick={() => onOpen(v.id)} className="text-muted-foreground hover:text-foreground" aria-label="Abrir">
                    <ExternalLink className="h-3.5 w-3.5" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StatusBadge({ status, onChange }: { status: VideoStatus; onChange: (s: VideoStatus) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-0.5 text-[11px] font-medium transition hover:border-primary/50">
          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: STAGE_ACCENT[status] }} />
          {STAGE_LABEL[status]}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-52 p-1" align="start">
        {ALL_STATUSES.map((s) => (
          <button key={s} onClick={() => { onChange(s); setOpen(false); }}
            className={cn("flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-xs hover:bg-muted", s === status && "bg-muted")}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: STAGE_ACCENT[s] }} />
            {STAGE_LABEL[s]}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}

function VideoDetailSheet({ videoId, onClose }: { videoId: string | null; onClose: () => void }) {
  const { data: loadRows = [] } = useQuery({
    queryKey: ["editor-load"], staleTime: 60_000,
    queryFn: async () => (await supabase.from("videos").select("editor_id, status, estimated_hours, due_date").not("editor_id", "is", null)).data ?? [],
  });
  const load = useMemo(() => editorLoad(loadRows), [loadRows]);
  const qc = useQueryClient();
  const { data: team = [] } = useWorkflowTeam();
  const { data: video } = useQuery({
    queryKey: ["video-detail", videoId],
    enabled: !!videoId,
    queryFn: async () => {
      const { data, error } = await supabase.from("videos")
        .select("*, clients(name)")
        .eq("id", videoId ?? "").maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const { data: files } = useQuery({
    queryKey: ["video-files", videoId],
    enabled: !!videoId,
    queryFn: async () => {
      const { data, error } = await supabase.from("video_files").select("*").eq("video_id", videoId ?? "").order("created_at");
      if (error) throw error;
      return data ?? [];
    },
  });

  const [form, setForm] = useState({
    title: "", description: "", due_date: "",
    competence_month: "", editor_id: "", estimated_hours: "",
    priority: "media" as VideoPriority, status: "recebido" as VideoStatus,
    raw_files_link: "", final_file_link: "",
    block_reason: "", block_note: "",
  });

  useEffect(() => {
    if (!video) return;
    setForm({
      title: video.title ?? "", description: video.description ?? "",
      due_date: video.due_date ?? "", priority: video.priority, status: video.status,
      competence_month: video.competence_month?.slice(0, 7) ?? "",
      editor_id: video.editor_id ?? "", estimated_hours: video.estimated_hours?.toString() ?? "",
      raw_files_link: video.raw_files_link ?? "", final_file_link: video.final_file_link ?? "",
      block_reason: video.block_reason ?? "", block_note: video.block_note ?? "",
    });
  }, [video]);

  const save = useMutation({
    mutationFn: async () => {
      if (!videoId) throw new Error("Vídeo indisponível");
      if (form.estimated_hours && (!Number.isFinite(Number(form.estimated_hours)) || Number(form.estimated_hours) < 0)) throw new Error("Estimativa inválida");
      const { error } = await supabase.from("videos").update({
        title: form.title, description: form.description || null,
        due_date: form.due_date || null, priority: form.priority, status: form.status,
        competence_month: `${form.competence_month}-01`,
        editor_id: form.editor_id || null, estimated_hours: form.estimated_hours === "" ? null : Number(form.estimated_hours),
        raw_files_link: form.raw_files_link || null, final_file_link: form.final_file_link || null,
        block_reason: form.block_reason || null, block_note: form.block_reason ? (form.block_note || null) : null,
      }).eq("id", videoId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Salvo");
      qc.invalidateQueries({ queryKey: ["videos-workflow"] });
      qc.invalidateQueries({ queryKey: ["video-detail", videoId] });
      qc.invalidateQueries({ queryKey: ["video-history", videoId] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const addFile = useMutation({
    mutationFn: async ({ name, url }: { name: string; url: string }) => {
      if (!video?.workspace_id || !videoId) throw new Error("Vídeo indisponível");
      const { error } = await supabase.from("video_files").insert({ workspace_id: video.workspace_id, video_id: videoId, name, url });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["video-files", videoId] });
      toast.success("Arquivo linkado");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const removeFile = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("video_files").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["video-files", videoId] }),
    onError: (e: Error) => toast.error(e.message),
  });

  const [newLink, setNewLink] = useState({ name: "", url: "" });

  return (
    <Sheet open={!!videoId} onOpenChange={(v) => !v && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{video?.title ?? "Vídeo"}</SheetTitle>
          {video?.clients?.name && <p className="text-xs text-muted-foreground">{video.clients.name}</p>}
          {videoId && (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              {video?.client_id && (
                <Button asChild size="sm" variant="outline">
                  <Link
                    to="/clientes/$clientId"
                    params={{ clientId: video.client_id }}
                    search={{ tab: "relationship", video: video.id }}
                  >
                    <ExternalLink className="mr-1 h-3.5 w-3.5" />Portal e relacionamento
                  </Link>
                </Button>
              )}
              <DeleteAction
                table="videos"
                id={videoId}
                variant="button"
                label="Excluir vídeo"
                title={`Excluir "${video?.title ?? "vídeo"}"?`}
                description="O vídeo, seus links e arquivos serão removidos permanentemente."
                successMessage="Vídeo excluído"
                invalidate={[["videos-workflow"], ["videos-all"], ["dashboard"], ["clients"]]}
                onDeleted={onClose}
              />
            </div>
          )}
        </SheetHeader>





        {!video ? (
          <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : (
          <div className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label>Título</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Situação</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as VideoStatus })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ALL_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        <span className="inline-flex items-center gap-2">
                          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: STAGE_ACCENT[s] }} />
                          {STAGE_LABEL[s]}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Prioridade</Label>
                <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v as VideoPriority })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="baixa">Baixa</SelectItem>
                    <SelectItem value="media">Média</SelectItem>
                    <SelectItem value="alta">Alta</SelectItem>
                    <SelectItem value="urgente">Urgente</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Responsável</Label><Select value={form.editor_id || "none"} onValueChange={value => setForm({ ...form, editor_id: value === "none" ? "" : value })}><SelectTrigger aria-label="Responsável do vídeo"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Sem responsável</SelectItem>{team.map(person => { const l = load.get(person.id); return <SelectItem key={person.id} value={person.id}>{person.full_name ?? "Editor"}{l ? ` · ${l.active} ativos · ${l.hours}h` : " · livre"}</SelectItem>; })}</SelectContent></Select></div>
              {form.editor_id && form.due_date && (() => { const hours = loadRows.filter(r => r.editor_id === form.editor_id && r.due_date?.slice(0, 10) === form.due_date.slice(0, 10) && r.status !== "entregue" && r.status !== "aprovado").reduce((sum, r) => sum + Number(r.estimated_hours ?? 2), 0); return hours > 8 ? <p className="col-span-full text-xs text-destructive">Atenção: {team.find(p => p.id === form.editor_id)?.full_name ?? "Este editor"} já tem {hours}h de entregas neste dia (limite 8h).</p> : null; })()}
              <div className="space-y-1.5"><Label htmlFor="detail-estimate">Estimativa (horas)</Label><Input id="detail-estimate" type="number" min="0" step="0.25" value={form.estimated_hours} onChange={e => setForm({ ...form, estimated_hours: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Motivo de parada</Label><Select value={form.block_reason || "none"} onValueChange={value => setForm({ ...form, block_reason: value === "none" ? "" : value })}><SelectTrigger aria-label="Motivo de parada"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Não está parado</SelectItem>{BLOCK_REASONS.map(b => <SelectItem key={b.id} value={b.id}>{b.label}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-1.5"><Label htmlFor="detail-block-note">Nota</Label><Input id="detail-block-note" disabled={!form.block_reason} value={form.block_note} onChange={e => setForm({ ...form, block_note: e.target.value })} placeholder="Ex.: falta o áudio" /></div>
            </div>
            {(video?.revision_count ?? 0) > 0 && <p className="text-xs text-muted-foreground">Rodadas de revisão: <span className="font-semibold text-foreground">{video?.revision_count}</span> (versão atual v{(video?.revision_count ?? 0) + 1})</p>}
            <div className="space-y-1.5">
              <Label>Mês da leva</Label>
              <Input type="month" value={form.competence_month} onChange={(e) => setForm({ ...form, competence_month: e.target.value })} />
            </div>

            <div className="space-y-1.5">
              <Label>Prazo</Label>
              <Input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
            </div>

            <div className="space-y-1.5">
              <Label>Descrição</Label>
              <Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>

            <div className="grid gap-3">
              <div className="space-y-1.5">
                <Label>Link do material bruto</Label>
                <Input placeholder="https://drive.google.com/…" value={form.raw_files_link}
                  onChange={(e) => setForm({ ...form, raw_files_link: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Link da entrega final</Label>
                <Input placeholder="https://…" value={form.final_file_link}
                  onChange={(e) => setForm({ ...form, final_file_link: e.target.value })} />
              </div>
            </div>

            <Button onClick={() => save.mutate()} disabled={save.isPending} className="w-full">
              {save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Salvar
            </Button>

            {videoId && <VideoChecklist videoId={videoId} workspaceId={video.workspace_id ?? null} value={video.checklist} />}
            {videoId && <VideoHistory videoId={videoId} />}

            <div className="border-t border-border pt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Arquivos anexos</p>
              <div className="space-y-1.5">
                {(files ?? []).length === 0 && (
                  <p className="text-xs text-muted-foreground">Nenhum arquivo linkado.</p>
                )}
                {(files ?? []).map((f) => (
                  <div key={f.id} className="flex items-center gap-2 rounded-md border border-border px-2.5 py-1.5 text-xs">
                    <Link2 className="h-3.5 w-3.5 text-muted-foreground" />
                    <a href={f.url} target="_blank" rel="noreferrer" className="flex-1 truncate hover:text-primary">{f.name}</a>
                    <button onClick={() => removeFile.mutate(f.id)} className="text-muted-foreground hover:text-destructive" aria-label="Remover">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <Input placeholder="Nome" value={newLink.name} onChange={(e) => setNewLink({ ...newLink, name: e.target.value })} />
                <Input placeholder="URL" value={newLink.url} onChange={(e) => setNewLink({ ...newLink, url: e.target.value })} />
                <Button variant="outline" size="sm" disabled={!newLink.name || !newLink.url || addFile.isPending}
                  onClick={() => { addFile.mutate(newLink); setNewLink({ name: "", url: "" }); }}>
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function NewVideoDialog({ onClose, clients, defaultClientId, month }: { onClose: () => void; clients: { id: string; name: string }[]; defaultClientId?: string; month?: string }) {
  const suggestedDue = (() => {
    const now = new Date();
    const current = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    return month && month !== current ? `${month}-01` : "";
  })();
  const [form, setForm] = useState({ title: "", description: "", client_id: defaultClientId ?? "", priority: "media" as VideoPriority, status: "recebido" as VideoStatus, due_date: suggestedDue, checklist: [] as { label: string; done: boolean }[] });
  const [templateId, setTemplateId] = useState("");
  const [saving, setSaving] = useState(false);
  const qc = useQueryClient();
  const { data: me } = useCurrentUser();
  const { data: templates } = useQuery({
    queryKey: ["project-templates", me?.workspaceId], enabled: !!me?.workspaceId,
    queryFn: async () => {
      const { data, error } = await supabase.from("project_templates").select("id, name, default_status, default_priority, due_in_days, titles, checklist").eq("workspace_id", me?.workspaceId ?? "").order("name");
      if (error) throw error; return data ?? [];
    },
  });

  function applyTemplate(id: string) {
    setTemplateId(id);
    const template = templates?.find((item) => item.id === id);
    if (!template) return;
    const title = Array.isArray(template.titles) && template.titles.length ? String(template.titles[0]) : form.title;
    let due_date = form.due_date;
    if (template.due_in_days != null) { const date = new Date(); date.setDate(date.getDate() + Number(template.due_in_days)); due_date = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; }
    const checklist = Array.isArray(template.checklist) ? template.checklist.map((item: any) => ({ label: String(item?.label ?? item), done: false })) : [];
    setForm({ ...form, title, due_date, checklist, status: template.default_status as VideoStatus, priority: template.default_priority as VideoPriority });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.client_id) { toast.error("Selecione um cliente"); return; }
    if (!me?.workspaceId) { toast.error("Workspace não encontrado"); return; }
    setSaving(true);
    const { data: pkg } = await supabase.from("client_packages").select("id").eq("client_id", form.client_id).eq("status", "ativo").maybeSingle();
    const { error } = await supabase.from("videos").insert({
      workspace_id: me.workspaceId,
      title: form.title, description: form.description || null, client_id: form.client_id,
      priority: form.priority, status: form.status, due_date: form.due_date || null, package_id: pkg?.id ?? null, checklist: form.checklist,
      competence_month: `${month || form.due_date.slice(0, 7) || new Date().toISOString().slice(0, 7)}-01`,
    });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Vídeo criado");
    qc.invalidateQueries({ queryKey: ["videos-workflow"] });
    qc.invalidateQueries({ queryKey: ["dashboard"] });
    onClose();
  }

  return (
    <DialogContent>
      <DialogHeader><DialogTitle>Novo vídeo</DialogTitle></DialogHeader>
      <form onSubmit={submit} className="space-y-3">
        {(templates ?? []).length > 0 && <div className="space-y-1.5"><Label>Template de demanda</Label><Select value={templateId} onValueChange={applyTemplate}><SelectTrigger><SelectValue placeholder="Começar sem template" /></SelectTrigger><SelectContent>{templates?.map((template) => <SelectItem key={template.id} value={template.id}>{template.name}</SelectItem>)}</SelectContent></Select></div>}
        <div className="space-y-1.5"><Label>Título *</Label><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} autoFocus /></div>
        <div className="space-y-1.5"><Label>Cliente *</Label>
          <Select value={form.client_id} onValueChange={(v) => setForm({ ...form, client_id: v })}>
            <SelectTrigger><SelectValue placeholder="Selecione…" /></SelectTrigger>
            <SelectContent>{clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-1.5"><Label>Situação</Label><Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as VideoStatus })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{ALL_STATUSES.map((status) => <SelectItem key={status} value={status}>{STAGE_LABEL[status]}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1.5"><Label>Prioridade</Label>
            <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v as VideoPriority })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="baixa">Baixa</SelectItem><SelectItem value="media">Média</SelectItem>
                <SelectItem value="alta">Alta</SelectItem><SelectItem value="urgente">Urgente</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5"><Label>Prazo</Label><Input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></div>
        </div>
        <div className="space-y-1.5"><Label>Descrição</Label><Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        <DialogFooter><Button type="submit" disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Criar</Button></DialogFooter>
      </form>
    </DialogContent>
  );
}




export const _fmt = formatDate;

function GroupPopover({ onGroup }: { onGroup: (name: string | null, color: string | null) => void }) {
  const [name, setName] = useState("");
  const [color, setColor] = useState<string>("azul");
  return (
    <Popover>
      <PopoverTrigger asChild><Button size="sm" className="h-7 text-xs"><Layers className="mr-1 h-3.5 w-3.5" />Agrupar</Button></PopoverTrigger>
      <PopoverContent className="w-64 space-y-3" align="center">
        <div className="space-y-1"><Label htmlFor="group-name">Nome do grupo / subcliente</Label>
          <Input id="group-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Loja Centro" onKeyDown={(e) => { if (e.key === "Enter" && name.trim()) onGroup(name.trim(), color); }} /></div>
        <div className="flex flex-wrap gap-1.5">{TAG_COLORS.map((c) => (
          <button key={c.id} type="button" aria-label={c.label} onClick={() => setColor(c.id)} className={cn("h-6 w-6 rounded-full border-2 transition", color === c.id ? "border-foreground scale-110" : "border-transparent")} style={{ backgroundColor: c.value }} />
        ))}</div>
        <div className="flex gap-2">
          <Button size="sm" className="flex-1" disabled={!name.trim()} onClick={() => onGroup(name.trim(), color)}>Agrupar</Button>
          <Button size="sm" variant="outline" onClick={() => onGroup(null, null)}>Desagrupar</Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** Resumo do mês no mesmo formato do painel da página de vendas. */
function MonthStats({ videos, allVideos, ym, priceByClient }: { videos: VideoRow[]; allVideos: VideoRow[]; ym: string; priceByClient: Record<string, number> }) {
  const today = new Date().toISOString().slice(0, 10);
  const done = videos.filter((v) => v.status === "aprovado" || v.status === "entregue").length;
  const late = videos.filter((v) => v.due_date && v.due_date < today && v.status !== "aprovado" && v.status !== "entregue").length;
  const revenue = videos.reduce((sum, v) => sum + (priceByClient[v.client_id] ?? 0), 0);
  const pct = videos.length ? Math.round((done / videos.length) * 100) : 0;
  const stats = [
    { label: "Vídeos no mês", value: String(videos.length), note: null as string | null, tone: "text-success" },
    { label: "Concluídos", value: String(done), note: `${pct}%`, tone: "text-success" },
    { label: "Atrasados", value: String(late), note: late ? "atenção" : "em dia", tone: late ? "text-destructive" : "text-success" },
    { label: "Receita prevista", value: formatBRL(revenue), note: null, tone: "text-success" },
  ];
  return (
    <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
      {stats.map((s) => (
        <div key={s.label} className="rounded-xl border border-border/60 bg-landing-panel/70 p-3 backdrop-blur-xl">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{s.label}</p>
          <div className="mt-1 flex items-end justify-between gap-2">
            <p className="truncate font-display text-xl font-semibold">{s.value}</p>
            {s.note && <span className={cn("text-[10px] font-semibold", s.tone)}>{s.note}</span>}
          </div>
        </div>
      ))}
      <MonthlyBars className="col-span-2 md:col-span-4" points={buildMonthlySeries(allVideos, ym, 6, (id) => priceByClient[id] ?? 0)} title="Entregas por mês" />
    </div>
  );
}
