"use client";

import { useState } from "react";
import { formatMoney, formatMoneyCompact, type CurrencyCode } from "@/lib/currency";

const monthFmt = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" });

/** Billed vs collected per month, as paired bars. Hover or focus a month for exact figures. */
export function RevenueChart({ months, currency }: { months: { month: string; billed: number; collected: number }[]; currency: CurrencyCode }) {
  const [active, setActive] = useState(months.length - 1);
  const max = Math.max(1, ...months.flatMap((m) => [m.billed, m.collected]));
  const nice = niceCeil(max);
  const W = 720;
  const H = 220;
  const top = 12;
  const bottom = 26;
  const left = 54;
  const plotH = H - top - bottom;
  const slot = (W - left) / months.length;
  const barW = Math.min(16, slot / 3.2);
  const y = (v: number) => top + plotH - (v / nice) * plotH;
  const current = months[active];

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-4 text-xs text-ink-soft">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-ink/80" /> Billed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-brand-500" /> Collected
          </span>
        </div>
        {current && (
          <p className="num text-xs text-ink-soft" aria-live="polite">
            {monthFmt.format(new Date(`${current.month}-01T00:00:00Z`))} {current.month.slice(0, 4)}: billed <strong className="text-ink">{formatMoney(current.billed, currency)}</strong>, collected{" "}
            <strong className="text-brand-700">{formatMoney(current.collected, currency)}</strong>
          </p>
        )}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Monthly billed and collected amounts for the last 12 months">
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={left} x2={W} y1={y(nice * f)} y2={y(nice * f)} stroke="#e3e6ec" strokeDasharray={f === 0 ? undefined : "3 4"} />
            <text x={left - 8} y={y(nice * f) + 4} textAnchor="end" className="fill-ink-faint text-[11px]">
              {formatMoneyCompact(nice * f, currency)}
            </text>
          </g>
        ))}
        {months.map((m, i) => {
          const cx = left + slot * i + slot / 2;
          const isActive = i === active;
          return (
            <g
              key={m.month}
              tabIndex={0}
              role="button"
              aria-label={`${m.month}: billed ${formatMoney(m.billed, currency)}, collected ${formatMoney(m.collected, currency)}`}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              className="cursor-default outline-none"
            >
              <rect x={left + slot * i} y={top} width={slot} height={plotH} fill={isActive ? "#14213d" : "transparent"} opacity={0.04} />
              <rect x={cx - barW - 1.5} y={y(m.billed)} width={barW} height={Math.max(0, top + plotH - y(m.billed))} rx={3} className="fill-ink/80" />
              <rect x={cx + 1.5} y={y(m.collected)} width={barW} height={Math.max(0, top + plotH - y(m.collected))} rx={3} className="fill-brand-500" />
              <text x={cx} y={H - 8} textAnchor="middle" className={isActive ? "fill-ink text-[11px] font-semibold" : "fill-ink-faint text-[11px]"}>
                {monthFmt.format(new Date(`${m.month}-01T00:00:00Z`))}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function niceCeil(v: number): number {
  const exp = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / exp;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return step * exp;
}
