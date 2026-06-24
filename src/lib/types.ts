export type MarketplaceId = "shopee" | "tokopedia" | "tiktok";

export type CategoryOption = {
  value: string;
  label: string;
  /**
   * Base rate (%) for most seller tiers. For Shopee this is the admin fee; for
   * Tokopedia/TikTok this is the Marketplace (non-Mall) Platform Commission.
   */
  std: number;
  /** Mall rate (%): Shopee Mall admin, or Tokopedia/TikTok Mall commission. */
  mall?: number;
  /** Dynamic Commission Fee (%) — Tokopedia & TikTok Shop only (capped Rp650.000). */
  dynamic?: number;
};

/** Shopee Gratis Ongkir XTRA fee class (A–H). */
export type GratisOngkirClass = {
  value: string;
  rate: number;
};

export type SelectOption = { value: string; label: string; hint?: string };

export type ProgramKey = "gratisOngkir" | "promoXtra" | "liveXtra" | "preOrder" | "growthXtra";

export type ToggleConfig = {
  key: ProgramKey;
  label: string;
  hint: string;
  /** Added fee percentage when enabled. */
  rate: number;
  /** Max nominal cap in Rupiah (per unit), if any. */
  cap?: number;
};

export type MarketplaceConfig = {
  id: MarketplaceId;
  name: string;
  short: string;
  tagline: string;
  /** Tailwind gradient classes for branded surfaces. */
  gradient: string;
  disclaimer?: string;
  categories: CategoryOption[];
  sellerTypes: SelectOption[];
  programs: ToggleConfig[];
  /** Flat fee per completed order in Rupiah (e.g. Shopee Biaya Proses Pesanan). */
  flatFee: number;
  sellerTypeLabel: string;
};

export type FeeLine = { label: string; amount: number; note?: string };

export type Inputs = {
  sellingPrice: number;
  productCost: number;
  adsCost: number;
  packingCost: number;
  otherCost: number;
  targetMarginPercent: number;
};

export type Selections = {
  category: string;
  sellerType: string;
  programs: Record<ProgramKey, boolean>;
  /** Selected Gratis Ongkir XTRA fee class (A–H) — Shopee only. */
  gratisOngkirClass: string;
};

export type Health = "healthy" | "warning" | "loss";

export type Results = {
  marketplaceFee: number;
  marketplaceFeePercent: number;
  feeLines: FeeLine[];
  totalCost: number;
  netProfit: number;
  profitMargin: number;
  breakEvenAdsCost: number;
  breakEvenROAS: number | null;
  currentROAS: number | null;
  suggestedMinimumPrice: number | null;
  health: Health;
};
