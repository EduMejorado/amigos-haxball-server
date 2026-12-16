# Amigos server on Cloudflare Workers

The presence server of the Amigos plugin as a Cloudflare Worker with a Durable Object (SQLite
storage). Same protocol as `../server.js`, so the plugin works with either. It runs on the free
plan: it is always on, needs no computer of yours, and sleeps between messages.

## Publish it (about 10 minutes)

1. Create a free account at https://dash.cloudflare.com/sign-up and confirm the email.
2. In a terminal, in this folder:

   ```
   cd worker
   npm install
   npx wrangler login
   ```

   A browser page opens: log in and press **Allow**.
3. Publish:

   ```
   npx wrangler deploy
   ```

   The first time it may ask you to pick a `workers.dev` subdomain (any name). At the end it prints
   the address, like `https://amigos-haxball.<your-subdomain>.workers.dev`.
4. In the client: Settings → Plugins → Amigos → `servidor`: the same address with `wss://` instead
   of `https://`, e.g. `wss://amigos-haxball.<your-subdomain>.workers.dev`. Everyone uses the same.

To publish a new version later, run `npx wrangler deploy` again (the data stays).

## Try it locally

`npm run dev` starts it on `ws://127.0.0.1:8788`. The server tests run against it with
`SERVER_URL=ws://127.0.0.1:8788 npm test` in the main folder.

## Limits of the free plan

100,000 requests a day for the Worker and the Durable Object (each WebSocket connection counts as
one, and every 20 messages in a connection as one more), 5 GB of storage. A few hundred players
fit easily.
