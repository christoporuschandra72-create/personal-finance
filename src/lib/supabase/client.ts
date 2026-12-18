import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface SupabaseRuntimeConfig {
  url: string;
  anonKey: string;
}

function cleanEnvValue(raw?: string): string {
  if (!raw) return '';
  return raw.trim().replace(/^["']|["']$/g, '');
}

const buildTimeUrl = cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_URL);
const buildTimeKey = cleanEnvValue(
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
);

let runtimeConfig: SupabaseRuntimeConfig = {
  url: buildTimeUrl,
  anonKey: buildTimeKey,
};

let cachedClient: SupabaseClient | null = null;
let cachedSignature = '';

export function setSupabaseRuntimeConfig(config?: Partial<SupabaseRuntimeConfig>): void {
  if (!config) return;
  const nextUrl = cleanEnvValue(config.url) || buildTimeUrl;
  const nextKey = cleanEnvValue(config.anonKey) || buildTimeKey;

  if (nextUrl !== runtimeConfig.url || nextKey !== runtimeConfig.anonKey) {
    runtimeConfig = { url: nextUrl, anonKey: nextKey };
    cachedClient = null;
    cachedSignature = '';
  }
}

export function isSupabaseConfigured(config?: Partial<SupabaseRuntimeConfig>): boolean {
  const url = cleanEnvValue(config?.url) || runtimeConfig.url || buildTimeUrl;
  const key = cleanEnvValue(config?.anonKey) || runtimeConfig.anonKey || buildTimeKey;

  if (!url || !key) return false;
  if (url.includes('your-project-id') || key.includes('your-supabase-anon-key')) {
    return false;
  }
  return url.startsWith('http://') || url.startsWith('https://');
}

export function getSupabaseClient(): SupabaseClient | null {
  const url = runtimeConfig.url || buildTimeUrl;
  const key = runtimeConfig.anonKey || buildTimeKey;

  if (!isSupabaseConfigured({ url, anonKey: key })) return null;

  const sig = `${url}|${key}`;
  if (!cachedClient || cachedSignature !== sig) {
    cachedClient = createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
    cachedSignature = sig;
  }
  return cachedClient;
}
