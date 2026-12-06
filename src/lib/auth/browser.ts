"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseConfig } from "./config";

let client: SupabaseClient | null = null;

/** Cookie-based Supabase client for the browser, or null when auth is off. */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  const cfg = supabaseConfig();
  if (!cfg) return null;
  client ??= createBrowserClient(cfg.url, cfg.anonKey);
  return client;
}
