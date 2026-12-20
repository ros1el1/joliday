import { createClient } from "@supabase/supabase-js";
const url = import.meta.env.VITE_SUPABASE_URL || window.jolidayConfig?.url;
const key =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  window.jolidayConfig?.publishableKey;
if (Boolean(url) !== Boolean(key) || !window.jolidayConfig) {
  document.getElementById("root").textContent =
    "Joliday settings unavailable. Please reload or contact the organizer.";
  throw Error("Incomplete Joliday configuration");
}
export const cloud = url && key ? createClient(url, key) : null;
export async function rpc(action, payload = {}) {
  const { data, error } = await cloud.rpc("joliday", { action, payload });
  if (error) throw error;
  return data;
}

export async function authProviders() {
  const response = await fetch(url + "/auth/v1/settings", {
    headers: { apikey: key },
  });
  if (!response.ok) throw Error("Settings unavailable");
  const settings = await response.json();
  return {
    ...settings.external,
    autoConfirmPhone: settings.phone_autoconfirm === true,
  };
}
