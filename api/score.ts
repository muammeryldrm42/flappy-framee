// /api/score.ts
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createClient } from '@supabase/supabase-js'
import { verify } from '@farcaster/quick-auth'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' })
  try {
    const auth = req.headers.authorization || ''
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : ''
    if (!token) return res.status(401).json({ error: 'no token' })

    // 1) Verify Farcaster Quick Auth JWT
    const { valid, payload, error } = await verify(token, {})
    if (!valid) return res.status(401).json({ error: 'invalid token', detail: error })

    // 2) Parse input
    const { score } = req.body || {}
    const n = Number(score)
    if (!Number.isFinite(n) || n <= 0 || n > 100000) {
      return res.status(400).json({ error: 'bad score' })
    }

    // 3) Extract user from token
    const fid = payload?.sub ? Number(payload.sub) : undefined
    const username = (payload as any)?.username || null
    const pfp_url = (payload as any)?.pfpUrl || null
    if (!fid) return res.status(400).json({ error: 'no fid' })

    // 4) Write to Supabase (service role)
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } }
    )

    const { error: dbErr } = await supabase.from('scores').insert({
      fid, username, pfp_url, score: n, created_at: new Date().toISOString()
    })
    if (dbErr) return res.status(500).json({ error: 'db error', detail: dbErr.message })

    res.json({ ok: true })
  } catch (e: any) {
    res.status(500).json({ error: 'server error', detail: e?.message })
  }
}
