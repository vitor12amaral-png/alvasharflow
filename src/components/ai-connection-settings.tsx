import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { connectionStatus, saveConnection, disconnectProvider } from "@/lib/ai-connections.functions";
import { usePreferences } from "@/hooks/use-preferences";
import type { CopilotBrain } from "@/lib/copilot-model";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Link2, Unplug, ExternalLink } from "lucide-react";
import { toast } from "sonner";

export function AiConnectionSettings() {
  const statusFn = useServerFn(connectionStatus);
  const save = useServerFn(saveConnection);
  const disconnect = useServerFn(disconnectProvider);
  const qc = useQueryClient();
  const { data, error } = useQuery({ queryKey: ["ai-connections"], queryFn: () => statusFn({}) });
  const [provider, setProvider] = useState<CopilotBrain>("claude");
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const { prefs, update } = usePreferences();
  return <section className="space-y-4 border-y border-border py-6">
    <h3 className="flex items-center gap-2 font-display text-lg font-semibold"><Link2 className="h-5 w-5 text-primary" />Conectar minha conta de IA</h3>
    <p className="text-sm text-muted-foreground">Opcional. Sem chave própria, o copiloto usa a IA integrada e créditos de IA. Com chave, a cobrança é feita pela OpenAI ou Anthropic; assinaturas ChatGPT e Claude não incluem uso da API.</p>
    {error && <p role="alert" className="text-sm text-destructive">Não foi possível consultar as conexões.</p>}
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2"><Label htmlFor="own-provider">Provedor</Label><select id="own-provider" className="h-10 w-full px-3" value={provider} onChange={e => setProvider(e.target.value === "gpt" ? "gpt" : "claude")}><option value="claude">Claude · Anthropic</option><option value="gpt">ChatGPT · OpenAI</option></select></div>
      <div className="space-y-2"><Label htmlFor="provider-key">Chave de API</Label><Input id="provider-key" type="password" autoComplete="off" value={key} onChange={e => setKey(e.target.value)} placeholder="Cole sua chave privada" /></div>
    </div>
    <div className="flex flex-wrap items-center gap-3">
      <Button disabled={busy || !key.trim()} onClick={async () => { setBusy(true); try { await save({ data: { provider, key } }); setKey(""); await qc.invalidateQueries({ queryKey: ["ai-connections"] }); toast.success("Conta conectada com segurança"); } catch(e) { toast.error(e instanceof Error ? e.message : "Falha na conexão"); } finally { setBusy(false); } }}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />}Conectar</Button>
      <span className="text-xs text-muted-foreground">{data?.[provider] ? "Conectado · chave protegida" : "Sem conexão própria"}</span>
      {data?.[provider] && <Button variant="ghost" size="sm" disabled={busy} onClick={async () => { setBusy(true); try { await disconnect({ data: { provider } }); await qc.invalidateQueries({ queryKey: ["ai-connections"] }); toast.success("Desconectado"); } catch { toast.error("Falha ao desconectar"); } finally { setBusy(false); } }}><Unplug className="h-4 w-4" />Desconectar</Button>}
      <a className="inline-flex items-center gap-1 text-xs text-primary" href={provider === "gpt" ? "https://platform.openai.com/api-keys" : "https://console.anthropic.com/settings/keys"} target="_blank" rel="noopener noreferrer">Obter chave<ExternalLink className="h-3 w-3" /></a>
    </div>
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2"><Label htmlFor="voice-provider">Voz das respostas</Label><select id="voice-provider" className="h-10 w-full px-3" value={prefs.voiceProvider} onChange={e => update({ voiceProvider: e.target.value === "openai" ? "openai" : "device" })}><option value="device">Voz do aparelho · gratuita</option><option value="openai" disabled={!data?.gpt}>OpenAI · requer chave e cobrança de áudio</option></select></div>
      {prefs.voiceProvider === "openai" && <div className="space-y-2"><Label htmlFor="openai-voice">Voz OpenAI</Label><select id="openai-voice" className="h-10 w-full px-3" value={prefs.openaiVoice} onChange={e => update({ openaiVoice: e.target.value })}>{["nova", "alloy", "echo", "shimmer", "onyx", "fable"].map(v => <option key={v} value={v}>{v}</option>)}</select></div>}
    </div>
    <p className="text-xs text-muted-foreground">A voz OpenAI também pode responder quando o cérebro escolhido é Claude. Não é a mesma experiência de voz do aplicativo ChatGPT.</p>
  </section>;
}