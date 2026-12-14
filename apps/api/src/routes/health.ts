import {Router} from 'express'
import {env} from '../config/env'
export const health = Router()
health.get('/', (_req, res) => { res.json({ok: true, data: {status: 'up', integrations: env.services()}}) })
