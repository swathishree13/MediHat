import dotenv from 'dotenv'
import {resolve} from 'node:path'
// Workspace scripts run this package from apps/api; load the shared root .env.
dotenv.config({path: resolve(process.cwd(), '../../.env')})
const has = (k: string) => Boolean(process.env[k])
export const env = {
  port: Number(process.env.PORT) || 4000,
  supabaseUrl: process.env.SUPABASE_URL || '',
  serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  // Honest integration state: a service is only "configured" when its credentials exist.
  services: () => ({
    supabase: has('SUPABASE_URL') && has('SUPABASE_SERVICE_ROLE_KEY'),
    razorpay: has('RAZORPAY_KEY_ID') && has('RAZORPAY_KEY_SECRET'),
    resend: has('RESEND_API_KEY'),
    maps: false // maps key is used by the web app
  })
}
