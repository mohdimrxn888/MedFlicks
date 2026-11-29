import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null

/** Local, browser-only sample data — used only by `npm run dev` without Supabase keys. */
export const isDemo = !supabase && import.meta.env.DEV

/** Production build without keys: show a configuration screen instead of the app. */
export const isMisconfigured = !supabase && !import.meta.env.DEV
