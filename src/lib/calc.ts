import { formatPercent } from "./format";
import { DEFAULT_GO_CLASS, SHOPEE_GO_CLASSES } from "./marketplaces";
import type { FeeLine, Health, Inputs, MarketplaceConfig, Results, Selections } from "./types";

/** Mall payment fee (Shopee Mall & Tokopedia/TikTok Mall). */
const MALL_PAYMENT_RATE = 1.8;
const MALL_PAYMENT_CAP = 50000;
/** Dynamic Commission cap per item (Tokopedia & TikTok Shop). */
const DYNAMIC_COMMISSION_CAP = 650000;

/**
 * Base admin fee (Shopee) / Platform Commission (Tokopedia & TikTok Shop) rate
 * in percent, based on category and seller tier.
 */
export function getBaseRate(cfg: MarketplaceConfig, sel: Selections): number {
  const cat = cfg.categories.find((c) => c.value === sel.category) ?? cfg.categories[0];
  if (cfg.id === "shopee" && sel.sellerType === "non_star_new") return 0;
  if (sel.sellerType === "mall") return cat.mall ?? cat.std;
  return cat.std;
}

export function computeFees(
  cfg: MarketplaceConfig,
  sel: Selections,
  sellingPrice: number,
): {
  lines: FeeLine[];
  total: number;
  percentForSolve: number;
  flatForSolve: number;
} {
  const lines: FeeLine[] = [];
  const price = Math.max(0, sellingPrice);
  let percentForSolve = 0;
  let flatForSolve = 0;

  const isTokoTiktok = cfg.id === "tokopedia" || cfg.id === "tiktok";
  const cat = cfg.categories.find((c) => c.value === sel.category) ?? cfg.categories[0];
  const isMall = sel.sellerType === "mall";

  // Base admin (Shopee) / Platform Commission (Tokopedia & TikTok Shop).
  const baseRate = getBaseRate(cfg, sel);
  if (baseRate > 0) {
    const amount = (price * baseRate) / 100;
    lines.push({
      label: cfg.id === "shopee" ? "Biaya Administrasi" : "Komisi Platform",
      amount,
      note: isTokoTiktok
        ? `${formatPercent(baseRate)} (${isMall ? "Mall" : "Marketplace"})`
        : `${formatPercent(baseRate)} per kategori`,
    });
    percentForSolve += baseRate;
  }

  // Dynamic Commission Fee — Tokopedia & TikTok Shop, capped Rp650.000/item.
  if (isTokoTiktok && cat.dynamic && cat.dynamic > 0) {
    const raw = (price * cat.dynamic) / 100;
    const amount = Math.min(raw, DYNAMIC_COMMISSION_CAP);
    lines.push({
      label: "Komisi Dinamis",
      amount,
      note: `${formatPercent(cat.dynamic)} · maks. Rp650.000`,
    });
    percentForSolve += cat.dynamic;
  }

  // Mall payment fee 1.8% (cap Rp50.000) — Shopee Mall & Tokopedia/TikTok Mall.
  if (isMall) {
    const raw = (price * MALL_PAYMENT_RATE) / 100;
    const capped = Math.min(raw, MALL_PAYMENT_CAP);
    lines.push({
      label: "Biaya Pembayaran Mall",
      amount: capped,
      note: "1,8% · maks. Rp50.000",
    });
    percentForSolve += MALL_PAYMENT_RATE;
  }

  // Optional programs.
  for (const prog of cfg.programs) {
    if (!sel.programs[prog.key]) continue;
    // Gratis Ongkir XTRA fee depends on the selected fee class (A–H) on Shopee.
    let rate = prog.rate;
    let note = prog.hint;
    if (cfg.id === "shopee" && prog.key === "gratisOngkir") {
      const goClass =
        SHOPEE_GO_CLASSES.find((c) => c.value === sel.gratisOngkirClass) ??
        SHOPEE_GO_CLASSES.find((c) => c.value === DEFAULT_GO_CLASS)!;
      rate = goClass.rate;
      note = `Kelas ${goClass.value} · ${formatPercent(rate)} · maks. Rp40.000`;
    }
    const raw = (price * rate) / 100;
    const amount = prog.cap ? Math.min(raw, prog.cap) : raw;
    lines.push({ label: prog.label, amount, note });
    percentForSolve += rate;
  }

  // Flat per-order fee (skipped for Shopee Non-Star Baru).
  const flatApplies = !(cfg.id === "shopee" && sel.sellerType === "non_star_new");
  if (cfg.flatFee > 0 && flatApplies) {
    lines.push({
      label: "Biaya Proses Pesanan",
      amount: cfg.flatFee,
      note: "Biaya tetap / pesanan",
    });
    flatForSolve += cfg.flatFee;
  }

  const total = lines.reduce((sum, l) => sum + l.amount, 0);
  return { lines, total, percentForSolve, flatForSolve };
}

export function calculate(cfg: MarketplaceConfig, sel: Selections, input: Inputs): Results {
  const { sellingPrice, productCost, adsCost, packingCost, otherCost, targetMarginPercent } = input;

  const { lines, total, percentForSolve, flatForSolve } = computeFees(cfg, sel, sellingPrice);
  const marketplaceFee = total;
  const marketplaceFeePercent = sellingPrice > 0 ? (marketplaceFee / sellingPrice) * 100 : 0;

  const totalCost = productCost + marketplaceFee + adsCost + packingCost + otherCost;
  const netProfit = sellingPrice - totalCost;
  const profitMargin = sellingPrice > 0 ? (netProfit / sellingPrice) * 100 : 0;

  // Break-even ads cost = max ad spend before profit hits zero (excludes current ads).
  const costExclAds = productCost + marketplaceFee + packingCost + otherCost;
  const breakEvenAdsCost = sellingPrice - costExclAds;
  const breakEvenROAS = breakEvenAdsCost > 0 ? sellingPrice / breakEvenAdsCost : null;
  const currentROAS = adsCost > 0 ? sellingPrice / adsCost : null;

  // Suggested minimum price to reach target margin.
  // Solve P = fixedCosts / (1 - feeRate - targetMargin), where percentage-based
  // fees scale with price. Returns null when the target margin is unreachable.
  const f = percentForSolve / 100;
  const m = targetMarginPercent / 100;
  const denom = 1 - f - m;
  const fixedCosts = productCost + adsCost + packingCost + otherCost + flatForSolve;
  const suggestedMinimumPrice = denom > 0 ? fixedCosts / denom : null;

  let health: Health = "loss";
  if (netProfit > 0 && profitMargin >= 5) health = "healthy";
  else if (netProfit >= 0 || profitMargin >= 0) health = "warning";

  return {
    marketplaceFee,
    marketplaceFeePercent,
    feeLines: lines,
    totalCost,
    netProfit,
    profitMargin,
    breakEvenAdsCost,
    breakEvenROAS,
    currentROAS,
    suggestedMinimumPrice,
    health,
  };
}
