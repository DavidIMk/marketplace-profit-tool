import type {
  CategoryOption,
  GratisOngkirClass,
  Inputs,
  MarketplaceConfig,
  MarketplaceId,
  SelectOption,
  Selections,
  ToggleConfig,
} from "./types";

/* -------------------------------------------------------------------------- */
/*  Shopee — sourced from seller.shopee.co.id/edu/article/3489 (2026)          */
/* -------------------------------------------------------------------------- */

const SHOPEE_CATEGORIES: CategoryOption[] = [
  { value: "fashion", label: "Fashion & Aksesoris", std: 10.0, mall: 11.7 },
  { value: "fmcg", label: "FMCG, Makanan & Minuman", std: 10.0, mall: 11.7 },
  {
    value: "home",
    label: "Perlengkapan Rumah & Mainan",
    std: 10.0,
    mall: 11.7,
  },
  {
    value: "beauty",
    label: "Kosmetik & Perawatan Kulit",
    std: 9.5,
    mall: 10.45,
  },
  {
    value: "electronics",
    label: "Elektronik & Gadget Umum",
    std: 9.0,
    mall: 10.2,
  },
  {
    value: "health",
    label: "Suplemen & Makanan Kesehatan",
    std: 6.75,
    mall: 7.7,
  },
  {
    value: "baby",
    label: "Susu Formula & Perlengkapan Bayi",
    std: 6.5,
    mall: 7.2,
  },
  {
    value: "highend",
    label: "Elektronik High-End (HP, Laptop)",
    std: 5.25,
    mall: 6.2,
  },
  { value: "jewelry", label: "Logam Mulia & Perhiasan", std: 4.25, mall: 4.7 },
  {
    value: "special",
    label: "Kategori Khusus (E-Money, Tiket)",
    std: 2.5,
    mall: 2.5,
  },
];

// Gratis Ongkir XTRA service fee classes (per product type, all capped at
// Rp40.000). Source: seller.shopee.co.id/edu/article/24877 (efektif 1 Nov 2025).
export const SHOPEE_GO_CLASSES: GratisOngkirClass[] = [
  { value: "A", rate: 1.0 },
  { value: "B", rate: 2.0 },
  { value: "C", rate: 3.5 },
  { value: "D", rate: 5.5 },
  { value: "E", rate: 6.0 },
  { value: "F", rate: 6.5 },
  { value: "G", rate: 7.5 },
  { value: "H", rate: 8.0 },
];

export const DEFAULT_GO_CLASS = "F";

/* -------------------------------------------------------------------------- */
/*  Tokopedia & TikTok Shop — unified since 18 May 2026                        */
/*  Source: seller-id.tokopedia.com (Biaya Komisi Platform)                    */
/* -------------------------------------------------------------------------- */

// `std`     = Platform Commission (Marketplace / non-Mall), range 2,5–10%.
// `mall`    = Platform Commission (Mall), range 2,5–12,2%.
// `dynamic` = Dynamic Commission Fee, range 3–8% (capped Rp650.000/item).
// Per-category figures are representative estimates; official rates live in the
// Tokopedia/TikTok Shop "Biaya Komisi Platform" PDF.
const TOKOTIKTOK_CATEGORIES: CategoryOption[] = [
  {
    value: "fashion",
    label: "Fashion (Pakaian Pria & Wanita)",
    std: 9.5,
    mall: 11.5,
    dynamic: 8.0,
  },
  {
    value: "kids_fashion",
    label: "Fashion Anak",
    std: 9.0,
    mall: 11.0,
    dynamic: 7.5,
  },
  {
    value: "shoes_bags",
    label: "Sepatu, Tas & Aksesoris",
    std: 9.5,
    mall: 11.5,
    dynamic: 6.0,
  },
  {
    value: "beauty",
    label: "Kecantikan & Perawatan Diri",
    std: 9.0,
    mall: 11.0,
    dynamic: 5.0,
  },
  {
    value: "mom_baby",
    label: "Ibu & Bayi",
    std: 9.0,
    mall: 11.0,
    dynamic: 4.0,
  },
  {
    value: "fmcg",
    label: "FMCG, Makanan & Minuman",
    std: 8.0,
    mall: 9.5,
    dynamic: 4.0,
  },
  {
    value: "home",
    label: "Rumah Tangga, Hobi & Lifestyle",
    std: 9.0,
    mall: 11.0,
    dynamic: 5.0,
  },
  {
    value: "electronics",
    label: "Handphone & Elektronik",
    std: 3.0,
    mall: 4.5,
    dynamic: 4.0,
  },
  {
    value: "computers",
    label: "Komputer & Peralatan Kantor",
    std: 4.0,
    mall: 5.5,
    dynamic: 4.0,
  },
  {
    value: "auto_digital",
    label: "Otomotif & Produk Digital",
    std: 2.5,
    mall: 4.0,
    dynamic: 4.0,
  },
];

const TOKOTIKTOK_SELLER_TYPES: SelectOption[] = [
  {
    value: "marketplace",
    label: "Marketplace (Non-Mall)",
    hint: "Komisi platform standar",
  },
  {
    value: "mall",
    label: "Mall",
    hint: "Komisi lebih tinggi + biaya pembayaran 1,8%",
  },
];

const TOKOTIKTOK_PROGRAMS: ToggleConfig[] = [
  {
    key: "growthXtra",
    label: "Program Growth Xtra",
    hint: "≈ 3% biaya layanan (2–4% per kategori)",
    rate: 3.0,
  },
  {
    key: "preOrder",
    label: "Produk Pre-Order",
    hint: "3% biaya layanan",
    rate: 3.0,
  },
];

const TOKOTIKTOK_DISCLAIMER =
  "Sejak 18 Mei 2026 struktur biaya Tokopedia & TikTok Shop disatukan: Komisi Platform per kategori (Marketplace 2,5–10% / Mall 2,5–12,2%) + Komisi Dinamis (3–8%, maks. Rp650.000) + Biaya Proses Pesanan Rp1.250. Persentase per kategori di sini adalah estimasi — rincian resmi ada pada PDF Biaya Komisi Platform di seller-id.tokopedia.com.";

/* -------------------------------------------------------------------------- */
/*  Marketplaces                                                               */
/* -------------------------------------------------------------------------- */

export const MARKETPLACES: Record<MarketplaceId, MarketplaceConfig> = {
  shopee: {
    id: "shopee",
    name: "Shopee",
    short: "Shopee",
    tagline: "Biaya admin per kategori, program XTRA & biaya proses pesanan.",
    gradient: "from-orange-500 to-rose-500",
    disclaimer:
      "Tarif Shopee mengacu pada Pusat Edukasi Penjual Shopee (biaya admin per kategori & biaya layanan Gratis Ongkir XTRA Kelas A–H, 2026). Hasil bersifat estimasi — verifikasi tarif terbaru sesuai kategori & tipe toko Anda.",
    categories: SHOPEE_CATEGORIES,
    sellerTypeLabel: "Tipe Penjual",
    sellerTypes: [
      {
        value: "non_star_new",
        label: "Non-Star Baru (≤50 pesanan / ≤6 bln)",
        hint: "Bebas biaya admin & biaya proses pesanan",
      },
      {
        value: "non_star",
        label: "Non-Star (>50 pesanan)",
        hint: "Biaya admin per kategori",
      },
      {
        value: "star",
        label: "Star / Star+",
        hint: "Biaya admin per kategori",
      },
      {
        value: "mall",
        label: "Shopee Mall",
        hint: "Biaya admin lebih tinggi + biaya pembayaran 1,8%",
      },
    ],
    programs: [
      {
        key: "gratisOngkir",
        label: "Gratis Ongkir XTRA",
        hint: "Tarif per kategori · maks. Rp40.000",
        rate: 4.0,
        cap: 40000,
      },
      {
        key: "promoXtra",
        label: "Promo XTRA",
        hint: "4,5% · maks. Rp60.000",
        rate: 4.5,
        cap: 60000,
      },
      {
        key: "liveXtra",
        label: "Shopee Live XTRA",
        hint: "3% · maks. Rp20.000",
        rate: 3.0,
        cap: 20000,
      },
      {
        key: "preOrder",
        label: "Produk Pre-Order",
        hint: "3% biaya layanan",
        rate: 3.0,
      },
    ],
    flatFee: 1250,
  },
  tokopedia: {
    id: "tokopedia",
    name: "Tokopedia",
    short: "Tokopedia",
    tagline: "Komisi Platform + Komisi Dinamis (1 ekosistem dgn TikTok Shop).",
    gradient: "from-emerald-500 to-green-600",
    disclaimer: TOKOTIKTOK_DISCLAIMER,
    categories: TOKOTIKTOK_CATEGORIES,
    sellerTypeLabel: "Tipe Penjual",
    sellerTypes: TOKOTIKTOK_SELLER_TYPES,
    programs: TOKOTIKTOK_PROGRAMS,
    flatFee: 1250,
  },
  tiktok: {
    id: "tiktok",
    name: "TikTok Shop",
    short: "TikTok",
    tagline: "Struktur biaya identik dengan Tokopedia (1 ekosistem).",
    gradient: "from-slate-800 to-slate-950",
    disclaimer: TOKOTIKTOK_DISCLAIMER,
    categories: TOKOTIKTOK_CATEGORIES,
    sellerTypeLabel: "Tipe Penjual",
    sellerTypes: TOKOTIKTOK_SELLER_TYPES,
    programs: TOKOTIKTOK_PROGRAMS,
    flatFee: 1250,
  },
};

export const MARKETPLACE_ORDER: MarketplaceId[] = ["shopee", "tokopedia", "tiktok"];

export const DEFAULT_INPUTS: Inputs = {
  sellingPrice: 150000,
  productCost: 70000,
  adsCost: 12000,
  packingCost: 3000,
  otherCost: 2000,
  targetMarginPercent: 20,
};

export function defaultSelections(id: MarketplaceId): Selections {
  const cfg = MARKETPLACES[id];
  return {
    category: cfg.categories[0].value,
    sellerType: cfg.sellerTypes[id === "shopee" ? 1 : 0].value,
    programs: {
      gratisOngkir: id === "shopee",
      promoXtra: false,
      liveXtra: false,
      preOrder: false,
      growthXtra: false,
    },
    gratisOngkirClass: DEFAULT_GO_CLASS,
  };
}
