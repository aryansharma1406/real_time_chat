import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

export const supabase = createClient()

// Helper function to generate conversation ID
export function getConversationId(userId1: string, userId2: string): string {
  return [userId1, userId2].sort().join('_')
}