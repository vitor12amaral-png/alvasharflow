import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

export const Route = createFileRoute("/api/voice-openai")({
  server: { handlers: { POST: async ({ request }) => {
    const token = request.headers.get("Authorization")?.replace(/^Bearer /, "");
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!token || !url || !key) return new Response("Unauthorized", { status: 401 });
    const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await client.auth.getUser(token);
    if (error || !data.user) return new Response("Unauthorized", { status: 401 });
    const parsed = z.object({ text: z.string().min(1).max(4000), voice: z.enum(["nova", "alloy", "echo", "shimmer", "onyx", "fable"]).default("nova") }).safeParse(await request.json());
    if (!parsed.success) return new Response("Invalid input", { status: 400 });
    const { readProviderKey } = await import("@/lib/ai-connections.server");
    const ownKey = await readProviderKey(data.user.id, "gpt");
    if (!ownKey) return new Response("Conecte sua chave OpenAI", { status: 403 });
    const audio = await fetch("https://api.openai.com/v1/audio/speech", { method: "POST", headers: { Authorization: `Bearer ${ownKey}`, "Content-Type": "application/json" }, body: JSON.stringify({ model: "tts-1", input: parsed.data.text, voice: parsed.data.voice, response_format: "pcm" }) });
    if (!audio.ok) return new Response("A voz OpenAI está indisponível", { status: audio.status });
    return new Response(audio.body, { headers: { "Content-Type": "audio/pcm", "Cache-Control": "no-store" } });
  } } },
});