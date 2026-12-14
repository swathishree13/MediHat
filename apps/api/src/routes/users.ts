import {Router} from 'express'
import {db, requireAuth, requireRole} from '../middleware/auth'
export const users = Router(), admin = Router()
users.get('/me', requireAuth, async (req, res) => {
  const {data, error} = await db!.from('profiles').select('id,role,full_name,phone,language,status').eq('id', req.auth!.userId).single()
  if (error) return void res.status(404).json({ok: false, error: {code: 'NOT_FOUND', message: 'Profile not found'}})
  res.json({ok: true, data})
})
admin.get('/ping', requireAuth, requireRole('admin'), (_req, res) => { res.json({ok: true, data: {admin: true}}) })
