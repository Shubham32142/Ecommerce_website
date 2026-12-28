# ShoppyGlobe

React, Redux Toolkit and Vite storefront with a Node.js / Express API, MongoDB via Mongoose, and hosted Stripe Checkout. Use Node.js 22 and npm.

## Run locally

Install both sets of dependencies from the repository root.

```sh
npm ci
npm ci --prefix nodeJS
```

Run `npm run server` and `npm run dev` in separate terminals. Open http://localhost:5173. Without nodeJS/.env the API serves nine sample products and disables payments and accounts. For a single server, build with `npm run build`, then run `npm run server` and open http://localhost:4000. Vite proxies /api in development.

## MongoDB and accounts

Copy nodeJS/.env.example to nodeJS/.env. Set MONGODB_URI and a random JWT_SECRET (generate with `node -p "require('crypto').randomBytes(32).toString('hex')"`). Restart the server. SEED_CATALOG=true inserts sample products only into an empty collection. Remove it for production. Existing catalogs keep their products. The audio banner requires the sample headphones. Product prices are in USD.

## Import the portfolio catalog

With nodeJS/.env configured, run `npm run import:products --prefix nodeJS` from the repository root. This loads 194 sample products from the bundled [DummyJSON snapshot](https://github.com/Ovi/DummyJSON/blob/3d78fed5f35b7f1087db1c162edc412f2a736722/database/products.json) into MongoDB. See nodeJS/data/DummyJSON-LICENSE. With SEED_CATALOG=true on an empty database you also get nine featured products. Re-running the import preserves local edits and skips existing source IDs. Product reads use MongoDB. Imported photos use the external image CDN and require internet access. The browser requests the catalog once and renders 24 results at a time.

The storefront stores guest bag quantities and favorites in local storage. The separate account API supports POST /register, POST /login and authenticated /cart endpoints. Old unowned cart records are excluded. Product writes require an administrator JWT. Set admin to true on a trusted user directly in MongoDB and sign in again to obtain a new token.

## Stripe test mode

1. Set STORE_URL to the exact frontend origin without a trailing slash. Use port 5173 for Vite or 4000 for the built site.
2. Put a Stripe test secret key in STRIPE_SECRET_KEY. Keep credentials on the server.
3. Run `stripe listen --forward-to localhost:4000/api/webhook` and put the printed signing secret in STRIPE_WEBHOOK_SECRET. Restart the API.
4. Add a product and open Checkout. Complete a test payment and verify the order changes from pending to paid in MongoDB. Cancellation keeps the bag intact.

The server builds line items from MongoDB and requests shipping addresses in India or the US. Stripe holds the shipping details. A signed checkout.session.completed or checkout.session.async_payment_succeeded event must match the stored order, session, currency and amount. For deployment register those events at the public HTTPS /api/webhook endpoint and set the corresponding signing secret. Replace sample inventory, contact address and shipping choices before accepting real orders. Fulfillment, taxes and inventory management are outside this demo.

## Verify

Run `npm run build` and `npm test --prefix nodeJS`. To include the integration test, set TEST_MONGODB_URI to a local MongoDB instance. The test creates and drops its own randomly named database and mocks outbound Stripe calls.
