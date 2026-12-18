import { localStorageProvider } from '@/lib/storage/localStore';
import { supabaseStorageProvider } from '@/lib/storage/supabaseStore';
import type { StorageProvider } from '@/lib/storage/types';
import { isSupabaseConfigured } from '@/lib/supabase/client';

export function getStorageProvider(): StorageProvider {
  return isSupabaseConfigured() ? supabaseStorageProvider : localStorageProvider;
}

export type { AuthSessionResult, StorageProvider } from '@/lib/storage/types';
