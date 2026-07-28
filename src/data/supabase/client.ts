import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'

export interface SupabaseEnv {
  url: string
  publishableKey: string
}

export function readSupabaseEnv(): SupabaseEnv | null {
  const url: unknown = import.meta.env.VITE_SUPABASE_URL
  const publishableKey: unknown = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (typeof url !== 'string' || url === '') return null
  if (typeof publishableKey !== 'string' || publishableKey === '') return null
  return { url, publishableKey }
}

export function createSupabaseBrowserClient(env: SupabaseEnv): SupabaseClient {
  return createClient(env.url, env.publishableKey)
}

/**
 * Client for the anonymous read path (share links). It keeps no session, so it
 * never refreshes a token and never contends for the auth lock the signed-in
 * client holds. Sharing a client with the owner's session meant a visitor who
 * happened to be signed in elsewhere in the same browser could stall before the
 * request was even sent. The distinct storageKey keeps the two apart entirely.
 */
export function createSupabaseAnonClient(env: SupabaseEnv): SupabaseClient {
  return createClient(env.url, env.publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storageKey: 'docket-share-anon',
    },
  })
}
