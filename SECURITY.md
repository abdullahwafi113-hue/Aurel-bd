# Security checklist

| Check | Status on this site |
|---|---|
| 1. Secret keys on the server | bKash gateway and AI keys are read from Vercel environment variables only. The Web3Forms access key in `assets/products.js` is a public form key by design. |
| 2. Owner checks | There are no user accounts or shared customer records. Order history is stored only in the customer's own browser. |
| 3. Database access rules | No database is used. Add row-level security before adding one. |
| 4. Bot attacks and rate limits | `/api/bkash` and `/api/chat` only accept requests from this site and limit requests per visitor (best effort). The checkout has a hidden bot trap and a 30-second cooldown. |
| 5. Real, pinned packages | No npm packages. The only outside script is Google's MediaPipe, pinned to version 0.10.14. |
| 6. One-click rollback | Everything is in Git. In Vercel, open Deployments and use Instant Rollback. |
| 7. Backups | Code is backed up in GitHub. Orders arrive by email; keep those emails or copy them to a sheet. |
| 8. Understand the code | Each file starts with a short note on what it does. |

Also set: Content-Security-Policy and other security headers in `vercel.json`, input validation at checkout, and generic error messages from the server.

## What you still need to do
- Check every bKash TrxID and amount against your bKash statement before shipping. Prices are calculated in the browser and can be altered.
- Turn on two-factor authentication for GitHub, Vercel and your email.
- If you add an AI key, set a monthly spending limit on it.
