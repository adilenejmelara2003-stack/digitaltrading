Admin helper server

This small Express server provides two admin helper endpoints that use the Supabase service role key. It is intended to be run locally or on a trusted admin host (DO NOT expose the service role key to browsers).

Endpoints

- POST /admin/create-bucket

  - Body: { bucket?: string, public?: boolean }
  - Creates the specified bucket (default: gift-cards) if it doesn't exist.

- GET /admin/signed-url?path=<path>&ttl=<seconds>&bucket=<bucket>
  - Returns a signed URL for an object path in the bucket (default bucket: gift-cards).

Setup

1. Copy .env.example to server/.env and set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
2. Install dependencies and run:

```bash
cd server
npm install
npm run start
```

Security

- The service role key has elevated privileges and must never be exposed to the browser.
- Run this server in a secure environment (local machine, admin network, or protected server).

Usage in Admin UI

- You can call the signed-url endpoint from the admin UI to retrieve a signed URL for private buckets.
- Example: GET http://localhost:4001/admin/signed-url?path=userId/filename.jpg

If you want, I can scaffold a small client-side change to call this server when createSignedUrl fails client-side, to improve admin behavior. Replace the client createSignedUrl fallback with a call to this helper for admins only.
