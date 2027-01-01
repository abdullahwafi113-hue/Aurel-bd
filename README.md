# Aurel BD website

Static website. Kono build / install lage na.

## GitHub + Vercel
GitHub ek bare 100 tar beshi file ney na, tai duita zip.
1. Duita zip **alada alada** folder e extract korun.
2. GitHub repo te **Add file > Upload files** e giye Part 1 er BHITORER shob kichu tene din, Commit korun.
   Tarpor abar Upload files e giye Part 2 er `images` folder tene din, Commit korun.
   Puran `index.html` replace hobe (age ekta copy rekhe din). Apnar `logo.png` repo te thakle seta rekhe din.
3. Vercel e repo import kora thakle nijei deploy hobe. Notun hole: Import > Framework preset **Other** > Build command khali > Deploy.

Computer e double click kore khulle Try-on ar kichu chobi cholbe na, Vercel link e dekhun.

## Kon file e ki
| File | Kaj |
|---|---|
| `assets/products.js` | naam, dam, size chart, bKash, product list |
| `assets/clothing.js/.css`, `rail.js` | kapor er hanger rail ar boro view |
| `assets/jewellery.js/.css` | jewellery page |
| `assets/furniture.js/.css` | home living page |
| `assets/shop.js`, `style.css` | cart, checkout, header, footer, bags 360 |
| `assets/tryon.js` | virtual try-on |

## Ashol product boshano
- Jama (samne): hanger e jhulano, background chara WebP/PNG: `images/g-<id>.webp`
- Jama (pichon, shirt/panjabi/t-shirt): `images/b-<id>.webp`
- Try-on er jonno: hanger chara: `images/t-<id>.webp`
- Bag 360: charpash theke 8 ta chobi: `images/spin-<naam>-0.webp` theke `-7.webp`
- Furniture jog korte: `products.js` e `cat:"home-living", kind:"Chairs"` diye notun product din, filter button nijei toiri hobe.
- Ashol product er `sample:false` din, ba shob hoye gele `blockSampleOrders:false`.

## Mone rakhben
- Ekhonkar shob chobi demo: AI diye banano. Rong er variant, pichoner dik, silver/rose jewellery editing kore banano.
- Demo product e bKash/COD order bondho ache (Messenger option khola).
- Try-on ekta approximate preview. Camera shudhu https (Vercel) e chole. Saree te try-on nai.
- Size chart namuna. Ashol maap boshan.
- bKash TrxID nije milie confirm korben.
