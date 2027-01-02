# Aurel BD online store

A static site with no build step. Vercel deploys it from the `main` branch.

## Files
- `index.html` home page and welcome screen; `clothing.html`, `bags.html`, `jewellery.html`, `electronics.html`, `home-living.html`
- `assets/products.js` products, prices, sizes and store settings
- `assets/shop.js` cart, wishlist, checkout
- `assets/tryon.js` virtual try-on
- `assets/bot.js` shopping assistant and help button
- `api/` server functions (bKash gateway and optional AI chat)
- `vercel.json` security headers
- `SECURITY.md` security checklist

## Adding your real products
1. Put photos in `images/`.
2. Edit names, prices and image paths in `assets/products.js`.
3. Set `sample: false` on real products (or `blockSampleOrders: false`). Until then bKash and COD orders stay blocked.

## Turning on AI answers (optional, paid)
The assistant works without this. To let it answer open questions, add `ANTHROPIC_API_KEY` in Vercel > Settings > Environment Variables, set a spending limit, and redeploy.
