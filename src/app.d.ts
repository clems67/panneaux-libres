import type { SupabaseClient, User } from '@supabase/supabase-js'

import type { Database } from './database.types'

// See https://kit.svelte.dev/docs/types#app
// for information about these interfaces
declare global {
  namespace App {
    // interface Error {}
    interface Locals {
      supabase: SupabaseClient<Database>
      /** Verified user, set by `withAuth` only. */
      user: User
    }
    // interface PageState {}
    // interface Platform {}
  }
}

export {}