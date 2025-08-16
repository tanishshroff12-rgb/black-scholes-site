"use client";

import { useMemo, useState } from "react";

function pdf(x: number) {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}
function erf(x: number) {
  // Abramowitz & Stegun approximation
  const a1 = 0.254829592,
    a2 = -0.284496736,
    a3 = 1.421413741,
    a4 = -1.453152027,
    a5 = 1.061405429,
    p = 0.3275911;
  const sign = x < 0 ? -1 : 1;
  x = Math.abs(x);
  const t = 1 / (1 + p * x);
  const y =
    1 -
    (((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t) * Math.exp(-x * x);
  return sign * y;
}
function cdf(x: number) {
  return 0.5 * (1 + erf(x / Math.SQRT2));
}

type OptType = "call" | "put";

function blackScholes(
  S: number,
  K: number,
  T: number, // in years
  rPct: number, // % annual
  volPct: number, // % annual
  type: OptType
) {
  const r = rPct / 100;
  const sigma = volPct / 100;
  const sqrtT = Math.sqrt(Math.max(T, 1e-8));
  const d1 = (Math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / (sigma * sqrtT);
  const d2 = d1 - sigma * sqrtT;

  const disc = Math.exp(-r * T);
  const Nd1 = cdf(d1);
  const Nd2 = cdf(d2);

  const price =
    type === "call"
      ? S * Nd1 - K * disc * Nd2
      : K * disc * cdf(-d2) - S * cdf(-d1);

  const delta = type === "call" ? Nd1 : Nd1 - 1;
  const gamma = pdf(d1) / (S * sigma * sqrtT);
  const vega = (S * pdf(d1) * sqrtT) / 100; // per 1 vol point (1%)
  const thetaAnnual =
    -(S * pdf(d1) * sigma) / (2 * sqrtT) -
    (type === "call" ? r * K * disc * Nd2 : -r * K * disc * cdf(-d2));
  const thetaPerDay = thetaAnnual / 365;
  const rho =
    (type === "call" ? K * T * disc * Nd2 : -K * T * disc * cdf(-d2)) / 100; // per 1%

  return { price, delta, gamma, vega, thetaPerDay, rho, d1, d2 };
}

function fmt(x: number) {
  if (!isFinite(x)) return "—";
  return Math.abs(x) >= 1 ? x.toFixed(4) : x.toPrecision(4);
}

export default function BlackScholesPage() {
  const [S, setS] = useState(100);
  const [K, setK] = useState(100);
  const [T, setT] = useState(0.5); // years
  const [r, setR] = useState(3.5); // %
  const [vol, setVol] = useState(20); // %
  const [type, setType] = useState<OptType>("call");

  const out = useMemo(
    () => blackScholes(S, K, T, r, vol, type),
    [S, K, T, r, vol, type]
  );

  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100">
      <div className="max-w-4xl mx-auto p-6">
        <h1 className="text-2xl md:text-3xl font-semibold mb-4">
          Black–Scholes Option Pricer
        </h1>

        <div className="rounded-2xl border border-neutral-800 p-4 md:p-6 bg-neutral-900">
          {/* Inputs */}
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-sm text-neutral-400">Spot S</span>
              <input
                className="px-3 py-2 rounded-lg bg-neutral-800 border border-neutral-700"
                type="number"
                step="0.01"
                value={S}
                onChange={(e) => setS(parseFloat(e.target.value))}
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-sm text-neutral-400">Strike K</span>
              <input
                className="px-3 py-2 rounded-lg bg-neutral-800 border border-neutral-700"
                type="number"
                step="0.01"
                value={K}
                onChange={(e) => setK(parseFloat(e.target.value))}
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-sm text-neutral-400">Vol σ (%/yr)</span>
              <input
                className="px-3 py-2 rounded-lg bg-neutral-800 border border-neutral-700"
                type="number"
                step="0.01"
                value={vol}
                onChange={(e) => setVol(parseFloat(e.target.value))}
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-sm text-neutral-400">Time T (years)</span>
              <input
                className="px-3 py-2 rounded-lg bg-neutral-800 border border-neutral-700"
                type="number"
                step="0.001"
                value={T}
                onChange={(e) => setT(parseFloat(e.target.value))}
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-sm text-neutral-400">Rate r (%/yr)</span>
              <input
                className="px-3 py-2 rounded-lg bg-neutral-800 border border-neutral-700"
                type="number"
                step="0.01"
                value={r}
                onChange={(e) => setR(parseFloat(e.target.value))}
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-sm text-neutral-400">Type</span>
              <select
                className="px-3 py-2 rounded-lg bg-neutral-800 border border-neutral-700"
                value={type}
                onChange={(e) => setType(e.target.value as OptType)}
              >
                <option value="call">Call</option>
                <option value="put">Put</option>
              </select>
            </label>
          </div>

          {/* Outputs */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-4">
            <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-3">
              <div className="text-xs text-neutral-400">Price</div>
              <div className="text-lg">{fmt(out.price)}</div>
            </div>
            <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-3">
              <div className="text-xs text-neutral-400">Delta</div>
              <div className="text-lg">{fmt(out.delta)}</div>
            </div>
            <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-3">
              <div className="text-xs text-neutral-400">Gamma</div>
              <div className="text-lg">{fmt(out.gamma)}</div>
            </div>
            <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-3">
              <div className="text-xs text-neutral-400">Vega (per 1%)</div>
              <div className="text-lg">{fmt(out.vega)}</div>
            </div>
            <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-3">
              <div className="text-xs text-neutral-400">Theta (per day)</div>
              <div className="text-lg">{fmt(out.thetaPerDay)}</div>
            </div>
            <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-3">
              <div className="text-xs text-neutral-400">Rho (per 1%)</div>
              <div className="text-lg">{fmt(out.rho)}</div>
            </div>
          </div>

          <div className="mt-4 text-xs text-neutral-500">
            Greeks are Black–Scholes (non-dividend, continuous compounding).
          </div>
        </div>
      </div>
    </main>
  );
}
