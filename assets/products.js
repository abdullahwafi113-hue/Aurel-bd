/* ============================================================
   AUREL BD — shob product ar setting ei file e.
   Nijer product bodlate: images/ folder e chobi din, ekhane naam/dam bodlan.
   ============================================================ */
const CONFIG = {
  bkashNumber: "01741770042",
  bkashRef: "Abdullah Wafi",
  ownerEmail: "abdullahwafi113@gmail.com",
  fbPageName: "Aurel BD",
  fbUsername: "aurelbdstore",
  fbPageUrl: "https://www.facebook.com/aurelbdstore/",
  web3FormsKey: "b10b7c74-cd19-4100-a32e-1fdbfef9c146",
  /* true thakle demo (sample) product e bKash/COD order neya bondho thake,
     jate keu je product apnar kache nai tar jonno taka na pathay.
     Ashol product boshanor por prottek product e sample:false din,
     ba eta false kore din. */
  blockSampleOrders: true
};

/* Size chart (inch) — NAMUNA maap. Apnar ashol maap boshan. */
const CHARTS = {
  shirt:  { cols: ["Size","Chest","Length","Shoulder"], rows: { S:[38,27,16.5], M:[40,28,17.5], L:[42,29,18], XL:[44,30,19], XXL:[46,31,19.5] } },
  panjabi:{ cols: ["Size","Chest","Length","Shoulder"], rows: { "38":[40,38,17], "40":[42,40,17.5], "42":[44,42,18], "44":[46,43,19], "46":[48,44,19.5] } },
  tshirt: { cols: ["Size","Chest","Length","Shoulder"], rows: { S:[36,26,16], M:[38,27,17], L:[40,28,18], XL:[42,29,19], XXL:[44,30,20] } },
  salwar: { cols: ["Size","Bust","Kameez","Waist"], rows: { S:[36,42,32], M:[38,43,34], L:[40,44,36], XL:[42,45,38], XXL:[44,46,40] } },
  top:    { cols: ["Size","Bust","Length","Waist"], rows: { S:[34,23,28], M:[36,24,30], L:[38,25,32], XL:[40,26,34] } },
  saree:  { cols: ["Size","Lomba","Chowra","Blouse piece"], rows: { "Free":["5.5 m","46 in","0.8 m"] } }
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

/* hanger er hook chobir kon jaygay (0..1, bam theke) */
const HX = {"cream": 0.498, "navy": 0.504, "panjabi": 0.52, "sred": 0.497, "spink": 0.496, "tshirt": 0.495, "salwar": 0.441, "top": 0.49, "olive": 0.498, "terracotta": 0.498, "white": 0.498, "charcoal": 0.504, "maroon": 0.504, "sky": 0.504, "pj-ivory": 0.52, "pj-navy": 0.52, "pj-green": 0.52, "ts-white": 0.495, "ts-black": 0.495, "ts-rust": 0.495, "sk-wine": 0.441, "sk-navy": 0.441, "sk-mustard": 0.441, "tp-ivory": 0.49, "tp-teal": 0.49, "tp-black": 0.49, "s-emerald": 0.497, "s-royal": 0.497, "s-mint": 0.496, "s-lilac": 0.496};

/* ---------- Clothing: [image, color naam, color code] ---------- */
function family(type, name, price, fabric, desc, colors, extra) {
  const ids = colors.map(c => c[0]);
  colors.forEach(([img, color, hex]) => add(Object.assign({
    id: img, hx: HX[img] || 0.5, cat: "clothing", type, name, price, fabric, desc, color, hex,
    family: ids, img: `images/g-${img}.webp`,
    sizes: Object.keys(CHARTS[type].rows)
  }, extra)));
}
family("shirt", "Selvedge Work Shirt", 1890, "Premium cotton twill • Long sleeve", "Dui pocket shoho structured work shirt. Regular fit.",
  [["cream","Cream","#e6d6b8"],["olive","Olive","#6b6e4c"],["terracotta","Terracotta","#a2563c"],["white","White","#e9e9e5"]], { tryon: "cream" });
family("shirt", "Classic Oxford Shirt", 1650, "Soft cotton • Long sleeve", "Office theke adda, shob jaygay manay. Slim-regular fit.",
  [["navy","Navy","#2b3a5e"],["charcoal","Charcoal","#2f2f33"],["maroon","Maroon","#6c2430"],["sky","Sky","#849dbb"]], { tryon: "navy" });
family("panjabi", "Embroidered Panjabi", 2450, "Cotton blend • Hater kaj", "Golar kache nokshi embroidery. Eid ar utshober jonno.",
  [["panjabi","Maroon","#6b2430"],["pj-ivory","Ivory","#d4c4a4"],["pj-navy","Navy","#243050"],["pj-green","Bottle Green","#1c4c3c"]], { tryon: "panjabi" });
family("tshirt", "Everyday Crew Tee", 690, "100% combed cotton • 180 GSM", "Naram, aramdayok round neck T-shirt.",
  [["tshirt","Olive","#6a7048"],["ts-white","White","#e4e2dc"],["ts-black","Black","#2a2a2c"],["ts-rust","Rust","#9a4e34"]], { tryon: "tshirt" });
family("saree", "Vintage Katan Silk Saree", 6850, "Katan silk • Zari paar", "Bhari zari kaj er katan. Blouse piece shoho.",
  [["sred","Lal","#a3263a"],["s-emerald","Emerald","#18604a"],["s-royal","Royal Blue","#223478"]]);
family("saree", "Soft Silk Saree", 3950, "Soft silk • Halka butidar", "Halka, porte aram. Shara din porar moto.",
  [["spink","Blush","#dfa9a4"],["s-mint","Mint","#a0bea6"],["s-lilac","Lilac","#b2a0be"]]);
family("salwar", "Embroidered Salwar Kameez", 3250, "3-piece • Orna shoho", "Kameez, salwar ar orna. Golay o niche embroidery.",
  [["salwar","Emerald","#105840"],["sk-wine","Wine","#701e30"],["sk-navy","Navy","#1e3056"],["sk-mustard","Mustard","#b08024"]], { tryon: "salwar" });
family("top", "Peplum Top", 1190, "Cotton stretch • V-neck", "Komore fitted peplum cut.",
  [["top","Blush","#e8b0a4"],["tp-ivory","Ivory","#e6dcc8"],["tp-teal","Teal","#2e6868"],["tp-black","Black","#2a282a"]], { tryon: "top" });

/* ---------- Bags (360°: 8 ta chobi, charpash theke) ---------- */
const spin = key => Array.from({ length: 8 }, (_, i) => `images/spin-${key}-${i}.webp`);
[["tan","Structured Satchel",2850,"PU leather • Top handle","Office o ghurte jawar jonno structured satchel."],
 ["black","Pebbled Crossbody Bag",1650,"Pebbled leather • Top handle + strap","Choto, gochano daily crossbody."],
 ["tote","Minimalist Canvas Tote",790,"Heavy canvas","Boro jayga, mojbut handle."]
].forEach(([k,name,price,fabric,desc]) => add({ id:`bag-${k}`, cat:"bags", name, price, fabric, desc, img:`images/spin-${k}-0.webp`, spin: spin(k), sizes:["One size"] }));
/* 360 chobi na thakle shudhu img din */
add({ id:"bag-pack", cat:"bags", name:"Vintage Backpack", price:2990, fabric:"Leather finish • Front zip", desc:"Laptop ar boi er jonno jayga.", img:"images/bag-backpack.webp", sizes:["One size"] });

/* ---------- Jewellery ---------- */
[["necklace","Golden Drop Necklace",950,"Gold tone","Halka, protidin porar moto.","Necklace","c-necklace"],
 ["necklace-silver","Silver Drop Necklace",890,"Silver tone","Office ar casual dui jaygay manay.","Necklace","c-necklace-silver"],
 ["necklace-rose","Rose Drop Necklace",990,"Rose gold tone","Naram rose ronger finish.","Necklace","c-necklace-rose"],
 ["jhumka","Traditional Jhumka",750,"Antique gold tone","Utshober shajer jonno.","Earrings","c-jhumka"],
 ["jhumka-silver","Oxidised Silver Jhumka",690,"Silver tone","Saree ba kurti, dutor shathei.","Earrings","c-jhumka-silver"],
 ["jhumka-rose","Rose Gold Jhumka",790,"Rose gold tone","Halka rong er jamar shathe.","Earrings","c-jhumka-rose"]
].forEach(([id,name,price,fabric,desc,kind,img]) => add({ id, cat:"jewellery", name, price, fabric, desc, kind, img:`images/${img}.webp`, sizes:["One size"] }));

/* ---------- Electronics ---------- */
[["headphones","Wireless Headphones",2450,"Bluetooth over-ear","Naram cushion, lomba shomoy porte aram."],
 ["charger","Dual USB Charger Set",590,"Adapter + cable","Ek shathe dui device charge."]
].forEach(([id,name,price,fabric,desc]) => add({ id, cat:"electronics", name, price, fabric, desc, img:`images/${id}.webp`, sizes:["One size"] }));

/* ---------- Home Living (furniture jog korte: cat:"home-living", kind:"Chairs" etc.) ---------- */
[["lamp","Ceramic Table Lamp",2190,"Ceramic base • Fabric shade","Norom alor table lamp.","Lighting","dark"],
 ["vase","Ceramic Vase",890,"Glazed ceramic","Minimal design er phuldani.","Decor","teal"],
 ["cushion","Linen Cushion",690,"Linen cover","Ghor er shaj e natural look.","Textiles","clay"],
 ["throw","Handwoven Throw Blanket",1850,"Soft woven","Sofa ba bichanar jonno.","Textiles","wall"]
].forEach(([id,name,price,fabric,desc,kind,tone]) => add({ id, cat:"home-living", name, price, fabric, desc, kind, tone, img:`images/c-${id}.webp`, sizes:["One size"] }));
