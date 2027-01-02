/* ============================================================
   AUREL BD — all products and settings live in this file.
   To use your own products: add photos to images/ and edit names and prices here.
   ============================================================ */
const CONFIG = {
  bkashNumber: "01741770042",
  bkashRef: "Abdullah Wafi",
  ownerEmail: "abdullahwafi113@gmail.com",
  fbPageName: "Aurel BD",
  fbUsername: "aurelbdstore",
  fbPageUrl: "https://www.facebook.com/aurelbdstore/",
  web3FormsKey: "b10b7c74-cd19-4100-a32e-1fdbfef9c146",
  /* While true, bKash/COD orders are blocked for demo (sample) products,
     so nobody pays for an item you do not stock.
     After adding real products set sample:false on each one,
     or set this to false. */
  blockSampleOrders: true,
  /* Google Analytics: paste your Measurement ID (looks like "G-XXXXXXXXXX"). Empty = off. */
  gaId: ""
};

/* Size chart (inches) — SAMPLE measurements. Replace with your real ones. */
const CHARTS = {
  shirt:  { cols: ["Size","Chest","Length","Shoulder"], rows: { S:[38,27,16.5], M:[40,28,17.5], L:[42,29,18], XL:[44,30,19], XXL:[46,31,19.5] } },
  panjabi:{ cols: ["Size","Chest","Length","Shoulder"], rows: { "38":[40,38,17], "40":[42,40,17.5], "42":[44,42,18], "44":[46,43,19], "46":[48,44,19.5] } },
  tshirt: { cols: ["Size","Chest","Length","Shoulder"], rows: { S:[36,26,16], M:[38,27,17], L:[40,28,18], XL:[42,29,19], XXL:[44,30,20] } },
  salwar: { cols: ["Size","Bust","Kameez","Waist"], rows: { S:[36,42,32], M:[38,43,34], L:[40,44,36], XL:[42,45,38], XXL:[44,46,40] } },
  top:    { cols: ["Size","Bust","Length","Waist"], rows: { S:[34,23,28], M:[36,24,30], L:[38,25,32], XL:[40,26,34] } },
  saree:  { cols: ["Size","Length","Width","Blouse piece"], rows: { "Free":["5.5 m","46 in","0.8 m"] } }
};

const TYPES = {
  shirt:   { label: "Shirts",   word: "AUREL",   group: "men" },
  panjabi: { label: "Panjabi",  word: "PANJABI", group: "men" },
  tshirt:  { label: "T-Shirts", word: "T-SHIRT", group: "men" },
  saree:   { label: "Saree",    word: "SAREE STUDIO", group: "women" },
  salwar:  { label: "Salwar",   word: "SALWAR",  group: "women" },
  top:     { label: "Tops",     word: "TOPS",    group: "women" }
};

const PRODUCTS = [];
const add = p => PRODUCTS.push(Object.assign({ sample: true }, p));

/* horizontal position of the hanger hook in each photo (0..1 from the left) */
const HX = {"cream": 0.498, "navy": 0.504, "panjabi": 0.52, "sred": 0.497, "spink": 0.496, "tshirt": 0.495, "salwar": 0.441, "top": 0.49, "olive": 0.498, "terracotta": 0.498, "white": 0.498, "charcoal": 0.504, "maroon": 0.504, "sky": 0.504, "pj-ivory": 0.52, "pj-navy": 0.52, "pj-green": 0.52, "ts-white": 0.495, "ts-black": 0.495, "ts-rust": 0.495, "sk-wine": 0.441, "sk-navy": 0.441, "sk-mustard": 0.441, "tp-ivory": 0.49, "tp-teal": 0.49, "tp-black": 0.49, "s-emerald": 0.497, "s-royal": 0.497, "s-mint": 0.496, "s-lilac": 0.496};

/* ---------- Clothing: [image, colour name, colour code] ---------- */
function family(type, name, price, fabric, desc, colors, extra) {
  const ids = colors.map(c => c[0]);
  colors.forEach(([img, color, hex]) => add(Object.assign({
    id: img, hx: HX[img] || 0.5, cat: "clothing", type, name, price, fabric, desc, color, hex,
    family: ids, img: `images/g-${img}.webp`,
    sizes: Object.keys(CHARTS[type].rows)
  }, extra)));
}
family("shirt", "Selvedge Work Shirt", 1890, "Premium cotton twill • Long sleeve", "A structured work shirt with two chest pockets. Regular fit.",
  [["cream","Cream","#e6d6b8"],["olive","Olive","#6b6e4c"],["terracotta","Terracotta","#a2563c"],["white","White","#e9e9e5"]], { tryon: "cream" });
family("shirt", "Classic Oxford Shirt", 1650, "Soft cotton • Long sleeve", "Works from the office to an evening out. Slim-regular fit.",
  [["navy","Navy","#2b3a5e"],["charcoal","Charcoal","#2f2f33"],["maroon","Maroon","#6c2430"],["sky","Sky","#849dbb"]], { tryon: "navy" });
family("panjabi", "Embroidered Panjabi", 2450, "Cotton blend • Hand-finished", "Fine embroidery at the neckline. Made for Eid and festive days.",
  [["panjabi","Maroon","#6b2430"],["pj-ivory","Ivory","#d4c4a4"],["pj-navy","Navy","#243050"],["pj-green","Bottle Green","#1c4c3c"]], { tryon: "panjabi" });
family("tshirt", "Everyday Crew Tee", 690, "100% combed cotton • 180 GSM", "A soft, comfortable round-neck T-shirt.",
  [["tshirt","Olive","#6a7048"],["ts-white","White","#e4e2dc"],["ts-black","Black","#2a2a2c"],["ts-rust","Rust","#9a4e34"]], { tryon: "tshirt" });
family("saree", "Vintage Katan Silk Saree", 6850, "Katan silk • Zari border", "Katan silk with rich zari work. Blouse piece included.",
  [["sred","Red","#a3263a"],["s-emerald","Emerald","#18604a"],["s-royal","Royal Blue","#223478"]]);
family("saree", "Soft Silk Saree", 3950, "Soft silk • Light butta motifs", "Light and comfortable enough to wear all day.",
  [["spink","Blush","#dfa9a4"],["s-mint","Mint","#a0bea6"],["s-lilac","Lilac","#b2a0be"]]);
family("salwar", "Embroidered Salwar Kameez", 3250, "3-piece • Dupatta included", "Kameez, salwar and dupatta with embroidery at the neck and hem.",
  [["salwar","Emerald","#105840"],["sk-wine","Wine","#701e30"],["sk-navy","Navy","#1e3056"],["sk-mustard","Mustard","#b08024"]], { tryon: "salwar" });
family("top", "Peplum Top", 1190, "Cotton stretch • V-neck", "A peplum cut fitted at the waist.",
  [["top","Blush","#e8b0a4"],["tp-ivory","Ivory","#e6dcc8"],["tp-teal","Teal","#2e6868"],["tp-black","Black","#2a282a"]], { tryon: "top" });

/* ---------- Bags (360°: 8 photos taken all around) ---------- */
const spin = key => Array.from({ length: 8 }, (_, i) => `images/spin-${key}-${i}.webp`);
[["tan","Structured Satchel",2850,"PU leather • Top handle","A structured satchel for work and outings."],
 ["black","Pebbled Crossbody Bag",1650,"Pebbled leather • Top handle + strap","A compact crossbody for every day."],
 ["tote","Minimalist Canvas Tote",790,"Heavy canvas","Roomy, with sturdy handles."]
].forEach(([k,name,price,fabric,desc]) => add({ id:`bag-${k}`, cat:"bags", name, price, fabric, desc, img:`images/spin-${k}-0.webp`, spin: spin(k), sizes:["One size"] }));
/* Without 360 photos, give only img */
add({ id:"bag-pack", cat:"bags", name:"Vintage Backpack", price:2990, fabric:"Leather finish • Front zip", desc:"Room for a laptop and books.", img:"images/bag-backpack.webp", sizes:["One size"] });

/* ---------- Jewellery ---------- */
[["necklace","Golden Drop Necklace",950,"Gold tone","Light enough for everyday wear.","Necklace","c-necklace"],
 ["necklace-silver","Silver Drop Necklace",890,"Silver tone","Suits both office and casual looks.","Necklace","c-necklace-silver"],
 ["necklace-rose","Rose Drop Necklace",990,"Rose gold tone","A soft rose-toned finish.","Necklace","c-necklace-rose"],
 ["jhumka","Traditional Jhumka",750,"Antique gold tone","For festive dressing.","Earrings","c-jhumka"],
 ["jhumka-silver","Oxidised Silver Jhumka",690,"Silver tone","Pairs with a saree or a kurti.","Earrings","c-jhumka-silver"],
 ["jhumka-rose","Rose Gold Jhumka",790,"Rose gold tone","Lovely with light-coloured outfits.","Earrings","c-jhumka-rose"]
].forEach(([id,name,price,fabric,desc,kind,img]) => add({ id, cat:"jewellery", name, price, fabric, desc, kind, img:`images/${img}.webp`, sizes:["One size"] }));

/* ---------- Electronics ---------- */
[["headphones","Wireless Headphones",2450,"Bluetooth over-ear","Soft cushions, comfortable for long listening."],
 ["charger","Dual USB Charger Set",590,"Adapter + cable","Charges two devices at once."]
].forEach(([id,name,price,fabric,desc]) => add({ id, cat:"electronics", name, price, fabric, desc, img:`images/${id}.webp`, sizes:["One size"] }));

/* ---------- Home Living (to add furniture: cat:"home-living", kind:"Chairs" etc.) ---------- */
[["lamp","Ceramic Table Lamp",2190,"Ceramic base • Fabric shade","A table lamp with a soft glow.","Lighting","dark"],
 ["vase","Ceramic Vase",890,"Glazed ceramic","A minimal flower vase.","Decor","teal"],
 ["cushion","Linen Cushion",690,"Linen cover","A natural touch for any room.","Textiles","clay"],
 ["throw","Handwoven Throw Blanket",1850,"Soft woven","For the sofa or the bed.","Textiles","wall"]
].forEach(([id,name,price,fabric,desc,kind,tone]) => add({ id, cat:"home-living", name, price, fabric, desc, kind, tone, img:`images/c-${id}.webp`, sizes:["One size"] }));
