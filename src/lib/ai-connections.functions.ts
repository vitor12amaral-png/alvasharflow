import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

export const connectionStatus = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("personal_ai_connections").select("provider").eq("user_id", context.userId);
  if (error) throw new Error("Não foi possível consultar suas conexões.");
  return { gpt: data?.some(r => r.provider === "gpt") ?? false, claude: data?.some(r => r.provider === "claude") ?? false };
});

export const saveConnection = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(z.object({ provider: z.enum(["gpt", "claude"]), key: z.string().trim().min(20).max(500) })).handler(async ({ data, context }) => {
  const response = await fetch(data.provider === "gpt" ? "https://api.openai.com/v1/models" : "https://api.anthropic.com/v1/models", { headers: data.provider === "gpt" ? { Authorization: `Bearer ${data.key}` } : { "x-api-key": data.key, "anthropic-version": "2023-06-01" } });
  if (!response.ok) throw new Error(response.status === 401 ? "Chave inválida. Confira na sua conta do provedor." : "O provedor não validou a conexão. Confira suas permissões.");
  const { encryptProviderKey } = await import("./ai-connections.server");
  const encrypted_key = await encryptProviderKey(data.key, context.userId, data.provider);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.from("personal_ai_connections").upsert({ user_id: context.userId, provider: data.provider, encrypted_key, updated_at: new Date().toISOString() });
  if (error) throw new Error("Não foi possível salvar a conexão.");
  return { connected: true };
});

export const disconnectProvider = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(z.object({ provider: z.enum(["gpt", "claude"]) })).handler(async ({ data, context }) => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.from("personal_ai_connections").delete().eq("user_id", context.userId).eq("provider", data.provider);
  if (error) throw new Error("Não foi possível desconectar.");
  return { disconnected: true };
});