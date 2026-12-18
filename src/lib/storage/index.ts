import { localStorageProvider } from '@/lib/storage/localStore';
import { supabaseStorageProvider } from '@/lib/storage/supabaseStore';
import type { StorageProvider } from '@/lib/storage/types';
import {
  isSupabaseConfigured,
  setSupabaseRuntimeConfig,
  type SupabaseRuntimeConfig,
} from '@/lib/supabase/client';

export function getStorageProvider(config?: Partial<SupabaseRuntimeConfig>): StorageProvider {
  if (config) {
    setSupabaseRuntimeConfig(config);
  }
  return isSupabaseConfigured(config) ? supabaseStorageProvider : localStorageProvider;
}

export type { AuthSessionResult, StorageProvider } from '@/lib/storage/types';
