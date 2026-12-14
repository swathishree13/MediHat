import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import rateLimit from 'express-rate-limit'
import {env} from './config/env'
import {health} from './routes/health'
import {admin, users} from './routes/users'
import {razorpayWebhook} from './routes/razorpay'
import {errorHandler, notFound} from './middleware/error'

const app = express()
app.use(helmet())
app.use(cors({origin: env.clientUrl, credentials: true}))
app.use(rateLimit({windowMs: 60_000, limit: 120, standardHeaders: true, legacyHeaders: false}))
// Razorpay signs the exact request bytes, so this route must run before express.json().
app.use('/api/v1/razorpay/webhook', express.raw({type: 'application/json', limit: '1mb'}), razorpayWebhook)
app.use(express.json({limit: '100kb'}))
app.use('/api/v1/health', health)
app.use('/api/v1/users', users)
app.use('/api/v1/admin', admin)
app.use(notFound)
app.use(errorHandler)
app.listen(env.port, () => console.log(`Medi Hat API on :${env.port}`))
