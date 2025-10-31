// /api/leaderboard.ts
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createClient } from '@supabase/supabase-js'

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  try {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } }
    )
    const { data, error } = await supabase
      .from('scores')
      .select('fid,username,pfp_url,score')
      .order('score', { ascending: false })
      .limit(20)

    if (error) return res.status(500).json({ error: error.message })
    res.json(data || [])
  } catch (e: any) {
    res.status(500).json({ error: e?.message || 'server error' })
  }
}
