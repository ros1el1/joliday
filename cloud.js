import { createClient } from "@supabase/supabase-js";
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = import.meta.env;
export const cloud = url && key ? createClient(url, key) : null;
export async function rpc(action, payload = {}) {
  const { data, error } = await cloud.rpc("joliday", { action, payload });
  if (error) throw error;
  return data;
}
