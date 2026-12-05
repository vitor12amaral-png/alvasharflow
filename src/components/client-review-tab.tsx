import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/use-current-user";
import { resolveFileUrl, isVideoFile, uploadPortalFile } from "@/lib/portal-files";
import { VideoCommentsPanel, useVideoComments, formatTimestamp } from "@/components/video-comments";
import { STAGE_LABEL, type VideoStatus } from "@/lib/video-workflow";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Copy, ExternalLink, Film, Loader2, PlayCircle, Upload } from "lucide-react";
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
  const fileInput = useRef<HTMLInputElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [loadingSource, setLoadingSource] = useState(false);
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
    setLoadingSource(!!raw);
    if (!raw) return;
    void (portalToken ? resolveFileUrl(raw, portalToken) : Promise.resolve(raw.startsWith("storage:") ? null : raw)).then((url) => { if (!cancelled) { setSrc(url); setLoadingSource(false); } });
    return () => { cancelled = true; };
  }, [files.data, video?.final_file_link, portalToken]);

  const portalUrl = portalToken && typeof window !== "undefined" ? `${window.location.origin}/portal/${portalToken}` : null;
  async function generatePortal() {
    if (!me?.workspaceId) return null;
    setGenerating(true);
    try {
      const token = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
      const { error } = await supabase.from("client_portal_tokens").insert({ workspace_id: me.workspaceId, client_id: clientId, created_by: me.id, token });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["client", clientId] });
      toast.success("Link de aprovação criado");
      return token;
    } catch { toast.error("Não foi possível criar o link"); return null; } finally { setGenerating(false); }
  }
  async function upload(file: File) {
    if (!video || !isVideoFile(file.name, file.type)) return toast.error("Escolha um arquivo de vídeo.");
    if (file.size > 500 * 1024 * 1024) return toast.error("Arquivo muito grande (máx. 500 MB).");
    setUploading(true);
    try {
      const token = portalToken ?? await generatePortal();
      if (!token) throw new Error("Não foi possível iniciar o envio.");
      const uploaded = await uploadPortalFile(file, token, video.id);
      const { error } = await supabase.rpc("portal_add_file", { _token: token, _video_id: video.id, _name: uploaded.name, _url: uploaded.url, _file_type: uploaded.type ?? "", _size: uploaded.size });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["review-files", video.id] });
      toast.success("Vídeo enviado para revisão");
    } catch(e) { toast.error(e instanceof Error ? e.message : "Falha no envio"); }
    finally { setUploading(false); }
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
    <div className="max-h-60 min-w-0 space-y-1.5 overflow-y-auto lg:max-h-[640px]">
      <p className="mb-2 text-xs font-semibold text-muted-foreground">Vídeos ({list.length})</p>
      {list.map((v) => <Button key={v.id} type="button" variant="ghost" onClick={() => setSelectedId(v.id)} className={cn("flex w-full justify-start gap-2 rounded-md border px-3 py-2 text-left text-xs", v.id === video.id ? "border-primary/60 bg-primary/10" : "border-border hover:bg-muted/30")}>
        <Film className="h-3.5 w-3.5 shrink-0 text-primary" /><span className="min-w-0 flex-1 truncate">{v.title}</span>
      </Button>)}
    </div>
    <div className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="min-w-0 flex-1 truncate font-display text-base font-semibold">{video.title}</p>
        <Badge variant="outline">{STAGE_LABEL[video.status as VideoStatus] ?? video.status}</Badge>
        <Button size="sm" onClick={approve} disabled={approving || video.status === "aprovado" || video.status === "entregue"}>{approving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}Aprovar</Button>
      </div>
      <div className="overflow-hidden rounded-lg border border-border bg-background">
        {loadingSource || files.isLoading ? <div className="flex aspect-video items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div> : src ? <video ref={player} src={src} controls playsInline preload="metadata" className="aspect-video w-full" /> : <div className="flex aspect-video flex-col items-center justify-center gap-2 p-6 text-center text-sm text-muted-foreground"><PlayCircle className="h-8 w-8" />Sem arquivo de vídeo</div>}
      </div>
      {(comments.data ?? []).some((c) => c.timestamp_seconds !== null) && <div className="flex flex-wrap gap-1.5">
        {(comments.data ?? []).filter((c) => c.timestamp_seconds !== null && !c.resolved).map((c) => <button key={c.id} type="button" className="rounded bg-primary/15 px-2 py-1 font-mono text-[11px] text-primary" title={c.body} onClick={() => { if (player.current && c.timestamp_seconds !== null) { player.current.currentTime = c.timestamp_seconds; void player.current.play(); } }}>{formatTimestamp(c.timestamp_seconds ?? 0)}</button>)}
      </div>}
      <div className="flex flex-wrap gap-2">
        <input ref={fileInput} className="hidden" type="file" accept="video/*,.mp4,.webm,.mov,.m4v" onChange={e => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void upload(file); }} />
        <Button size="sm" variant="outline" disabled={uploading || generating} onClick={() => fileInput.current?.click()}>{uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}Enviar vídeo</Button>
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