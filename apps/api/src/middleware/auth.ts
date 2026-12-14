import type {RequestHandler} from 'express'
import {createClient} from '@supabase/supabase-js'
import {env} from '../config/env'

declare global { namespace Express { interface Request { auth?: {userId: string; role: string} } } }
export const db = env.supabaseUrl && env.serviceKey ? createClient(env.supabaseUrl, env.serviceKey, {auth: {persistSession: false}}) : null
const fail = (code: string, message: string) => ({ok: false, error: {code, message}})

// The role is always read from the database, never from the request.
export const requireAuth: RequestHandler = async (req, res, next) => {
  if (!db) return void res.status(503).json(fail('NOT_CONFIGURED', 'Authentication service is not configured'))
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1]
  if (!token) return void res.status(401).json(fail('UNAUTHENTICATED', 'Sign in required'))
  try {
    const {data, error} = await db.auth.getUser(token)
    if (error || !data.user) return void res.status(401).json(fail('UNAUTHENTICATED', 'Invalid or expired session'))
    const {data: p} = await db.from('profiles').select('id,role,status').eq('id', data.user.id).single()
    if (!p || p.status !== 'active') return void res.status(403).json(fail('FORBIDDEN', 'Account is not active'))
    req.auth = {userId: p.id, role: p.role}; next()
  } catch { res.status(401).json(fail('UNAUTHENTICATED', 'Invalid or expired session')) }
}
export const requireRole = (...roles: string[]): RequestHandler => (req, res, next) =>
  req.auth && roles.includes(req.auth.role) ? next() : void res.status(403).json(fail('FORBIDDEN', 'You do not have access to this resource'))
