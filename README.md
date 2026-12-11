# Desi Bethak

A responsive Indian restaurant ordering app built with Next.js App Router, TypeScript, MongoDB/Mongoose, CSS Modules-style global CSS, Motion, Lucide and Zod.

## Run locally

1. Install Node.js 20 or newer and MongoDB.
2. Copy `.env.example` to `.env.local` and set `MONGODB_URI`, a long random `AUTH_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.
3. Set `WHATSAPP_BUSINESS_NUMBER` to the restaurant's country-code-prefixed WhatsApp number (digits only).
4. Run `npm install`, `npm run dev`, then open `http://localhost:3000`.
5. Sign in at `/admin/login`. The first successful login creates the initial admin record from the configured environment credentials. Change those credentials before deploying.
6. On the first menu request, the verified items from the supplied menu are seeded into an empty MongoDB database. Two shake prices obscured by glare remain marked for confirmation and cannot be ordered until their prices are added.

## Checks

- `npm run typecheck`
- `npm run lint`
- `npm run build`

## Operational notes

- The menu photos were not present when this app was built. Add the actual menu before accepting live orders.
- Set MongoDB to a managed production deployment, configure backups, and use a strong `AUTH_SECRET` and admin password.
- The checkout stores payment selections and order status. Razorpay is intentionally disabled until credentials and a server-side payment verification/webhook flow are configured.
- Delivery charges are shown as confirmed by the restaurant; the current checkout uses ₹0 until delivery pricing is configured.
- The printed restaurant number is prefilled as the WhatsApp business number; confirm it with the restaurant before launch. Guests can open a prefilled order summary from the confirmation page; order status updates are not sent automatically without a WhatsApp Business API provider and webhook integration.
- Serve product images from a configured CDN/object store and store their HTTPS URLs in product records.
