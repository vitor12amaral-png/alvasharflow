import { useState, useEffect, useRef, useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useQueryClient } from "@tanstack/react-query";
import { VoiceOrb } from "@/components/voice-orb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Loader2, Check, Mic, Volume2, VolumeX, X, Settings, Sparkles, Square } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getBrain, setBrain, type CopilotBrain } from "@/lib/copilot-model";
import { useVoice } from "@/hooks/use-voice";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useDock } from "@/lib/dock";

export function CopilotButton() {
  const [input, setInput] = useState("");
  const [hidden, setHidden] = useState(false);
  const [showReply, setShowReply] = useState(false);
  const [brain, setLocalBrain] = useState<CopilotBrain>("gpt");
  const { showLauncher } = useDock();
  const { data: user } = useCurrentUser();
  const qc = useQueryClient();
  const spoken = useRef({ id: "", offset: 0 });
  const transport = useMemo(() => new DefaultChatTransport({ api: "/api/copilot", headers: async () => {
    const { data } = await supabase.auth.getSession();
    return { "X-Copilot-Brain": getBrain(), ...(data.session?.access_token ? { Authorization: `Bearer ${data.session.access_token}` } : {}) };
  } }), []);
  const { messages, sendMessage, status, error, setMessages, stop } = useChat({ transport, experimental_throttle: 50, onFinish: ({ message }) => {
    if (message.parts.some(p => p.type.startsWith("tool-"))) void qc.invalidateQueries();
  } });
  const busy = status === "submitted" || status === "streaming";
  const voice = useVoice({ onTranscript: (text, final) => {
    setInput(text);
    if (final && text && !busy) { setShowReply(true); void sendMessage({ text }); setInput(""); }
  } });
  useEffect(() => {
    setLocalBrain(getBrain());
    setHidden(localStorage.getItem("copilot-orb-hidden") === "1");
    const update = () => setLocalBrain(getBrain());
    window.addEventListener("copilot-brain", update);
    return () => window.removeEventListener("copilot-brain", update);
  }, []);
  // Persist only completed messages, never write the growing stream on every token.
  useEffect(() => {
    if (!user?.id || busy || messages.length === 0) return;
    localStorage.setItem(`af-copilot-${user.id}`, JSON.stringify(messages.slice(-30)));
  }, [messages, busy, user?.id]);
  useEffect(() => {
    if (!user?.id) return;
    try { const raw = localStorage.getItem(`af-copilot-${user.id}`); if (raw) setMessages(JSON.parse(raw)); } catch { /* damaged history */ }
  }, [user?.id, setMessages]);
  const last = messages.filter(m => m.role === "assistant").at(-1);
  const text = last?.parts.filter(p => p.type === "text").map(p => p.type === "text" ? p.text : "").join(" ") ?? "";
  useEffect(() => {
    if (!showReply || !last || !voice.voiceEnabled) return;
    if (spoken.current.id !== last.id) spoken.current = { id: last.id, offset: 0 };
    const pending = text.slice(spoken.current.offset);
    const end = busy ? Math.max(pending.lastIndexOf(". "), pending.lastIndexOf("! "), pending.lastIndexOf("? ")) + 1 : pending.length;
    if (end > 0) { voice.speak(pending.slice(0, end)); spoken.current.offset += end; }
  }, [text, busy, showReply, last?.id, voice.speak, voice.voiceEnabled]);
  const hide = () => { setHidden(true); localStorage.setItem("copilot-orb-hidden", "1"); };
  if (!showLauncher) return null;
  if (hidden) return <Button className="fixed bottom-20 left-1/2 z-40 -translate-x-1/2 lg:bottom-4" variant="outline" size="sm" onClick={() => { setHidden(false); localStorage.setItem("copilot-orb-hidden", "0"); }}><Sparkles className="h-4 w-4" />Copiloto</Button>;
  return <div data-tour="copilot" className="fixed bottom-20 left-1/2 z-40 w-[calc(100%-1.5rem)] max-w-2xl -translate-x-1/2 space-y-2 lg:bottom-4">
    {showReply && (text || busy || error || voice.error) && <div role="status" className="max-h-48 overflow-y-auto rounded-lg border border-border bg-popover px-4 py-3 shadow-[var(--floating-shadow)]">
      <div className="flex items-start gap-3"><p className="min-w-0 flex-1 whitespace-pre-wrap text-sm">{error ? "Não consegui executar. Confira sua conexão ou os créditos de IA e tente novamente." : voice.error ?? (text || "Executando…")}</p><Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" aria-label="Fechar resposta" onClick={() => setShowReply(false)}><X className="h-3.5 w-3.5" /></Button></div>
      {busy && <Loader2 className="mt-2 h-4 w-4 animate-spin text-primary" />}
    </div>}
    <form className="flex min-w-0 items-center gap-1 rounded-lg border border-border bg-popover p-2 shadow-[var(--floating-shadow)]" onSubmit={e => { e.preventDefault(); if (!input.trim() || busy) return; voice.unlockAudio(); setShowReply(true); void sendMessage({ text: input.trim() }); setInput(""); }}>
      <Button type="button" variant="ghost" size="icon" className="h-10 w-10 shrink-0" disabled={busy || voice.state === "transcribing"} aria-label={voice.listening ? "Confirmar fala" : "Falar com o copiloto"} title={voice.listening ? "Confirmar fala" : "Falar"} onClick={() => { setShowReply(true); if (voice.listening) voice.stop(); else if (voice.state === "speaking") voice.stopSpeaking(); else void voice.start(); }}>
        <VoiceOrb state={busy ? "thinking" : voice.state} levelRef={voice.levelRef} size={32} />
      </Button>
      {voice.listening ? <div className="flex min-w-0 flex-1 items-center gap-2"><span className="min-w-0 flex-1 text-xs text-muted-foreground">Ouvindo…</span><Button type="button" size="sm" variant="ghost" onClick={voice.cancel} aria-label="Cancelar fala"><X className="h-4 w-4" /></Button><Button type="button" size="sm" onClick={voice.stop}><Check className="h-4 w-4" />Enviar</Button></div> : <Input aria-label="Comando do copiloto" className="min-w-0 flex-1 border-0 bg-transparent shadow-none" value={input} onChange={e => setInput(e.target.value)} placeholder="O que você precisa fazer?" disabled={busy} />}
      <select disabled={busy} aria-label="Inteligência do copiloto" title="Escolher IA" value={brain} className="h-8 max-w-24 shrink-0 px-2 text-[11px]" onChange={e => { const next = e.target.value === "claude" ? "claude" : "gpt"; setBrain(next); setLocalBrain(next); }}><option value="gpt">ChatGPT</option><option value="claude">Claude</option></select>
      <Button type="button" variant="ghost" size="icon" className="hidden h-8 w-8 shrink-0 sm:flex" aria-label={voice.voiceEnabled ? "Silenciar voz" : "Ativar voz"} title="Respostas por voz" onClick={() => voice.setVoiceEnabled(!voice.voiceEnabled)}>{voice.voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}</Button>
      <Button asChild variant="ghost" size="icon" className="h-8 w-8 shrink-0" title="Conectar Claude ou OpenAI" aria-label="Conectar Claude ou OpenAI"><Link to="/configuracoes" search={{ tab: "copilot" }}><Settings className="h-4 w-4" /></Link></Button>
      {busy ? <Button type="button" size="icon" className="h-8 w-8 shrink-0" aria-label="Parar resposta" onClick={() => { void stop(); voice.stopSpeaking(); }}><Square className="h-3.5 w-3.5" /></Button> : !voice.listening && <Button type="submit" size="icon" className="h-8 w-8 shrink-0" disabled={!input.trim()} aria-label="Enviar comando"><Send className="h-4 w-4" /></Button>}
      <Button type="button" variant="ghost" size="icon" className="hidden h-8 w-8 shrink-0 sm:flex" aria-label="Ocultar copiloto" title="Ocultar" onClick={hide}><X className="h-3.5 w-3.5" /></Button>
    </form>
  </div>;
}
