# Medi Hat development status

## Implemented

- Existing React, TypeScript, Express and Supabase project structure and sign-up/login flow, with patient, pharmacy, hospital and admin roles.
- Public medicine, pharmacy and hospital directories. Public database views expose directory details without provider registration/license numbers or owner account IDs.
- MapTiler SDK maps on provider directories and medicine search. Provider owners can place a map pin, patients can use device GPS or search an area, and nearby stock sorts by distance. Geocoded search coordinates stay in memory; provider map pins are entered by users.
- Pharmacy and hospital registration, administrator review with a return reason, and provider resubmission.
- Admin workspace for provider review, medicine catalogue maintenance, and account suspension/reactivation. Review decisions are audited and notify the provider.
- Pharmacy batch stock management, including expiry, quantity, price, and reported availability.
- Patient medicine cart grouped by pharmacy, private prescription uploads, pickup requests, patient clarification replies, pharmacy approval and stock reservation, pickup-ready and completion states.
- Patient order history, saved pharmacies and subscriptions to availability updates. Relevant order and stock changes produce in-app notifications and use Supabase realtime.
- About, privacy, terms, FAQ and emergency information pages. Existing language, theme, profile and dashboard flows remain in place.
- Supabase row-level policies for user-owned data, provider approval, private prescriptions, inventory, orders, favorites and subscriptions.

## Setup

1. Configure `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY` from `.env.example`.
2. Apply migrations `0001_foundation.sql` through `0006_razorpay_webhook_events.sql` in order.
3. Create the first administrator by setting that user's `profiles.role` to `admin` through the Supabase SQL editor. Admin is intentionally unavailable at public registration.
4. Run `npm install`, `npm run dev:web`, and `npm run dev:api`.

The application builds locally, but end-to-end database behavior still needs verification against the configured Supabase project. Set `VITE_MAPTILER_KEY` in `.env` for MapTiler maps and area search; the previous `VITE_GOOGLE_MAPS_KEY` variable is also accepted. The API includes a signed Razorpay webhook receiver at `/api/v1/razorpay/webhook`; deploy it behind HTTPS, set `RAZORPAY_WEBHOOK_SECRET`, and apply migration `0006_razorpay_webhook_events.sql`. It stores verified event summaries idempotently. Razorpay checkout/order creation and linking payments back to Medi Hat pharmacy orders are not implemented yet. Delivery fulfillment and email delivery are also not implemented. Requests currently use pharmacy pickup.

## Review before launch

- Verify migration execution and row-level access against a real Supabase project with anonymous, patient, pharmacy, hospital, and admin accounts.
- Review Tamil copy with a native speaker and legal/privacy text for the actual deployment.
- Have qualified professionals review medical information before adding any clinical guidance.
