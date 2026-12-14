import {createHmac, timingSafeEqual} from 'node:crypto'
import {Router, type RequestHandler} from 'express'
import {env} from '../config/env'
import {db} from '../middleware/auth'

export const razorpayWebhook = Router()

type RazorpayEntity = {id?: unknown; status?: unknown; amount?: unknown; currency?: unknown; order_id?: unknown}
type RazorpayEvent = {
  event?: unknown
  payload?: {payment?: {entity?: RazorpayEntity}; order?: {entity?: RazorpayEntity}}
}

const receive: RequestHandler = async (req, res) => {
  if (!env.razorpayWebhookSecret) {
    return void res.status(503).json({ok: false, error: {code: 'NOT_CONFIGURED', message: 'Razorpay webhook secret is not configured'}})
  }
  if (!db) {
    return void res.status(503).json({ok: false, error: {code: 'NOT_CONFIGURED', message: 'Supabase is not configured'}})
  }
  if (!Buffer.isBuffer(req.body)) {
    return void res.status(415).json({ok: false, error: {code: 'INVALID_CONTENT_TYPE', message: 'Expected application/json'}})
  }

  const signature = req.header('x-razorpay-signature') || ''
  if (!/^[a-f0-9]{64}$/i.test(signature)) {
    return void res.status(400).json({ok: false, error: {code: 'INVALID_SIGNATURE', message: 'Invalid webhook signature'}})
  }
  const expected = createHmac('sha256', env.razorpayWebhookSecret).update(req.body).digest()
  const supplied = Buffer.from(signature, 'hex')
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return void res.status(400).json({ok: false, error: {code: 'INVALID_SIGNATURE', message: 'Invalid webhook signature'}})
  }

  let event: RazorpayEvent
  try {
    event = JSON.parse(req.body.toString('utf8')) as RazorpayEvent
  } catch {
    return void res.status(400).json({ok: false, error: {code: 'INVALID_JSON', message: 'Invalid webhook payload'}})
  }
  if (typeof event.event !== 'string' || !event.event) {
    return void res.status(400).json({ok: false, error: {code: 'INVALID_EVENT', message: 'Webhook event name is missing'}})
  }

  const eventId = req.header('x-razorpay-event-id')
  if (!eventId || eventId.length > 255) {
    return void res.status(400).json({ok: false, error: {code: 'INVALID_EVENT_ID', message: 'Razorpay event ID is missing'}})
  }
  const payment = event.payload?.payment?.entity
  const order = event.payload?.order?.entity
  const entity = payment ?? order
  const summary = {
    payment_id: typeof payment?.id === 'string' ? payment.id : null,
    order_id: typeof (order?.id ?? payment?.order_id) === 'string' ? order?.id ?? payment?.order_id : null,
    status: typeof entity?.status === 'string' ? entity.status : null,
    amount: typeof entity?.amount === 'number' ? entity.amount : null,
    currency: typeof entity?.currency === 'string' ? entity.currency : null
  }

  const {error} = await db.from('razorpay_webhook_events').insert({
    provider_event_id: eventId,
    event_type: event.event,
    entity_id: typeof entity?.id === 'string' ? entity.id : null,
    summary
  })
  // Razorpay retries deliveries. A previously recorded event is already acknowledged.
  if (error?.code === '23505') return void res.status(200).json({ok: true, duplicate: true})
  if (error) {
    console.error('Unable to store verified Razorpay webhook event:', error.message)
    return void res.status(500).json({ok: false, error: {code: 'EVENT_STORE_FAILED', message: 'Could not store webhook event'}})
  }

  res.status(200).json({ok: true, received: true})
}

razorpayWebhook.post('/', receive)
