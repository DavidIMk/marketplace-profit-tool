"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { track } from "@vercel/analytics";

import { calculate } from "@/lib/calc";
import { formatMultiplier, formatPercent, formatRupiah, formatThousands } from "@/lib/format";
import {
  DEFAULT_INPUTS,
  MARKETPLACES,
  MARKETPLACE_ORDER,
  SHOPEE_GO_CLASSES,
  defaultSelections,
} from "@/lib/marketplaces";
import type { Health, Inputs, MarketplaceId, ProgramKey, Selections } from "@/lib/types";

/* -------------------------------------------------------------------------- */
/*  Health → presentation styles (single source of truth)                     */
/* -------------------------------------------------------------------------- */

const HEALTH_STYLES: Record<
  Health,
  {
    label: string;
    emoji: string;
    chip: string;
    heroBorder: string;
    heroText: string;
    heroBar: string;
  }
> = {
  healthy: {
    label: "Sehat",
    emoji: "✅",
    chip: "bg-emerald-100 text-emerald-700",
    heroBorder: "border-emerald-200 bg-linear-to-br from-emerald-50 to-white",
    heroText: "text-emerald-600",
    heroBar: "bg-emerald-500",
  },
  warning: {
    label: "Tipis",
    emoji: "⚠️",
    chip: "bg-amber-100 text-amber-700",
    heroBorder: "border-amber-200 bg-linear-to-br from-amber-50 to-white",
    heroText: "text-amber-600",
    heroBar: "bg-amber-500",
  },
  loss: {
    label: "Rugi",
    emoji: "🔻",
    chip: "bg-rose-100 text-rose-700",
    heroBorder: "border-rose-200 bg-linear-to-br from-rose-50 to-white",
    heroText: "text-rose-600",
    heroBar: "bg-rose-500",
  },
};

/* -------------------------------------------------------------------------- */
/*  Presentational components                                                  */
/* -------------------------------------------------------------------------- */

function CurrencyField({
  label,
  value,
  onChange,
  hint,
  error,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  hint?: string;
  error?: string;
}) {
  return (
    <label className="block">
      <span className="flex items-center justify-between text-sm font-medium text-slate-700">
        {label}
        {hint ? <span className="text-xs font-normal text-slate-400">{hint}</span> : null}
      </span>
      <div
        className={`group mt-1.5 flex items-center rounded-xl border bg-white px-3 transition-all duration-200 focus-within:ring-2 ${
          error
            ? "border-rose-300 focus-within:ring-rose-200"
            : "border-slate-200 focus-within:border-slate-400 focus-within:ring-slate-300"
        }`}
      >
        <span className="select-none pr-2 text-sm font-semibold text-slate-400">Rp</span>
        <input
          inputMode="numeric"
          value={formatThousands(value)}
          onChange={(e) => {
            const digits = e.target.value.replace(/[^\d]/g, "");
            onChange(digits ? Number(digits) : 0);
          }}
          placeholder="0"
          className="w-full bg-transparent py-2.5 text-right text-base font-semibold text-slate-900 tabular-nums outline-none placeholder:text-slate-300"
        />
      </div>
      {error ? <span className="mt-1 block text-xs font-medium text-rose-500">{error}</span> : null}
    </label>
  );
}

function ResultCard({
  title,
  value,
  sub,
  tone = "neutral",
  delay = 0,
}: {
  title: string;
  value: string;
  sub?: string;
  tone?: "neutral" | "healthy" | "warning" | "loss";
  delay?: number;
}) {
  const tones: Record<string, string> = {
    neutral: "border-slate-200 bg-white",
    healthy: "border-emerald-200 bg-emerald-50",
    warning: "border-amber-200 bg-amber-50",
    loss: "border-rose-200 bg-rose-50",
  };
  const valueTone: Record<string, string> = {
    neutral: "text-slate-900",
    healthy: "text-emerald-700",
    warning: "text-amber-700",
    loss: "text-rose-700",
  };
  return (
    <div
      className={`animate-fade-up rounded-2xl border p-4 shadow-sm transition-all hover:shadow-md ${tones[tone]}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{title}</p>
      <p className={`mt-1 text-xl font-bold tabular-nums sm:text-2xl ${valueTone[tone]}`}>
        {value}
      </p>
      {sub ? <p className="mt-0.5 text-xs text-slate-500">{sub}</p> : null}
    </div>
  );
}

const MARKETPLACE_INITIALS: Record<MarketplaceId, string> = {
  shopee: "S",
  tokopedia: "T",
  tiktok: "TT",
};

function MarketplaceLogo({ id, active }: { id: MarketplaceId; active: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg font-black text-white ${
        active ? "bg-white/20 backdrop-blur-sm" : `bg-linear-to-br ${MARKETPLACES[id].gradient}`
      }`}
    >
      {MARKETPLACE_INITIALS[id]}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function Home() {
  const [active, setActive] = useState<MarketplaceId>("shopee");
  const [inputs, setInputs] = useState<Inputs>(DEFAULT_INPUTS);
  const [selections, setSelections] = useState<Record<MarketplaceId, Selections>>(() => ({
    shopee: defaultSelections("shopee"),
    tokopedia: defaultSelections("tokopedia"),
    tiktok: defaultSelections("tiktok"),
  }));
  const [copied, setCopied] = useState(false);

  const cfg = MARKETPLACES[active];
  const sel = selections[active];

  const setInput = (key: keyof Inputs, value: number) =>
    setInputs((prev) => ({ ...prev, [key]: value }));

  const setSelection = (patch: Partial<Selections>) =>
    setSelections((prev) => ({
      ...prev,
      [active]: { ...prev[active], ...patch },
    }));

  const toggleProgram = (key: ProgramKey) =>
    setSelections((prev) => ({
      ...prev,
      [active]: {
        ...prev[active],
        programs: {
          ...prev[active].programs,
          [key]: !prev[active].programs[key],
        },
      },
    }));

  /* Validation */
  const errors = useMemo(() => {
    const e: Partial<Record<keyof Inputs, string>> = {};
    if (inputs.sellingPrice <= 0) e.sellingPrice = "Harga jual harus lebih dari 0";
    (["productCost", "adsCost", "packingCost", "otherCost"] as (keyof Inputs)[]).forEach((k) => {
      if (inputs[k] < 0) e[k] = "Tidak boleh negatif";
    });
    if (inputs.targetMarginPercent < 0 || inputs.targetMarginPercent >= 100)
      e.targetMarginPercent = "Margin 0–99%";
    return e;
  }, [inputs]);

  const isValid = Object.keys(errors).length === 0;
  const results = useMemo(() => calculate(cfg, sel, inputs), [cfg, sel, inputs]);

  // Track a "calculate" event, debounced so we log once per settled change
  // (not on every keystroke) and skip the initial render with default values.
  const firstCalc = useRef(true);
  useEffect(() => {
    if (firstCalc.current) {
      firstCalc.current = false;
      return;
    }
    if (!isValid) return;
    const timer = setTimeout(() => {
      track("calculate", {
        marketplace: cfg.id,
        category: sel.category,
        sellerType: sel.sellerType,
        health: results.health,
      });
    }, 1500);
    return () => clearTimeout(timer);
  }, [cfg.id, sel.category, sel.sellerType, inputs, isValid, results.health]);

  const health = HEALTH_STYLES[results.health];

  const buildSummary = () => {
    const lines = [
      `📊 Ringkasan Profit — ${cfg.name}`,
      `Kategori: ${cfg.categories.find((c) => c.value === sel.category)?.label ?? "-"}`,
      `${cfg.sellerTypeLabel}: ${cfg.sellerTypes.find((s) => s.value === sel.sellerType)?.label ?? "-"}`,
      "—",
      `Harga Jual        : ${formatRupiah(inputs.sellingPrice)}`,
      `Biaya Marketplace : ${formatRupiah(results.marketplaceFee)} (${formatPercent(results.marketplaceFeePercent)})`,
      `Total Biaya       : ${formatRupiah(results.totalCost)}`,
      `Laba Bersih       : ${formatRupiah(results.netProfit)}`,
      `Margin            : ${formatPercent(results.profitMargin)}`,
      `Break-even Iklan  : ${formatRupiah(results.breakEvenAdsCost)}`,
      `Break-even ROAS   : ${formatMultiplier(results.breakEvenROAS)}`,
    ];
    return lines.join("\n");
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildSummary());
    } catch {
      const ta = document.createElement("textarea");
      ta.value = buildSummary();
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    track("copy_summary", { marketplace: cfg.id, health: results.health });
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  return (
    <main className="min-h-screen bg-slate-100">
      {/* Banner */}
      <section className="relative overflow-hidden bg-linear-to-br from-indigo-600 via-violet-600 to-fuchsia-600">
        {/* Decorative background */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="animate-float absolute -left-24 -top-24 h-72 w-72 rounded-full bg-white/20 blur-3xl" />
          <div
            className="animate-float absolute -right-20 top-8 h-80 w-80 rounded-full bg-fuchsia-300/30 blur-3xl"
            style={{ animationDelay: "2s" }}
          />
          <div
            className="animate-float absolute -bottom-12 left-1/3 h-72 w-72 rounded-full bg-sky-300/20 blur-3xl"
            style={{ animationDelay: "4s" }}
          />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.18),transparent_55%)]" />
        </div>

        <div className="relative mx-auto w-full max-w-6xl px-4 pb-28 pt-14 text-center sm:px-6 sm:pb-36 sm:pt-20">
          <header className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/15 px-3 py-1 text-xs font-medium text-white shadow-sm backdrop-blur">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-300" />
              Gratis · Tanpa daftar · 100% di browser Anda
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white drop-shadow-sm sm:text-5xl">
              Marketplace Margin Checker
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-balance text-base text-white/85 sm:text-lg">
              Free marketplace profit calculator for Shopee, Tokopedia, and TikTok sellers.
            </p>
          </header>
        </div>
      </section>

      {/* Main content band */}
      <section className="bg-linear-to-b from-slate-100 to-slate-200">
        <div className="mx-auto -mt-16 w-full max-w-6xl px-4 pb-16 sm:px-6">
          {/* Marketplace selector cards */}
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {MARKETPLACE_ORDER.map((id, i) => {
              const m = MARKETPLACES[id];
              const isActive = id === active;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActive(id)}
                  style={{ animationDelay: `${i * 70}ms` }}
                  className={`animate-fade-up group relative overflow-hidden rounded-2xl border p-4 text-left transition-all duration-300 ${
                    isActive
                      ? "border-transparent shadow-lg shadow-slate-300/50 -translate-y-0.5"
                      : "border-slate-200 bg-white hover:-translate-y-0.5 hover:shadow-md"
                  }`}
                >
                  {isActive ? (
                    <div
                      aria-hidden="true"
                      className={`absolute inset-0 bg-linear-to-br ${m.gradient}`}
                    />
                  ) : null}
                  <div className="relative flex items-center gap-3">
                    <MarketplaceLogo id={id} active={isActive} />
                    <div className="min-w-0">
                      <p className={`font-bold ${isActive ? "text-white" : "text-slate-900"}`}>
                        {m.name}
                      </p>
                      <p
                        className={`truncate text-xs ${isActive ? "text-white/80" : "text-slate-500"}`}
                      >
                        {m.tagline}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </section>

          {/* Two-column layout */}
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
            {/* Inputs */}
            <section
              key={`${active}-inputs`}
              className="animate-fade-in rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm backdrop-blur sm:p-6"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">Input Penjualan</h2>
                <button
                  type="button"
                  onClick={() => {
                    setInputs(DEFAULT_INPUTS);
                    setSelections((prev) => ({
                      ...prev,
                      [active]: defaultSelections(active),
                    }));
                  }}
                  className="text-xs font-medium text-slate-400 transition-colors hover:text-slate-700"
                >
                  Reset contoh
                </button>
              </div>

              {/* Marketplace-specific selectors */}
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-sm font-medium text-slate-700">Kategori Produk</span>
                  <select
                    value={sel.category}
                    onChange={(e) => setSelection({ category: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-transparent focus:ring-2 focus:ring-slate-300"
                  >
                    {cfg.categories.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label} · {formatPercent(c.std)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-slate-700">{cfg.sellerTypeLabel}</span>
                  <select
                    value={sel.sellerType}
                    onChange={(e) => setSelection({ sellerType: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-transparent focus:ring-2 focus:ring-slate-300"
                  >
                    {cfg.sellerTypes.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Programs */}
              {cfg.programs.length > 0 ? (
                <div className="mt-4">
                  <span className="text-sm font-medium text-slate-700">Program Tambahan</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {cfg.programs.map((p) => {
                      const on = sel.programs[p.key];
                      return (
                        <button
                          key={p.key}
                          type="button"
                          aria-pressed={on}
                          onClick={() => toggleProgram(p.key)}
                          title={p.hint}
                          className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-200 ${
                            on
                              ? `border-transparent bg-linear-to-r ${cfg.gradient} text-white shadow-sm`
                              : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                          }`}
                        >
                          {on ? "✓ " : "+ "}
                          {p.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Gratis Ongkir XTRA fee class (A–H) — only relevant for Shopee. */}
                  {cfg.id === "shopee" && sel.programs.gratisOngkir ? (
                    <label className="mt-3 block animate-fade-in">
                      <span className="flex items-center justify-between text-sm font-medium text-slate-700">
                        Kategori Produk (Gratis Ongkir XTRA)
                        <span className="text-xs font-normal text-slate-400">
                          Kelas A–H · maks. Rp40.000
                        </span>
                      </span>
                      <select
                        value={sel.gratisOngkirClass}
                        onChange={(e) => setSelection({ gratisOngkirClass: e.target.value })}
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-transparent focus:ring-2 focus:ring-slate-300"
                      >
                        {SHOPEE_GO_CLASSES.map((c) => (
                          <option key={c.value} value={c.value}>
                            Kelas {c.value} · {formatPercent(c.rate)}
                          </option>
                        ))}
                      </select>
                      <span className="mt-1 block text-xs text-slate-400">
                        Pilih kelas sesuai sub-kategori produk Anda. Tiap sub-kategori bisa berbeda
                        kelas.
                      </span>
                    </label>
                  ) : null}
                </div>
              ) : null}

              <div className="my-5 h-px bg-slate-100" />

              {/* Currency inputs */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <CurrencyField
                  label="Harga Jual"
                  value={inputs.sellingPrice}
                  onChange={(v) => setInput("sellingPrice", v)}
                  error={errors.sellingPrice}
                />
                <CurrencyField
                  label="Harga Modal (HPP)"
                  value={inputs.productCost}
                  onChange={(v) => setInput("productCost", v)}
                  error={errors.productCost}
                />
                <CurrencyField
                  label="Biaya Iklan / Ads"
                  value={inputs.adsCost}
                  onChange={(v) => setInput("adsCost", v)}
                  error={errors.adsCost}
                />
                <CurrencyField
                  label="Biaya Packing"
                  value={inputs.packingCost}
                  onChange={(v) => setInput("packingCost", v)}
                  error={errors.packingCost}
                />
                <CurrencyField
                  label="Biaya Lain-lain"
                  value={inputs.otherCost}
                  onChange={(v) => setInput("otherCost", v)}
                  error={errors.otherCost}
                />
                <label className="block">
                  <span className="flex items-center justify-between text-sm font-medium text-slate-700">
                    Target Margin
                    <span className="text-xs font-normal text-slate-400">%</span>
                  </span>
                  <div className="mt-1.5 flex items-center rounded-xl border border-slate-200 bg-white px-3 transition focus-within:ring-2 focus-within:ring-slate-300">
                    <input
                      type="number"
                      min={0}
                      max={99}
                      value={inputs.targetMarginPercent}
                      onChange={(e) => setInput("targetMarginPercent", Number(e.target.value))}
                      className="w-full bg-transparent py-2.5 text-right text-base font-semibold text-slate-900 tabular-nums outline-none"
                    />
                    <span className="select-none pl-2 text-sm font-semibold text-slate-400">%</span>
                  </div>
                  {errors.targetMarginPercent ? (
                    <span className="mt-1 block text-xs font-medium text-rose-500">
                      {errors.targetMarginPercent}
                    </span>
                  ) : null}
                </label>
              </div>

              {cfg.disclaimer ? (
                <p className="mt-5 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-500">
                  ⓘ {cfg.disclaimer}
                </p>
              ) : null}
            </section>

            {/* Results */}
            <section
              key={`${active}-results`}
              className="animate-fade-in flex flex-col rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm backdrop-blur sm:p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-900">Hasil Perhitungan</h2>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                    isValid ? health.chip : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {isValid ? `${health.emoji} ${health.label}` : "Lengkapi input"}
                </span>
              </div>

              {!isValid ? (
                <div className="mt-6 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 p-10 text-center">
                  <div className="animate-shimmer h-12 w-12 rounded-full bg-[linear-gradient(110deg,#e2e8f0,45%,#f8fafc,55%,#e2e8f0)] bg-size-[200%_100%]" />
                  <p className="mt-4 text-sm font-medium text-slate-600">
                    Masukkan harga jual yang valid untuk melihat hasil
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Pastikan harga jual lebih dari 0 dan tidak ada nilai negatif.
                  </p>
                </div>
              ) : (
                <div className="mt-4 flex flex-1 flex-col">
                  {/* Hero net profit */}
                  <div className={`animate-pop rounded-2xl border p-5 ${health.heroBorder}`}>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      Laba Bersih per Produk
                    </p>
                    <p
                      className={`mt-1 text-3xl font-extrabold tabular-nums sm:text-4xl ${health.heroText}`}
                    >
                      {formatRupiah(results.netProfit)}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${health.heroBar}`}
                          style={{
                            width: `${Math.max(0, Math.min(100, results.profitMargin))}%`,
                          }}
                        />
                      </div>
                      <span className="text-sm font-bold tabular-nums text-slate-700">
                        {formatPercent(results.profitMargin)}
                      </span>
                    </div>
                  </div>

                  {/* Result cards grid */}
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <ResultCard
                      title="Harga Jual"
                      value={formatRupiah(inputs.sellingPrice)}
                      delay={40}
                    />
                    <ResultCard
                      title="Biaya Marketplace"
                      value={formatRupiah(results.marketplaceFee)}
                      sub={formatPercent(results.marketplaceFeePercent)}
                      delay={80}
                    />
                    <ResultCard
                      title="Total Biaya"
                      value={formatRupiah(results.totalCost)}
                      delay={120}
                    />
                    <ResultCard
                      title="Break-even Iklan"
                      value={formatRupiah(results.breakEvenAdsCost)}
                      sub="Maks. ad spend / produk"
                      tone={results.breakEvenAdsCost > 0 ? "neutral" : "loss"}
                      delay={160}
                    />
                    <ResultCard
                      title="Break-even ROAS"
                      value={formatMultiplier(results.breakEvenROAS)}
                      sub={
                        results.currentROAS
                          ? `ROAS saat ini ${formatMultiplier(results.currentROAS)}`
                          : "Belum ada iklan"
                      }
                      delay={200}
                    />
                    <ResultCard
                      title={`Harga Min. (margin ${formatPercent(inputs.targetMarginPercent)})`}
                      value={
                        results.suggestedMinimumPrice
                          ? formatRupiah(results.suggestedMinimumPrice)
                          : "Tak tercapai"
                      }
                      tone={
                        results.suggestedMinimumPrice &&
                        inputs.sellingPrice >= results.suggestedMinimumPrice
                          ? "healthy"
                          : "warning"
                      }
                      delay={240}
                    />
                  </div>

                  {/* Fee breakdown */}
                  {results.feeLines.length > 0 ? (
                    <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Rincian Biaya {cfg.name}
                      </p>
                      <ul className="mt-2 space-y-1.5">
                        {results.feeLines.map((line) => (
                          <li
                            key={line.label}
                            className="flex items-center justify-between text-sm"
                          >
                            <span className="text-slate-600">
                              {line.label}
                              {line.note ? (
                                <span className="ml-1 text-xs text-slate-400">· {line.note}</span>
                              ) : null}
                            </span>
                            <span className="font-semibold tabular-nums text-slate-800">
                              {formatRupiah(line.amount)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 p-4 text-center text-sm text-slate-500">
                      Tidak ada biaya marketplace untuk konfigurasi ini 🎉
                    </div>
                  )}

                  {/* Copy button */}
                  <button
                    type="button"
                    onClick={handleCopy}
                    className={`mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-sm transition-all duration-300 active:scale-[0.98] ${
                      copied
                        ? "bg-emerald-600"
                        : `bg-linear-to-r ${cfg.gradient} hover:shadow-lg hover:brightness-105`
                    }`}
                  >
                    {copied ? (
                      <>
                        <svg
                          aria-hidden="true"
                          className="h-4 w-4"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={3}
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                        Tersalin ke clipboard!
                      </>
                    ) : (
                      <>
                        <svg
                          aria-hidden="true"
                          className="h-4 w-4"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <rect x="9" y="9" width="13" height="13" rx="2" />
                          <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
                        </svg>
                        Copy Summary
                      </>
                    )}
                  </button>
                </div>
              )}
            </section>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900">
        <div className="mx-auto w-full max-w-6xl px-4 py-8 text-center text-xs text-slate-400 sm:px-6">
          <p>
            Sumber tarif:{" "}
            <a
              href="https://seller.shopee.co.id/edu/article/3489"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-slate-200 underline decoration-dotted underline-offset-2 hover:text-white"
            >
              Pusat Edukasi Penjual Shopee
            </a>{" "}
            &{" "}
            <a
              href="https://seller-id.tokopedia.com/university/essay?knowledge_id=5411650459305729"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-slate-200 underline decoration-dotted underline-offset-2 hover:text-white"
            >
              Tokopedia &amp; TikTok Shop Seller Academy
            </a>{" "}
            (2026). Hasil bersifat estimasi — selalu verifikasi tarif terbaru sesuai toko Anda.
          </p>
          <p className="mt-2 text-slate-500">
            Marketplace Margin Checker · dibuat untuk seller Indonesia 🇮🇩
          </p>
        </div>
      </footer>
    </main>
  );
}
