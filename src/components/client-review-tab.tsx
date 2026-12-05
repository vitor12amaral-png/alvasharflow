import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/use-current-user";
import { resolveFileUrl, isVideoFile } from "@/lib/portal-files";
import { VideoCommentsPanel, useVideoComments, formatTimestamp } from "@/components/video-comments";
import { STAGE_LABEL, type VideoStatus } from "@/lib/video-workflow";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Copy, ExternalLink, Film, Loader2, PlayCircle } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type ReviewVideo = { id: string; title: string; status: string; final_file_link: string | null };

/** Internal review workspace for one client: player, time-coded notes and approval. */
export function ClientReviewTab({ clientId, videos, portalToken }: { clientId: string; videos: ReviewVideo[]; portalToken: string | null }) {
  const reviewable = videos.filter((v) => v.status !== "entregue");
  const list = reviewable.length ? reviewable : videos;
  const [selectedId, setSelectedId] = useState<string | null>(list[0]?.id ?? null);
  const video = list.find((v) => v.id === selectedId) ?? list[0] ?? null;
  const { data: me } = useCurrentUser();
  const qc = useQueryClient();
  const player = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [approving, setApproving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const files = useQuery({
    queryKey: ["review-files", video?.id],
    enabled: !!video,
    queryFn: async () => {
      if (!video) return [];
      const { data, error } = await supabase.from("video_files").select("name, url, file_type").eq("video_id", video.id).order("created_at", { ascending: false }).limit(20);
      if (error) throw error;
      return data ?? [];
    },
  });
  const comments = useVideoComments(video?.id);
  useEffect(() => {
    let cancelled = false;
    const file = files.data?.find((f) => isVideoFile(f.name, f.file_type));
    const raw = file?.url ?? (video?.final_file_link && /\.(mp4|mov|webm|m4v)(\?|$)/i.test(video.final_file_link) ? video.final_file_link : null);
    setSrc(null);
    if (!raw) return;
    void (portalToken ? resolveFileUrl(raw, portalToken) : Promise.resolve(raw.startsWith("storage:") ? null : raw)).then((url) => { if (!cancelled) setSrc(url); });
    return () => { cancelled = true; };
  }, [files.data, video?.final_file_link, portalToken]);

  const portalUrl = portalToken && typeof window !== "undefined" ? `${window.location.origin}/portal/${portalToken}` : null;
  async function generatePortal() {
    if (!me?.workspaceId) return;
    setGenerating(true);
    try {
      const token = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
      const { error } = await supabase.from("client_portal_tokens").insert({ workspace_id: me.workspaceId, client_id: clientId, created_by: me.id, token });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["client", clientId] });
      toast.success("Link de aprovação criado");
    } catch { toast.error("Não foi possível criar o link"); } finally { setGenerating(false); }
  }
  async function approve() {
    if (!video) return;
    setApproving(true);
    const { error } = await supabase.from("videos").update({ status: "aprovado" }).eq("id", video.id);
    setApproving(false);
    if (error) return toast.error(error.message);
    toast.success("Vídeo aprovado");
    void qc.invalidateQueries();
  }
  if (!video) return <div className="rounded-lg border border-dashed border-border p-10 text-center text-sm text-muted-foreground">Nenhum vídeo para revisar.</div>;
  return <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)_320px]">
    <div className="min-w-0 space-y-1.5">
      <p className="mb-2 text-xs font-semibold text-muted-foreground">Vídeos ({list.length})</p>
      {list.map((v) => <button key={v.id} type="button" onClick={() => setSelectedId(v.id)} className={cn("flex w-full items-center gap-2 rounded-md border px-3 py-2 text-left text-xs", v.id === video.id ? "border-primary/60 bg-primary/10" : "border-border hover:bg-muted/30")}>
        <Film className="h-3.5 w-3.5 shrink-0 text-primary" /><span className="min-w-0 flex-1 truncate">{v.title}</span>
      </button>)}
    </div>
    <div className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="min-w-0 flex-1 truncate font-display text-base font-semibold">{video.title}</p>
        <Badge variant="outline">{STAGE_LABEL[video.status as VideoStatus] ?? video.status}</Badge>
        <Button size="sm" onClick={approve} disabled={approving || video.status === "aprovado" || video.status === "entregue"}>{approving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}Aprovar</Button>
      </div>
      <div className="overflow-hidden rounded-lg border border-border bg-background">
        {src ? <video ref={player} src={src} controls playsInline preload="metadata" className="aspect-video w-full" /> : <div className="flex aspect-video flex-col items-center justify-center gap-2 p-6 text-center text-sm text-muted-foreground"><PlayCircle className="h-8 w-8" />Envie o arquivo do vídeo ou adicione o link direto do arquivo final para assistir aqui.{!portalToken && <span className="text-xs">Arquivos enviados pelo cliente aparecem quando o link do portal está ativo.</span>}</div>}
      </div>
      {(comments.data ?? []).some((c) => c.timestamp_seconds !== null) && <div className="flex flex-wrap gap-1.5">
        {(comments.data ?? []).filter((c) => c.timestamp_seconds !== null && !c.resolved).map((c) => <button key={c.id} type="button" className="rounded bg-primary/15 px-2 py-1 font-mono text-[11px] text-primary" title={c.body} onClick={() => { if (player.current && c.timestamp_seconds !== null) { player.current.currentTime = c.timestamp_seconds; void player.current.play(); } }}>{formatTimestamp(c.timestamp_seconds ?? 0)}</button>)}
      </div>}
      <div className="flex flex-wrap gap-2">
        {portalUrl ? <>
          <Button size="sm" variant="outline" onClick={() => { void navigator.clipboard.writeText(portalUrl); toast.success("Link de aprovação copiado"); }}><Copy className="h-4 w-4" />Copiar link para o cliente</Button>
          <Button size="sm" variant="ghost" asChild><a href={portalUrl} target="_blank" rel="noopener noreferrer">Ver como cliente<ExternalLink className="h-3.5 w-3.5" /></a></Button>
        </> : <Button size="sm" variant="outline" disabled={generating} onClick={generatePortal}>{generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Copy className="h-4 w-4" />}Criar link de aprovação</Button>}
        <Button size="sm" variant="ghost" asChild><Link to="/workflow" search={{ video: video.id }}>Abrir no workflow</Link></Button>
      </div>
    </div>
    <div className="min-w-0">{me?.workspaceId && <VideoCommentsPanel key={video.id} videoId={video.id} workspaceId={me.workspaceId} authorName={me.fullName ?? "Equipe"} currentTime={() => player.current?.currentTime ?? 0} onSeek={(seconds) => { if (player.current) { player.current.currentTime = seconds; player.current.pause(); } }} />}</div>
  </div>;
}