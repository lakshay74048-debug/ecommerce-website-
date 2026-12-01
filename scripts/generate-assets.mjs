import fs from "fs";
import path from "path";

const outDir = path.join(process.cwd(), "public", "images");
const catDir = path.join(outDir, "categories");
const prodDir = path.join(outDir, "products");

fs.mkdirSync(catDir, { recursive: true });
fs.mkdirSync(prodDir, { recursive: true });

function svgCard({
  bg1,
  bg2,
  accent,
  title,
  subtitle,
  shape,
  variant = 1,
}) {
  const shapes = {
    apparel: `
      <path d="M250 185 L315 160 L355 182 L445 182 L485 160 L550 185 L595 295 L535 322 L510 250 L510 560 L290 560 L290 250 L265 322 L205 295 Z" fill="${accent}" opacity="0.92"/>
      <path d="M355 182 Q400 232 445 182" fill="none" stroke="${bg1}" stroke-width="8"/>
      <line x1="400" y1="210" x2="400" y2="560" stroke="${bg1}" stroke-width="4" opacity="0.45"/>
      <circle cx="400" cy="260" r="5" fill="${bg1}"/>
      <circle cx="400" cy="320" r="5" fill="${bg1}"/>
      <circle cx="400" cy="380" r="5" fill="${bg1}"/>
    `,
    audio: `
      <path d="M265 380 C265 230 535 230 535 380" fill="none" stroke="${accent}" stroke-width="26" stroke-linecap="round"/>
      <rect x="235" y="360" width="66" height="145" rx="30" fill="${accent}"/>
      <rect x="499" y="360" width="66" height="145" rx="30" fill="${accent}"/>
      <rect x="252" y="382" width="32" height="100" rx="14" fill="${bg1}" opacity="0.35"/>
      <rect x="516" y="382" width="32" height="100" rx="14" fill="${bg1}" opacity="0.35"/>
      <circle cx="400" cy="435" r="78" fill="none" stroke="${accent}" stroke-width="2" stroke-dasharray="6 8" opacity="0.5"/>
    `,
    home: `
      <ellipse cx="400" cy="220" rx="110" ry="34" fill="${accent}" opacity="0.9"/>
      <path d="M290 220 L315 510 Q400 545 485 510 L510 220 Z" fill="${accent}" opacity="0.82"/>
      <path d="M505 280 C575 280 575 410 495 410" fill="none" stroke="${accent}" stroke-width="20" stroke-linecap="round"/>
      <ellipse cx="400" cy="220" rx="88" ry="20" fill="${bg1}" opacity="0.35"/>
    `,
    carry: `
      <path d="M325 250 C325 180 475 180 475 250" fill="none" stroke="${accent}" stroke-width="18" stroke-linecap="round"/>
      <rect x="215" y="250" width="370" height="270" rx="34" fill="${accent}"/>
      <rect x="240" y="295" width="320" height="8" rx="4" fill="${bg1}" opacity="0.35"/>
      <rect x="368" y="280" width="64" height="44" rx="10" fill="${bg2}" opacity="0.9"/>
      <line x1="270" y1="250" x2="270" y2="520" stroke="${bg1}" stroke-width="5" opacity="0.22"/>
      <line x1="530" y1="250" x2="530" y2="520" stroke="${bg1}" stroke-width="5" opacity="0.22"/>
    `,
    watch: `
      <rect x="355" y="130" width="90" height="120" rx="14" fill="${accent}" opacity="0.78"/>
      <rect x="355" y="470" width="90" height="120" rx="14" fill="${accent}" opacity="0.78"/>
      <circle cx="400" cy="360" r="126" fill="${accent}"/>
      <circle cx="400" cy="360" r="106" fill="${bg1}"/>
      <circle cx="400" cy="360" r="8" fill="${accent}"/>
      <line x1="400" y1="360" x2="400" y2="282" stroke="${accent}" stroke-width="7" stroke-linecap="round"/>
      <line x1="400" y1="360" x2="458" y2="395" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>
    `,
    footwear: `
      <path d="M210 435 C210 385 265 350 325 320 L380 265 C395 250 420 265 445 315 C485 375 565 380 595 425 C610 450 595 485 555 490 L235 490 C215 490 210 465 210 435 Z" fill="${accent}"/>
      <rect x="208" y="478" width="392" height="32" rx="14" fill="${bg1}" opacity="0.88"/>
      <line x1="360" y1="315" x2="415" y2="335" stroke="${bg1}" stroke-width="6" stroke-linecap="round" opacity="0.6"/>
      <line x1="340" y1="345" x2="395" y2="365" stroke="${bg1}" stroke-width="6" stroke-linecap="round" opacity="0.6"/>
    `,
  };

  const angleTransform =
    variant === 2
      ? 'transform="translate(20, -10) scale(0.96) rotate(-4 400 360)"'
      : variant === 3
      ? 'transform="translate(-15, 10) scale(1.04) rotate(3 400 360)"'
      : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="44%" r="48%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.65"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="800" height="800" fill="url(#g)"/>
  <circle cx="400" cy="360" r="290" fill="url(#glow)"/>
  <g ${angleTransform}>
    ${shapes[shape] || shapes.apparel}
  </g>
  <rect x="44" y="655" width="712" height="96" rx="18" fill="#121212" fill-opacity="0.06"/>
  <text x="72" y="698" font-family="Georgia, serif" font-size="28" fill="#161412" font-weight="600">${title}</text>
  <text x="72" y="730" font-family="system-ui, sans-serif" font-size="16" letter-spacing="2" fill="#57514A">${subtitle.toUpperCase()}</text>
</svg>`;
}

const categories = [
  { slug: "apparel", title: "Atelier Apparel", subtitle: "Handloom & Organic Linen", shape: "apparel", bg1: "#F6EFE7", bg2: "#E7D7C5", accent: "#B8502C" },
  { slug: "audio-tech", title: "Audio & Tech", subtitle: "Precision Acoustic Craft", shape: "audio", bg1: "#EFEFEF", bg2: "#DAD7D2", accent: "#1F1E1C" },
  { slug: "home-living", title: "Home & Living", subtitle: "Stoneware & Brass Objects", shape: "home", bg1: "#F4F1EA", bg2: "#DFDACD", accent: "#3E5641" },
  { slug: "leather-carry", title: "Leather & Carry", subtitle: "Full-Grain Vegetable Tan", shape: "carry", bg1: "#F5ECE2", bg2: "#E2CBB5", accent: "#6F3F24" },
  { slug: "timepieces", title: "Timepieces", subtitle: "Heritage Horology", shape: "watch", bg1: "#ECEEF1", bg2: "#D2D6DC", accent: "#222B38" },
  { slug: "footwear", title: "Footwear", subtitle: "Hand-Lasted Leather", shape: "footwear", bg1: "#F3EFEA", bg2: "#DDD3C8", accent: "#4A3728" },
];

for (const c of categories) {
  fs.writeFileSync(
    path.join(catDir, `${c.slug}.svg`),
    svgCard({ ...c, variant: 1 })
  );
}

const products = [
  { slug: "terracotta-linen-overshirt", title: "Terracotta Linen Overshirt", sub: "Jaipur Loom", shape: "apparel", bg1: "#F7EFE8", bg2: "#EAD6C6", accent: "#C05633" },
  { slug: "indigo-selvedge-chore-jacket", title: "Indigo Chore Jacket", sub: "KAIRA Studio", shape: "apparel", bg1: "#EEF1F6", bg2: "#D5DCE8", accent: "#243652" },
  { slug: "merino-breeze-crewneck-knit", title: "Merino Crewneck Knit", sub: "KAIRA Studio", shape: "apparel", bg1: "#F4F0E8", bg2: "#E2D9C8", accent: "#7A6A58" },
  { slug: "sona-anc-studio-headphones", title: "Sona ANC Headphones", sub: "Veda Acoustics", shape: "audio", bg1: "#F0EFEC", bg2: "#DCD9D2", accent: "#181818" },
  { slug: "dhvani-spatial-desk-speaker", title: "Dhvani Spatial Speaker", sub: "Veda Acoustics", shape: "audio", bg1: "#F3EDE6", bg2: "#DECFC0", accent: "#5C3D28" },
  { slug: "tactile-aluminum-keyboard", title: "Tactile 75% Keyboard", sub: "KAIRA Studio", shape: "audio", bg1: "#EDF0F2", bg2: "#D3D9DF", accent: "#2E353D" },
  { slug: "kansa-brass-desk-lamp", title: "Kansa Brass Desk Lamp", sub: "Aravalli Craft", shape: "home", bg1: "#F7F2E7", bg2: "#E6DAC0", accent: "#A87B28" },
  { slug: "chamba-stoneware-pour-over-set", title: "Chamba Pour-Over Set", sub: "Aravalli Craft", shape: "home", bg1: "#F2F0EB", bg2: "#DDD8CD", accent: "#4A4E48" },
  { slug: "kullu-handwoven-merino-throw", title: "Kullu Merino Throw", sub: "Jaipur Loom", shape: "home", bg1: "#F6EFE6", bg2: "#E4D3BE", accent: "#B55D37" },
  { slug: "deccan-full-grain-weekender", title: "Deccan Weekender Duffel", sub: "Deccan Hide", shape: "carry", bg1: "#F5ECE2", bg2: "#E0C8B0", accent: "#743E1E" },
  { slug: "bandra-minimalist-laptop-tote", title: "Bandra Laptop Tote", sub: "Deccan Hide", shape: "carry", bg1: "#F2EFEA", bg2: "#DDD5CB", accent: "#2D2926" },
  { slug: "slim-rfid-heritage-wallet", title: "Slim Heritage Wallet", sub: "Deccan Hide", shape: "carry", bg1: "#F4EDE6", bg2: "#DFD0C1", accent: "#5C3A24" },
  { slug: "deccan-chronograph-40mm", title: "Deccan Chronograph 40mm", sub: "Nizam Horology", shape: "watch", bg1: "#EFF1F4", bg2: "#D5DAE2", accent: "#1F2937" },
  { slug: "surya-automatic-dress-watch", title: "Surya Automatic 38mm", sub: "Nizam Horology", shape: "watch", bg1: "#F7F3EA", bg2: "#E5DBC5", accent: "#8C692A" },
  { slug: "agra-hand-lasted-sneakers", title: "Agra Leather Sneakers", sub: "Aravalli Craft", shape: "footwear", bg1: "#F5F3EE", bg2: "#E2DDD4", accent: "#3B342E" },
  { slug: "jodhpur-suede-chelsea-boots", title: "Jodhpur Chelsea Boots", sub: "Deccan Hide", shape: "footwear", bg1: "#F4EDE7", bg2: "#DFCFC2", accent: "#6B4228" },
];

const viewLabels = ["Studio Front View", "Detail & Craft Angle", "Editorial Showcase"];

for (const p of products) {
  for (let i = 1; i <= 3; i++) {
    fs.writeFileSync(
      path.join(prodDir, `${p.slug}-${i}.svg`),
      svgCard({
        bg1: p.bg1,
        bg2: p.bg2,
        accent: p.accent,
        title: p.title,
        subtitle: `${p.sub} · ${viewLabels[i - 1]}`,
        shape: p.shape,
        variant: i,
      })
    );
  }
}

console.log(`Generated ${categories.length} category assets and ${products.length * 3} product assets.`);
