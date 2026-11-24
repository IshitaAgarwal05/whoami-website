# Legacy Express API (Deprecated)

> **Notice**: The backend for WhoAmI Studios has been unified into **Strapi v5** (`apps/cms`).
> All endpoints, services, analytics tracking, orders, products, blog, announcements, and operational webhooks are now served directly by Strapi on port `1337`.

The Express microservice is preserved here for historical reference. The active monorepo development commands are:
- `npm run dev` (starts `apps/web` and `apps/cms`)
- `npm run dev:cms` (starts the unified Strapi backend)
- `npm run dev:web` (starts the Next.js storefront & admin portal)
