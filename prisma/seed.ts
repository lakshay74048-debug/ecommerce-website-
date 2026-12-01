import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding KAIRA E-Commerce database...");

  // 1. Users (Admin + Demo Customer)
  const adminPasswordHash = await bcrypt.hash("Admin@123", 10);
  const customerPasswordHash = await bcrypt.hash("Customer@123", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@kaira.in" },
    update: {},
    create: {
      name: "Meera Kapoor (Admin)",
      email: "admin@kaira.in",
      mobile: "9811000001",
      passwordHash: adminPasswordHash,
      role: "ADMIN",
    },
  });

  const customer = await prisma.user.upsert({
    where: { email: "aarav@example.com" },
    update: {},
    create: {
      name: "Aarav Sharma",
      email: "aarav@example.com",
      mobile: "9876543210",
      passwordHash: customerPasswordHash,
      role: "CUSTOMER",
    },
  });

  const customer2 = await prisma.user.upsert({
    where: { email: "priya@example.com" },
    update: {},
    create: {
      name: "Priya Nair",
      email: "priya@example.com",
      mobile: "9820123456",
      passwordHash: customerPasswordHash,
      role: "CUSTOMER",
    },
  });

  // Saved addresses for Aarav
  const existingAddr = await prisma.address.findFirst({
    where: { userId: customer.id },
  });
  if (!existingAddr) {
    await prisma.address.createMany({
      data: [
        {
          userId: customer.id,
          label: "Home",
          fullName: "Aarav Sharma",
          phone: "9876543210",
          line1: "402, Lotus Crest, 12th Main Road",
          line2: "Indiranagar",
          city: "Bengaluru",
          state: "Karnataka",
          postalCode: "560038",
          country: "India",
          isDefault: true,
        },
        {
          userId: customer.id,
          label: "Work",
          fullName: "Aarav Sharma",
          phone: "9876543210",
          line1: "WeWork Galaxy, 43 Residency Road",
          line2: "Shanthala Nagar",
          city: "Bengaluru",
          state: "Karnataka",
          postalCode: "560025",
          country: "India",
          isDefault: false,
        },
      ],
    });
  }

  // 2. Categories
  const categoriesData = [
    {
      name: "Atelier Apparel",
      slug: "apparel",
      description: "Breathable Indian handloom linen, raw selvedge, and tailored everyday silhouettes.",
      image: "/images/categories/apparel.svg",
      displayOrder: 1,
    },
    {
      name: "Audio & Tech",
      slug: "audio-tech",
      description: "Precision-tuned wireless acoustics, spatial speakers, and tactile desk instruments.",
      image: "/images/categories/audio-tech.svg",
      displayOrder: 2,
    },
    {
      name: "Home & Living",
      slug: "home-living",
      description: "Kansa brass lighting, Chamba stoneware, and handwoven Himalayan throws.",
      image: "/images/categories/home-living.svg",
      displayOrder: 3,
    },
    {
      name: "Leather & Carry",
      slug: "leather-carry",
      description: "Vegetable-tanned full-grain travel weekender bags, totes, and heritage wallets.",
      image: "/images/categories/leather-carry.svg",
      displayOrder: 4,
    },
    {
      name: "Timepieces",
      slug: "timepieces",
      description: "Minimalist horology inspired by Deccan geometry and brushed architectural metals.",
      image: "/images/categories/timepieces.svg",
      displayOrder: 5,
    },
    {
      name: "Footwear",
      slug: "footwear",
      description: "Hand-lasted full-grain leather sneakers and suede Chelsea boots built in Agra.",
      image: "/images/categories/footwear.svg",
      displayOrder: 6,
    },
  ];

  const categoriesMap = new Map<string, string>();
  for (const cat of categoriesData) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: cat,
      create: cat,
    });
    categoriesMap.set(cat.slug, record.id);
  }

  // 3. Products (16 rich products)
  const productsData = [
    {
      name: "Terracotta Handloom Linen Overshirt",
      slug: "terracotta-linen-overshirt",
      sku: "KRA-APP-101",
      brand: "Jaipur Loom",
      categorySlug: "apparel",
      shortDescription: "100% European flax woven on pit looms in Jaipur with corozo nut buttons.",
      description:
        "Crafted from long-staple breathable linen woven in small batches, this relaxed overshirt transitions effortlessly from warm coastal afternoons to crisp evening dinners. Pre-washed with natural enzymes for a fluid drape.",
      price: 2799,
      mrp: 3499,
      stock: 24,
      lowStockThreshold: 5,
      sizes: ["S", "M", "L", "XL"],
      colors: [
        { name: "Terracotta", hex: "#C05633" },
        { name: "Ivory", hex: "#EFE8DC" },
        { name: "Olive", hex: "#4E5B3C" },
      ],
      highlights: [
        "185 GSM breathable pure linen",
        "Natural corozo nut buttons",
        "Twin chest utility pockets",
        "Pre-washed for zero shrinkage",
      ],
      isFeatured: true,
      isTrending: false,
      isBestSeller: true,
      isNewArrival: false,
      ratingAvg: 4.8,
      reviewCount: 3,
      soldCount: 142,
    },
    {
      name: "Indigo Raw Selvedge Chore Jacket",
      slug: "indigo-selvedge-chore-jacket",
      sku: "KRA-APP-102",
      brand: "KAIRA Studio",
      categorySlug: "apparel",
      shortDescription: "12oz natural indigo-dyed cotton canvas with antique brass rivets.",
      description:
        "Tailored for year-round layering, our Chore Jacket pairs heritage workwear proportions with deep natural indigo yarn that ages with rich character over every wear.",
      price: 4499,
      mrp: 5999,
      stock: 4,
      lowStockThreshold: 5,
      sizes: ["S", "M", "L", "XL"],
      colors: [
        { name: "Deep Indigo", hex: "#243652" },
        { name: "Charcoal", hex: "#2E2E2E" },
      ],
      highlights: [
        "12oz organic selvedge cotton",
        "Triple-stitched felled seams",
        "Interior passport & phone pocket",
      ],
      isFeatured: false,
      isTrending: true,
      isBestSeller: false,
      isNewArrival: true,
      ratingAvg: 4.9,
      reviewCount: 2,
      soldCount: 86,
    },
    {
      name: "Merino Breeze Crewneck Knit",
      slug: "merino-breeze-crewneck-knit",
      sku: "KRA-APP-103",
      brand: "KAIRA Studio",
      categorySlug: "apparel",
      shortDescription: "Ultra-fine 19.5-micron merino wool knit engineered for Indian winters.",
      description:
        "Temperature-regulating fine merino knit with saddle shoulders and ribbed cuffs. Light enough for AC offices, warm enough for northern evenings.",
      price: 3299,
      mrp: 3999,
      stock: 18,
      lowStockThreshold: 5,
      sizes: ["M", "L", "XL"],
      colors: [
        { name: "Oatmeal", hex: "#DDD2C0" },
        { name: "Espresso", hex: "#42332A" },
      ],
      highlights: [
        "100% Australian extra-fine merino",
        "Pill-resistant 12-gauge knit",
        "Machine washable cold cycle",
      ],
      isFeatured: true,
      isTrending: false,
      isBestSeller: false,
      isNewArrival: false,
      ratingAvg: 4.6,
      reviewCount: 1,
      soldCount: 64,
    },
    {
      name: "Sona ANC Studio Headphones",
      slug: "sona-anc-studio-headphones",
      sku: "KRA-AUD-201",
      brand: "Veda Acoustics",
      categorySlug: "audio-tech",
      shortDescription: "42dB hybrid active noise cancellation with 50-hour battery and lambskin memory foam.",
      description:
        "Engineered with custom 40mm beryllium-coated drivers for studio-grade tonal clarity, paired with brushed anodized aluminum yokes and multipoint Bluetooth 5.4.",
      price: 11999,
      mrp: 14999,
      stock: 15,
      lowStockThreshold: 5,
      sizes: ["One Size"],
      colors: [
        { name: "Matte Obsidian", hex: "#181818" },
        { name: "Warm Sand", hex: "#D6CBB9" },
      ],
      highlights: [
        "42dB adaptive hybrid ANC + Transparency mode",
        "50 hours playback + USB-C fast charge",
        "LDAC & aptX Adaptive lossless audio",
        "2-year India doorstep warranty",
      ],
      isFeatured: true,
      isTrending: true,
      isBestSeller: true,
      isNewArrival: false,
      ratingAvg: 4.9,
      reviewCount: 2,
      soldCount: 215,
    },
    {
      name: "Dhvani Spatial Desk Speaker",
      slug: "dhvani-spatial-desk-speaker",
      sku: "KRA-AUD-202",
      brand: "Veda Acoustics",
      categorySlug: "audio-tech",
      shortDescription: "Walnut-wrapped 60W stereo acoustic chamber with AirPlay 2 & Bluetooth.",
      description:
        "Sculpted in real American walnut veneer with tactile knurled brass volume dial. Fills mid-sized living rooms with warm, distortion-free acoustic presence.",
      price: 8499,
      mrp: 10999,
      stock: 3,
      lowStockThreshold: 5,
      sizes: ["One Size"],
      colors: [
        { name: "Walnut & Brass", hex: "#5C3D28" },
        { name: "Slate Black", hex: "#26282A" },
      ],
      highlights: [
        "60W Class-D bi-amplified acoustic architecture",
        "USB-C DAC, Optical & Bluetooth 5.3",
        "Machined solid brass rotary dial",
      ],
      isFeatured: true,
      isTrending: false,
      isBestSeller: false,
      isNewArrival: true,
      ratingAvg: 4.7,
      reviewCount: 1,
      soldCount: 53,
    },
    {
      name: "Tactile Aluminum Mechanical Keyboard",
      slug: "tactile-aluminum-keyboard",
      sku: "KRA-AUD-203",
      brand: "KAIRA Studio",
      categorySlug: "audio-tech",
      shortDescription: "CNC-milled 75% gasket-mounted wireless mechanical keyboard with PBT keycaps.",
      description:
        "Built for deep focus and effortless typing flow. Features hot-swappable tactile switches, tri-mode wireless connectivity, and acoustic Poron dampening.",
      price: 7299,
      mrp: 8999,
      stock: 22,
      lowStockThreshold: 5,
      sizes: ["75% Compact"],
      colors: [
        { name: "Anodized Silver", hex: "#C8CCD0" },
        { name: "Graphite", hex: "#2E353D" },
      ],
      highlights: [
        "Full CNC 6063 aluminum chassis",
        "Hot-swappable pre-lubed tactile switches",
        "4000mAh battery · Mac & Windows toggle",
      ],
      isFeatured: false,
      isTrending: true,
      isBestSeller: false,
      isNewArrival: true,
      ratingAvg: 4.8,
      reviewCount: 1,
      soldCount: 98,
    },
    {
      name: "Kansa Brass Desk Lamp",
      slug: "kansa-brass-desk-lamp",
      sku: "KRA-HOM-301",
      brand: "Aravalli Craft",
      categorySlug: "home-living",
      shortDescription: "Spun solid brass architectural task lamp with stepless warm dimming.",
      description:
        "Hand-finished by metalworkers in Moradabad, this balanced dome lamp casts a glare-free 2700K pool of warm illumination across study tables and reading corners.",
      price: 4999,
      mrp: 6499,
      stock: 11,
      lowStockThreshold: 4,
      sizes: ["Standard"],
      colors: [
        { name: "Brushed Brass", hex: "#B88C38" },
        { name: "Aged Bronze", hex: "#5C4938" },
      ],
      highlights: [
        "100% solid spun brass shade & weighted base",
        "Integrated 2700K high-CRI LED module",
        "Braided cotton cord with brass rotary dimmer",
      ],
      isFeatured: true,
      isTrending: false,
      isBestSeller: true,
      isNewArrival: false,
      ratingAvg: 4.9,
      reviewCount: 1,
      soldCount: 119,
    },
    {
      name: "Chamba Stoneware Pour-Over Set",
      slug: "chamba-stoneware-pour-over-set",
      sku: "KRA-HOM-302",
      brand: "Aravalli Craft",
      categorySlug: "home-living",
      shortDescription: "Wheel-thrown matte stoneware dripper, 500ml carafe & 2 tasting cups.",
      description:
        "High-fired at 1240°C for superior heat retention during morning Chikmagalur pour-over rituals. Finished in raw speckled mineral glaze.",
      price: 2199,
      mrp: 2799,
      stock: 30,
      lowStockThreshold: 6,
      sizes: ["500ml Set"],
      colors: [
        { name: "Speckled Sand", hex: "#DDD3C4" },
        { name: "Basalt Black", hex: "#2D2E2C" },
      ],
      highlights: [
        "Lead-free food-safe stoneware",
        "Dishwasher & microwave safe",
        "Includes 40 unbleached paper filters",
      ],
      isFeatured: false,
      isTrending: true,
      isBestSeller: false,
      isNewArrival: true,
      ratingAvg: 4.7,
      reviewCount: 1,
      soldCount: 134,
    },
    {
      name: "Kullu Handwoven Merino Throw",
      slug: "kullu-handwoven-merino-throw",
      sku: "KRA-HOM-303",
      brand: "Jaipur Loom",
      categorySlug: "home-living",
      shortDescription: "Artisanal Himalayan loom-woven wool throw with hand-knotted fringes.",
      description:
        "Woven on traditional wooden pit looms with soft merino yarn and subtle geometric borders. Adds tactile warmth to sofas, reading chairs, and beds.",
      price: 3699,
      mrp: 4599,
      stock: 14,
      lowStockThreshold: 5,
      sizes: ["150 x 220 cm"],
      colors: [
        { name: "Saffron Mist", hex: "#C87846" },
        { name: "Natural Ecru", hex: "#E9E1D4" },
      ],
      highlights: [
        "Pure Himalayan wool & cotton blend",
        "Hand-knotted tassel finish",
        "Ethically crafted by artisan cooperatives",
      ],
      isFeatured: true,
      isTrending: false,
      isBestSeller: false,
      isNewArrival: false,
      ratingAvg: 4.8,
      reviewCount: 1,
      soldCount: 72,
    },
    {
      name: "Deccan Full-Grain Weekender Duffel",
      slug: "deccan-full-grain-weekender",
      sku: "KRA-LTH-401",
      brand: "Deccan Hide",
      categorySlug: "leather-carry",
      shortDescription: "42L vegetable-tanned full-grain leather cabin duffel with brass hardware.",
      description:
        "Designed to meet domestic and international cabin baggage limits while carrying four days of essentials. Lined in heavy organic cotton twill with padded 16-inch laptop sleeve.",
      price: 9499,
      mrp: 12499,
      stock: 8,
      lowStockThreshold: 4,
      sizes: ["42L Cabin"],
      colors: [
        { name: "Cognac Tan", hex: "#8B4E24" },
        { name: "Espresso", hex: "#3A281E" },
      ],
      highlights: [
        "100% full-grain vegetable-tanned hide",
        "YKK Excella solid brass zippers",
        "Detachable padded shoulder strap & luggage pass-through",
      ],
      isFeatured: true,
      isTrending: false,
      isBestSeller: true,
      isNewArrival: false,
      ratingAvg: 4.9,
      reviewCount: 2,
      soldCount: 163,
    },
    {
      name: "Bandra Minimalist Laptop Tote",
      slug: "bandra-minimalist-laptop-tote",
      sku: "KRA-LTH-402",
      brand: "Deccan Hide",
      categorySlug: "leather-carry",
      shortDescription: "Structured everyday leather tote fitting up to 16-inch laptops.",
      description:
        "Clean architectural silhouette with reinforced rolled handles, magnetic closure, and dedicated compartments for chargers, notebooks, and bottles.",
      price: 5899,
      mrp: 7499,
      stock: 16,
      lowStockThreshold: 5,
      sizes: ["14-inch", "16-inch"],
      colors: [
        { name: "Saddle Brown", hex: "#764628" },
        { name: "Jet Black", hex: "#1B1B1B" },
      ],
      highlights: [
        "Supple pebbled top-grain leather",
        "Microfiber-lined laptop compartment",
        "5 brass base studs for protection",
      ],
      isFeatured: false,
      isTrending: true,
      isBestSeller: false,
      isNewArrival: true,
      ratingAvg: 4.7,
      reviewCount: 1,
      soldCount: 91,
    },
    {
      name: "Slim RFID Heritage Bifold Wallet",
      slug: "slim-rfid-heritage-wallet",
      sku: "KRA-LTH-403",
      brand: "Deccan Hide",
      categorySlug: "leather-carry",
      shortDescription: "Ultra-slim 8-card RFID-shielded bifold with full-length INR note sleeve.",
      description:
        "Skived to half the bulk of conventional wallets while comfortably holding ₹500 notes flat alongside 8 cards and quick-pull ID window.",
      price: 1699,
      mrp: 2199,
      stock: 42,
      lowStockThreshold: 8,
      sizes: ["Standard"],
      colors: [
        { name: "Chestnut", hex: "#6F3F24" },
        { name: "Olive Hide", hex: "#434A34" },
      ],
      highlights: [
        "Integrated RFID-blocking copper mesh",
        "Hand-burnished waxed edges",
        "Gift boxed in cotton dust pouch",
      ],
      isFeatured: false,
      isTrending: false,
      isBestSeller: true,
      isNewArrival: false,
      ratingAvg: 4.8,
      reviewCount: 1,
      soldCount: 280,
    },
    {
      name: "Deccan Chronograph 40mm Watch",
      slug: "deccan-chronograph-40mm",
      sku: "KRA-TMP-501",
      brand: "Nizam Horology",
      categorySlug: "timepieces",
      shortDescription: "Sapphire-crystal meca-quartz chronograph in 316L brushed steel.",
      description:
        "Inspired by mid-century observatory instruments, featuring recessed twin sub-dials, anti-reflective sapphire glass, and quick-release Italian leather straps.",
      price: 14999,
      mrp: 18999,
      stock: 2,
      lowStockThreshold: 4,
      sizes: ["40mm"],
      colors: [
        { name: "Ivory Dial & Tan", hex: "#E8DFCF" },
        { name: "Midnight Dial & Steel", hex: "#1F2937" },
      ],
      highlights: [
        "Seiko VK64 Meca-Quartz chronograph movement",
        "Domed sapphire crystal with AR coating",
        "5 ATM water resistance · 316L steel case",
      ],
      isFeatured: true,
      isTrending: false,
      isBestSeller: true,
      isNewArrival: false,
      ratingAvg: 4.9,
      reviewCount: 2,
      soldCount: 112,
    },
    {
      name: "Surya Automatic Dress Watch",
      slug: "surya-automatic-dress-watch",
      sku: "KRA-TMP-502",
      brand: "Nizam Horology",
      categorySlug: "timepieces",
      shortDescription: "24-jewel exhibition-caseback automatic timepiece in slim 38mm profile.",
      description:
        "Powered by natural wrist motion with a 42-hour power reserve and sunburst radial indices that catch warm evening light.",
      price: 18499,
      mrp: 22999,
      stock: 7,
      lowStockThreshold: 3,
      sizes: ["38mm"],
      colors: [
        { name: "Sunburst Gold", hex: "#B88C38" },
        { name: "Slate Blue", hex: "#354A5E" },
      ],
      highlights: [
        "Miyota 9039 high-beat automatic movement",
        "Sapphire front & exhibition caseback",
        "Quick-release butterfly clasp strap",
      ],
      isFeatured: false,
      isTrending: false,
      isBestSeller: false,
      isNewArrival: true,
      ratingAvg: 4.8,
      reviewCount: 1,
      soldCount: 47,
    },
    {
      name: "Agra Hand-Lasted Leather Sneakers",
      slug: "agra-hand-lasted-sneakers",
      sku: "KRA-FTW-601",
      brand: "Aravalli Craft",
      categorySlug: "footwear",
      shortDescription: "Full-grain calfskin court sneakers with Margom-grade stitched cupsole.",
      description:
        "Hand-lasted in Agra using breathable vegetable-tanned leather lining and dual-density Ortholite footbeds for all-day city walking comfort.",
      price: 5499,
      mrp: 6999,
      stock: 19,
      lowStockThreshold: 5,
      sizes: ["UK 7", "UK 8", "UK 9", "UK 10", "UK 11"],
      colors: [
        { name: "Chalk White", hex: "#F2EFE9" },
        { name: "Espresso Suede", hex: "#4A3728" },
      ],
      highlights: [
        "Supple full-grain leather upper & lining",
        "Sidewall-stitched natural rubber cupsole",
        "Waxed organic cotton flat laces",
      ],
      isFeatured: false,
      isTrending: true,
      isBestSeller: true,
      isNewArrival: false,
      ratingAvg: 4.7,
      reviewCount: 1,
      soldCount: 175,
    },
    {
      name: "Jodhpur Suede Chelsea Boots",
      slug: "jodhpur-suede-chelsea-boots",
      sku: "KRA-FTW-602",
      brand: "Deccan Hide",
      categorySlug: "footwear",
      shortDescription: "Water-repellent Italian suede Chelsea boots with Goodyear-welted sole.",
      description:
        "Timeless sleek almond-toe silhouette crafted with elastic side gussets, leather storm welt, and high-grip commando micro-stud outsole.",
      price: 6999,
      mrp: 8999,
      stock: 9,
      lowStockThreshold: 4,
      sizes: ["UK 7", "UK 8", "UK 9", "UK 10"],
      colors: [
        { name: "Snuff Suede", hex: "#8B5A36" },
        { name: "Charcoal Suede", hex: "#383838" },
      ],
      highlights: [
        "Hydro-treated water-resistant suede",
        "Resoleable stitched welt construction",
        "Cushioned calfskin heel bed",
      ],
      isFeatured: false,
      isTrending: false,
      isBestSeller: false,
      isNewArrival: true,
      ratingAvg: 4.8,
      reviewCount: 1,
      soldCount: 68,
    },
  ];

  const productsMap = new Map<string, { id: string; price: number; mrp: number; name: string; slug: string; sku: string; image: string }>();

  for (const p of productsData) {
    const discountPercent = Math.round(((p.mrp - p.price) / p.mrp) * 100);
    const images = [
      `/images/products/${p.slug}-1.svg`,
      `/images/products/${p.slug}-2.svg`,
      `/images/products/${p.slug}-3.svg`,
    ];
    const categoryId = categoriesMap.get(p.categorySlug)!;
    const record = await prisma.product.upsert({
      where: { slug: p.slug },
      update: {
        name: p.name,
        sku: p.sku,
        brand: p.brand,
        shortDescription: p.shortDescription,
        description: p.description,
        price: p.price,
        mrp: p.mrp,
        discountPercent,
        stock: p.stock,
        lowStockThreshold: p.lowStockThreshold,
        images: JSON.stringify(images),
        variants: JSON.stringify({ sizes: p.sizes, colors: p.colors }),
        highlights: JSON.stringify(p.highlights),
        isFeatured: p.isFeatured,
        isTrending: p.isTrending,
        isBestSeller: p.isBestSeller,
        isNewArrival: p.isNewArrival,
        ratingAvg: p.ratingAvg,
        reviewCount: p.reviewCount,
        soldCount: p.soldCount,
        categoryId,
      },
      create: {
        name: p.name,
        slug: p.slug,
        sku: p.sku,
        brand: p.brand,
        shortDescription: p.shortDescription,
        description: p.description,
        price: p.price,
        mrp: p.mrp,
        discountPercent,
        stock: p.stock,
        lowStockThreshold: p.lowStockThreshold,
        images: JSON.stringify(images),
        variants: JSON.stringify({ sizes: p.sizes, colors: p.colors }),
        highlights: JSON.stringify(p.highlights),
        isFeatured: p.isFeatured,
        isTrending: p.isTrending,
        isBestSeller: p.isBestSeller,
        isNewArrival: p.isNewArrival,
        ratingAvg: p.ratingAvg,
        reviewCount: p.reviewCount,
        soldCount: p.soldCount,
        categoryId,
      },
    });
    productsMap.set(p.slug, {
      id: record.id,
      price: record.price,
      mrp: record.mrp,
      name: record.name,
      slug: record.slug,
      sku: record.sku,
      image: images[0],
    });
  }

  // 4. Reviews
  const existingReviews = await prisma.review.count();
  if (existingReviews === 0) {
    const sampleReviews = [
      {
        slug: "terracotta-linen-overshirt",
        authorName: "Rohan Malhotra",
        rating: 5,
        title: "Best breathable linen for humid weather",
        comment: "Wore this in Mumbai and Goa all week. The drape is structured yet airy, and the terracotta tone looks rich in person.",
        isVerifiedPurchase: true,
      },
      {
        slug: "terracotta-linen-overshirt",
        authorName: "Ananya Deshmukh",
        rating: 5,
        title: "Gifted to my husband — superb tailoring",
        comment: "Stitching quality and corozo buttons feel truly luxury-grade. Ordered size L and the fit is spot on.",
        isVerifiedPurchase: true,
      },
      {
        slug: "terracotta-linen-overshirt",
        authorName: "Vikramaditya Rao",
        rating: 4,
        title: "Great fabric weight",
        comment: "185 GSM is the sweet spot—not see-through at all. Delivery to Hyderabad arrived in 48 hours.",
        isVerifiedPurchase: true,
      },
      {
        slug: "sona-anc-studio-headphones",
        authorName: "Siddharth Verma",
        rating: 5,
        title: "Silences Bengaluru traffic effortlessly",
        comment: "ANC rivals headphones twice this price. Multipoint switching between my MacBook and Pixel is instant.",
        isVerifiedPurchase: true,
      },
      {
        slug: "sona-anc-studio-headphones",
        authorName: "Kavya Iyer",
        rating: 5,
        title: "Balanced soundstage and zero ear fatigue",
        comment: "Wore them for a 6-hour flight to Singapore without any clamp pressure. The warm sand colorway looks gorgeous.",
        isVerifiedPurchase: true,
      },
      {
        slug: "deccan-full-grain-weekender",
        authorName: "Aarav Sharma",
        rating: 5,
        title: "Ages like an heirloom piece",
        comment: "Took this on three work trips already. The brass zippers glide smoothly and the leather patina is already developing nicely.",
        isVerifiedPurchase: true,
      },
      {
        slug: "deccan-chronograph-40mm",
        authorName: "Karan Johar",
        rating: 5,
        title: "Crisp dial & reliable sweep",
        comment: "The sapphire AR coating makes the ivory dial super legible outdoors. Easily my most complimented watch.",
        isVerifiedPurchase: true,
      },
      {
        slug: "kansa-brass-desk-lamp",
        authorName: "Meera Krishnan",
        rating: 5,
        title: "Warm glow for late-night reading",
        comment: "Heavy solid brass base feels premium and stable. The stepless rotary dimmer is super satisfying to use.",
        isVerifiedPurchase: true,
      },
    ];

    for (const r of sampleReviews) {
      const prod = productsMap.get(r.slug);
      if (prod) {
        await prisma.review.create({
          data: {
            productId: prod.id,
            userId: customer.id,
            authorName: r.authorName,
            rating: r.rating,
            title: r.title,
            comment: r.comment,
            isVerifiedPurchase: r.isVerifiedPurchase,
          },
        });
      }
    }
  }

  // 5. Coupons
  const couponsData = [
    {
      code: "KAIRA10",
      description: "Flat 10% off on orders above ₹1,500 (max ₹1,500)",
      discountType: "PERCENTAGE",
      discountValue: 10,
      minOrderAmount: 1500,
      maxDiscount: 1500,
      usageLimit: 500,
      usedCount: 42,
      isActive: true,
    },
    {
      code: "FESTIVE20",
      description: "20% Festive Edit savings on orders above ₹5,000 (max ₹2,500)",
      discountType: "PERCENTAGE",
      discountValue: 20,
      minOrderAmount: 5000,
      maxDiscount: 2500,
      usageLimit: 200,
      usedCount: 19,
      isActive: true,
    },
    {
      code: "WELCOME500",
      description: "Flat ₹500 off on your first order above ₹2,499",
      discountType: "FLAT",
      discountValue: 500,
      minOrderAmount: 2499,
      maxDiscount: null,
      usageLimit: 1000,
      usedCount: 87,
      isActive: true,
    },
  ];

  for (const c of couponsData) {
    await prisma.coupon.upsert({
      where: { code: c.code },
      update: c,
      create: c,
    });
  }

  // 6. Seed Wishlist for Aarav
  const sona = productsMap.get("sona-anc-studio-headphones");
  const lamp = productsMap.get("kansa-brass-desk-lamp");
  if (sona && lamp) {
    await prisma.wishlistItem.upsert({
      where: { userId_productId: { userId: customer.id, productId: sona.id } },
      update: {},
      create: { userId: customer.id, productId: sona.id },
    });
    await prisma.wishlistItem.upsert({
      where: { userId_productId: { userId: customer.id, productId: lamp.id } },
      update: {},
      create: { userId: customer.id, productId: lamp.id },
    });
  }

  // 7. Seed Realistic Orders for Analytics, Order Tracking & Returns Management
  const existingOrders = await prisma.order.count();
  if (existingOrders === 0 && sona && lamp) {
    const linen = productsMap.get("terracotta-linen-overshirt")!;
    const duffel = productsMap.get("deccan-full-grain-weekender")!;
    const watch = productsMap.get("deccan-chronograph-40mm")!;
    const sneakers = productsMap.get("agra-hand-lasted-sneakers")!;

    const now = Date.now();
    const daysAgo = (d: number) => new Date(now - d * 86400000);

    const addr1 = JSON.stringify({
      fullName: "Aarav Sharma",
      phone: "9876543210",
      line1: "402, Lotus Crest, 12th Main Road",
      line2: "Indiranagar",
      city: "Bengaluru",
      state: "Karnataka",
      postalCode: "560038",
      country: "India",
    });

    const addr2 = JSON.stringify({
      fullName: "Priya Nair",
      phone: "9820123456",
      line1: "14B Sea Breeze Apartments, Pali Hill",
      line2: "Bandra West",
      city: "Mumbai",
      state: "Maharashtra",
      postalCode: "400050",
      country: "India",
    });

    const ordersSeed = [
      {
        orderNumber: "KRA-20261125-1001",
        userId: customer.id,
        guestEmail: "aarav@example.com",
        guestPhone: "9876543210",
        shippingAddress: addr1,
        billingAddress: addr1,
        status: "DELIVERED",
        trackingNumber: "BLUEDART-88492011",
        courierName: "BlueDart Express",
        paymentMethod: "UPI",
        paymentStatus: "PAID",
        gatewayProvider: "RAZORPAY_DEMO",
        gatewayOrderId: "order_demo_1001",
        gatewayPaymentId: "pay_demo_1001",
        paymentMaskedRef: "UPI · aarav@okicici",
        subtotal: sona.price,
        productDiscount: sona.mrp - sona.price,
        couponCode: "KAIRA10",
        couponDiscount: 1200,
        shippingFee: 0,
        codFee: 0,
        taxAmount: Math.round((sona.price - 1200) * 0.107),
        totalAmount: sona.price - 1200,
        returnStatus: "NONE",
        timeline: JSON.stringify([
          { status: "PLACED", timestamp: daysAgo(6).toISOString(), note: "Order placed via UPI" },
          { status: "CONFIRMED", timestamp: daysAgo(6).toISOString(), note: "Payment verified by Razorpay" },
          { status: "PACKED", timestamp: daysAgo(5).toISOString(), note: "Quality checked & packed at Bengaluru hub" },
          { status: "SHIPPED", timestamp: daysAgo(4).toISOString(), note: "Dispatched via BlueDart Express" },
          { status: "DELIVERED", timestamp: daysAgo(2).toISOString(), note: "Delivered to Indiranagar, Bengaluru" },
        ]),
        createdAt: daysAgo(6),
        item: { ...sona, quantity: 1, variantSummary: "One Size · Matte Obsidian" },
      },
      {
        orderNumber: "KRA-20261129-1002",
        userId: customer.id,
        guestEmail: "aarav@example.com",
        guestPhone: "9876543210",
        shippingAddress: addr1,
        billingAddress: addr1,
        status: "SHIPPED",
        trackingNumber: "DLV-77412098",
        courierName: "Delhivery Air",
        paymentMethod: "CARD",
        paymentStatus: "PAID",
        gatewayProvider: "RAZORPAY_DEMO",
        gatewayOrderId: "order_demo_1002",
        gatewayPaymentId: "pay_demo_1002",
        paymentMaskedRef: "Visa •••• 4242",
        subtotal: linen.price + lamp.price,
        productDiscount: (linen.mrp - linen.price) + (lamp.mrp - lamp.price),
        couponCode: null,
        couponDiscount: 0,
        shippingFee: 0,
        codFee: 0,
        taxAmount: Math.round((linen.price + lamp.price) * 0.107),
        totalAmount: linen.price + lamp.price,
        returnStatus: "NONE",
        timeline: JSON.stringify([
          { status: "PLACED", timestamp: daysAgo(2).toISOString(), note: "Order placed via Card" },
          { status: "CONFIRMED", timestamp: daysAgo(2).toISOString(), note: "Payment authorized" },
          { status: "PACKED", timestamp: daysAgo(1).toISOString(), note: "Packed in eco-kraft box" },
          { status: "SHIPPED", timestamp: daysAgo(1).toISOString(), note: "In transit via Delhivery Air" },
        ]),
        createdAt: daysAgo(2),
        item: { ...linen, quantity: 1, variantSummary: "L · Terracotta" },
      },
      {
        orderNumber: "KRA-20261122-1003",
        userId: customer2.id,
        guestEmail: "priya@example.com",
        guestPhone: "9820123456",
        shippingAddress: addr2,
        billingAddress: addr2,
        status: "DELIVERED",
        trackingNumber: "BLUEDART-88491005",
        courierName: "BlueDart Express",
        paymentMethod: "NETBANKING",
        paymentStatus: "PAID",
        gatewayProvider: "RAZORPAY_DEMO",
        gatewayOrderId: "order_demo_1003",
        gatewayPaymentId: "pay_demo_1003",
        paymentMaskedRef: "HDFC NetBanking",
        subtotal: duffel.price,
        productDiscount: duffel.mrp - duffel.price,
        couponCode: "FESTIVE20",
        couponDiscount: 1900,
        shippingFee: 0,
        codFee: 0,
        taxAmount: Math.round((duffel.price - 1900) * 0.107),
        totalAmount: duffel.price - 1900,
        returnStatus: "REQUESTED",
        returnReason: "Prefer Espresso color instead of Cognac Tan",
        refundAmount: 0,
        timeline: JSON.stringify([
          { status: "PLACED", timestamp: daysAgo(9).toISOString(), note: "Order placed" },
          { status: "CONFIRMED", timestamp: daysAgo(9).toISOString(), note: "Payment verified" },
          { status: "SHIPPED", timestamp: daysAgo(7).toISOString(), note: "Shipped via BlueDart" },
          { status: "DELIVERED", timestamp: daysAgo(5).toISOString(), note: "Delivered to Mumbai" },
        ]),
        createdAt: daysAgo(9),
        item: { ...duffel, quantity: 1, variantSummary: "42L Cabin · Cognac Tan" },
      },
      {
        orderNumber: "KRA-20261130-1004",
        userId: customer2.id,
        guestEmail: "priya@example.com",
        guestPhone: "9820123456",
        shippingAddress: addr2,
        billingAddress: addr2,
        status: "CONFIRMED",
        trackingNumber: null,
        courierName: null,
        paymentMethod: "COD",
        paymentStatus: "COD_PENDING",
        gatewayProvider: "COD",
        gatewayOrderId: null,
        gatewayPaymentId: null,
        paymentMaskedRef: "Cash on Delivery",
        subtotal: sneakers.price,
        productDiscount: sneakers.mrp - sneakers.price,
        couponCode: "WELCOME500",
        couponDiscount: 500,
        shippingFee: 0,
        codFee: 49,
        taxAmount: Math.round((sneakers.price - 500) * 0.107),
        totalAmount: sneakers.price - 500 + 49,
        returnStatus: "NONE",
        timeline: JSON.stringify([
          { status: "PLACED", timestamp: daysAgo(1).toISOString(), note: "COD order placed" },
          { status: "CONFIRMED", timestamp: daysAgo(1).toISOString(), note: "Confirmed via WhatsApp verification" },
        ]),
        createdAt: daysAgo(1),
        item: { ...sneakers, quantity: 1, variantSummary: "UK 8 · Chalk White" },
      },
      {
        orderNumber: "KRA-20261127-1005",
        userId: null,
        guestEmail: "vikram.guest@example.com",
        guestPhone: "9900112233",
        shippingAddress: addr1,
        billingAddress: addr1,
        status: "PACKED",
        trackingNumber: null,
        courierName: null,
        paymentMethod: "WALLET",
        paymentStatus: "PAID",
        gatewayProvider: "RAZORPAY_DEMO",
        gatewayOrderId: "order_demo_1005",
        gatewayPaymentId: "pay_demo_1005",
        paymentMaskedRef: "Amazon Pay Wallet",
        subtotal: watch.price,
        productDiscount: watch.mrp - watch.price,
        couponCode: null,
        couponDiscount: 0,
        shippingFee: 0,
        codFee: 0,
        taxAmount: Math.round(watch.price * 0.107),
        totalAmount: watch.price,
        returnStatus: "NONE",
        timeline: JSON.stringify([
          { status: "PLACED", timestamp: daysAgo(4).toISOString(), note: "Guest order placed" },
          { status: "CONFIRMED", timestamp: daysAgo(4).toISOString(), note: "Payment verified" },
          { status: "PACKED", timestamp: daysAgo(3).toISOString(), note: "Watch serialized & packed" },
        ]),
        createdAt: daysAgo(4),
        item: { ...watch, quantity: 1, variantSummary: "40mm · Ivory Dial & Tan" },
      },
    ];

    for (const o of ordersSeed) {
      const { item, ...orderData } = o;
      const created = await prisma.order.create({
        data: {
          ...orderData,
          items: {
            create: [
              {
                productId: item.id,
                productName: item.name,
                productSlug: item.slug,
                productImage: item.image,
                sku: item.sku,
                variantSummary: item.variantSummary,
                quantity: item.quantity,
                unitPrice: item.price,
                mrp: item.mrp,
                totalPrice: item.price * item.quantity,
              },
            ],
          },
        },
      });

      await prisma.notificationLog.create({
        data: {
          userId: orderData.userId,
          orderId: created.id,
          channel: "EMAIL",
          recipient: orderData.guestEmail || "customer@kaira.in",
          subject: `Order Confirmed: ${orderData.orderNumber}`,
          message: `Thank you for shopping with KAIRA! Your order ${orderData.orderNumber} for ₹${orderData.totalAmount.toLocaleString("en-IN")} is ${orderData.status}.`,
          status: "SENT",
        },
      });
    }
  }

  console.log("Seed complete! Admin: admin@kaira.in / Admin@123 | Customer: aarav@example.com / Customer@123");
  void admin;
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
