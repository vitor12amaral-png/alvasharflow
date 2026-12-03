import type { CopilotBrain } from "./copilot-model";

async function encryptionKey() {
  const secret = process.env["AI_CONNECTION_ENCRYPTION_KEY"];
  if (!secret) throw new Error("Conexão segura indisponível. Tente novamente mais tarde.");
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  return crypto.subtle.importKey("raw", hash, "AES-GCM", false, ["encrypt", "decrypt"]);
}
export async function encryptProviderKey(value: string, owner: string, provider: CopilotBrain) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const bytes = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: new TextEncoder().encode(`${owner}:${provider}`) }, await encryptionKey(), new TextEncoder().encode(value));
  return `${btoa(String.fromCharCode(...iv))}.${btoa(String.fromCharCode(...new Uint8Array(bytes)))}`;
}
export async function readProviderKey(userId: string, provider: CopilotBrain) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("personal_ai_connections").select("encrypted_key").eq("user_id", userId).eq("provider", provider).maybeSingle();
  if (error) throw new Error("Não foi possível ler sua conexão de IA.");
  if (!data) return null;
  const [iv, cipher] = data.encrypted_key.split(".");
  if (!iv || !cipher) throw new Error("Reconecte sua conta de IA.");
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: Uint8Array.from(atob(iv), c => c.charCodeAt(0)), additionalData: new TextEncoder().encode(`${userId}:${provider}`) }, await encryptionKey(), Uint8Array.from(atob(cipher), c => c.charCodeAt(0)));
  return new TextDecoder().decode(plain);
}