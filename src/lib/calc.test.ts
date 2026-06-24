import { describe, expect, it } from "vitest";

import { calculate, computeFees, getBaseRate } from "./calc";
import { DEFAULT_INPUTS, MARKETPLACES, defaultSelections } from "./marketplaces";
import type { Inputs, Selections } from "./types";

const shopee = MARKETPLACES.shopee;
const tokopedia = MARKETPLACES.tokopedia;

function sel(
  id: Parameters<typeof defaultSelections>[0],
  patch: Partial<Selections> = {},
): Selections {
  return { ...defaultSelections(id), ...patch };
}

describe("getBaseRate", () => {
  it("uses the category standard rate for ordinary sellers", () => {
    // Shopee "fashion" std = 10%
    expect(
      getBaseRate(shopee, sel("shopee", { category: "fashion", sellerType: "non_star" })),
    ).toBe(10);
  });

  it("uses the mall rate for mall sellers", () => {
    // Shopee "fashion" mall = 11.7%
    expect(getBaseRate(shopee, sel("shopee", { category: "fashion", sellerType: "mall" }))).toBe(
      11.7,
    );
  });

  it("waives admin fee for Shopee Non-Star Baru sellers", () => {
    expect(getBaseRate(shopee, sel("shopee", { sellerType: "non_star_new" }))).toBe(0);
  });

  it("falls back to std when a category has no mall rate selected as mall", () => {
    // Tokopedia auto_digital has both std and mall; mall = 4.0
    expect(
      getBaseRate(tokopedia, sel("tokopedia", { category: "auto_digital", sellerType: "mall" })),
    ).toBe(4);
  });
});

describe("computeFees — Shopee", () => {
  it("computes admin + flat fee with no programs", () => {
    const s = sel("shopee", {
      category: "fashion",
      sellerType: "non_star",
      programs: {
        gratisOngkir: false,
        promoXtra: false,
        liveXtra: false,
        preOrder: false,
        growthXtra: false,
      },
    });
    const { total, lines, flatForSolve } = computeFees(shopee, s, 100000);
    // admin 10% of 100k = 10.000, flat 1.250
    expect(total).toBe(11250);
    expect(flatForSolve).toBe(1250);
    expect(lines.map((l) => l.label)).toEqual(["Biaya Administrasi", "Biaya Proses Pesanan"]);
  });

  it("waives admin AND flat fee for Non-Star Baru", () => {
    const s = sel("shopee", {
      sellerType: "non_star_new",
      programs: {
        gratisOngkir: false,
        promoXtra: false,
        liveXtra: false,
        preOrder: false,
        growthXtra: false,
      },
    });
    const { total, lines } = computeFees(shopee, s, 100000);
    expect(total).toBe(0);
    expect(lines).toHaveLength(0);
  });

  it("applies the selected Gratis Ongkir XTRA class rate", () => {
    const s = sel("shopee", {
      category: "fashion",
      sellerType: "non_star",
      gratisOngkirClass: "A", // 1%
      programs: {
        gratisOngkir: true,
        promoXtra: false,
        liveXtra: false,
        preOrder: false,
        growthXtra: false,
      },
    });
    const go = computeFees(shopee, s, 100000).lines.find((l) => l.label === "Gratis Ongkir XTRA");
    expect(go?.amount).toBe(1000); // 1% of 100k
  });

  it("caps Gratis Ongkir XTRA at Rp40.000", () => {
    const s = sel("shopee", {
      category: "fashion",
      sellerType: "non_star",
      gratisOngkirClass: "H", // 8%
      programs: {
        gratisOngkir: true,
        promoXtra: false,
        liveXtra: false,
        preOrder: false,
        growthXtra: false,
      },
    });
    const go = computeFees(shopee, s, 1000000).lines.find((l) => l.label === "Gratis Ongkir XTRA");
    expect(go?.amount).toBe(40000); // 8% of 1M = 80k, capped at 40k
  });

  it("adds 1,8% mall payment fee for Shopee Mall (capped 50k)", () => {
    const s = sel("shopee", {
      category: "fashion",
      sellerType: "mall",
      programs: {
        gratisOngkir: false,
        promoXtra: false,
        liveXtra: false,
        preOrder: false,
        growthXtra: false,
      },
    });
    const pay = computeFees(shopee, s, 100000).lines.find(
      (l) => l.label === "Biaya Pembayaran Mall",
    );
    expect(pay?.amount).toBe(1800);
  });
});

describe("computeFees — Tokopedia / TikTok", () => {
  it("includes platform + dynamic commission", () => {
    const s = sel("tokopedia", {
      category: "fashion",
      sellerType: "marketplace",
    });
    const lines = computeFees(tokopedia, s, 100000).lines;
    const platform = lines.find((l) => l.label === "Komisi Platform");
    const dynamic = lines.find((l) => l.label === "Komisi Dinamis");
    expect(platform?.amount).toBe(9500); // 9.5%
    expect(dynamic?.amount).toBe(8000); // 8%
  });

  it("caps dynamic commission at Rp650.000", () => {
    const s = sel("tokopedia", {
      category: "fashion",
      sellerType: "marketplace",
    });
    const dynamic = computeFees(tokopedia, s, 100000000).lines.find(
      (l) => l.label === "Komisi Dinamis",
    );
    expect(dynamic?.amount).toBe(650000);
  });
});

describe("calculate", () => {
  const baseInputs: Inputs = {
    sellingPrice: 100000,
    productCost: 40000,
    adsCost: 0,
    packingCost: 0,
    otherCost: 0,
    targetMarginPercent: 20,
  };

  it("derives net profit and margin from total cost", () => {
    const s = sel("shopee", {
      category: "fashion",
      sellerType: "non_star",
      programs: {
        gratisOngkir: false,
        promoXtra: false,
        liveXtra: false,
        preOrder: false,
        growthXtra: false,
      },
    });
    const r = calculate(shopee, s, baseInputs);
    // fee 11.250 + product 40.000 = 51.250 cost; profit = 48.750
    expect(r.totalCost).toBe(51250);
    expect(r.netProfit).toBe(48750);
    expect(r.profitMargin).toBeCloseTo(48.75, 5);
    expect(r.health).toBe("healthy");
  });

  it("flags a loss when costs exceed selling price", () => {
    const s = sel("shopee");
    const r = calculate(shopee, s, { ...baseInputs, productCost: 200000 });
    expect(r.netProfit).toBeLessThan(0);
    expect(r.health).toBe("loss");
  });

  it("returns null break-even ROAS when there is no margin for ads", () => {
    const s = sel("shopee");
    const r = calculate(shopee, s, { ...baseInputs, productCost: 100000 });
    expect(r.breakEvenROAS).toBeNull();
  });

  it("suggested minimum price hits the target margin", () => {
    const s = sel("shopee", {
      category: "fashion",
      sellerType: "non_star",
      programs: {
        gratisOngkir: false,
        promoXtra: false,
        liveXtra: false,
        preOrder: false,
        growthXtra: false,
      },
    });
    const r = calculate(shopee, s, baseInputs);
    const price = r.suggestedMinimumPrice!;
    expect(price).toBeGreaterThan(0);
    // Re-run at the suggested price and confirm the margin lands on target (~20%).
    const verify = calculate(shopee, s, {
      ...baseInputs,
      sellingPrice: Math.round(price),
    });
    expect(verify.profitMargin).toBeCloseTo(20, 0);
  });

  it("returns null suggested price when target margin is unreachable", () => {
    const s = sel("shopee");
    const r = calculate(shopee, s, { ...baseInputs, targetMarginPercent: 99 });
    // fee% + 99% margin > 100% → impossible
    expect(r.suggestedMinimumPrice).toBeNull();
  });

  it("works with the app default inputs", () => {
    const r = calculate(shopee, defaultSelections("shopee"), DEFAULT_INPUTS);
    expect(Number.isFinite(r.netProfit)).toBe(true);
    expect(r.feeLines.length).toBeGreaterThan(0);
  });
});
