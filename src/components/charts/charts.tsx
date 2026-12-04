"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * GRÁFICOS LEVES EM SVG
 * Sem bibliotecas externas. Cada gráfico tem:
 *  - dica ao passar o mouse/tocar (tooltip);
 *  - descrição acessível e uma visão em tabela (ChartFrame).
 */

const INK_3 = "#8A8698";
const GRID = "#EEECEF";

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

function Tooltip({ x, y, width, children }: { x: number; y: number; width: number; children: ReactNode }) {
  const left = Math.min(Math.max(x, 70), Math.max(70, width - 70));
  return (
    <div
      role="status"
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-[10px] bg-navy px-3 py-2 text-[12px] leading-snug text-white shadow-lg"
      style={{ left, top: y - 10 }}
    >
      {children}
    </div>
  );
}

/** Moldura com título, alternância gráfico/tabela e legenda opcional. */
export function ChartFrame({
  title,
  description,
  table,
  children,
  legend,
  action,
}: {
  title: string;
  description?: string;
  table: { head: string[]; rows: (string | number)[][] };
  children: ReactNode;
  legend?: ReactNode;
  action?: ReactNode;
}) {
  const [asTable, setAsTable] = useState(false);
  return (
    <section className="panel flex flex-col">
      <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5 pb-2">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
          {description && <p className="mt-0.5 text-[13px] text-ink-3">{description}</p>}
        </div>
        <div className="flex items-center gap-2">
          {action}
          <button
            type="button"
            onClick={() => setAsTable(!asTable)}
            aria-pressed={asTable}
            className="rounded-[8px] border border-line px-2.5 py-1 text-[12px] font-medium text-ink-2 hover:border-lilac hover:text-ink"
          >
            {asTable ? "Ver gráfico" : "Ver tabela"}
          </button>
        </div>
      </div>
      {legend && !asTable && <div className="px-5 pb-1">{legend}</div>}
      <div className="px-3 pb-4 sm:px-5">
        {asTable ? (
          <div className="max-h-[320px] overflow-auto rounded-[10px] border border-line">
            <table className="w-full text-left text-[13px]">
              <thead className="sticky top-0 bg-canvas text-[12px] text-ink-3">
                <tr>
                  {table.head.map((h) => (
                    <th key={h} scope="col" className="px-3 py-2 font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {table.rows.map((r, i) => (
                  <tr key={i}>
                    {r.map((c, j) => (
                      <td key={j} className={cn("px-3 py-2 tabular", j === 0 ? "text-ink" : "text-ink-2")}>
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  );
}

export interface LinePoint {
  label: string;
  /** null = sem dados no período (o traço é interrompido). */
  value: number | null;
  detail?: string;
}

/** Linha única, escala 0–100%, com mira (crosshair) e dica. */
export function LineChart({ points, height = 220, color = "#7A55D6", ariaLabel, reference }: { points: LinePoint[]; height?: number; color?: string; ariaLabel: string; reference?: { value: number; label: string } }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const pad = { l: 36, r: 12, t: 14, b: 26 };
  const w = Math.max(0, width - pad.l - pad.r);
  const h = height - pad.t - pad.b;
  const x = (i: number) => pad.l + (points.length <= 1 ? w / 2 : (i / (points.length - 1)) * w);
  const y = (v: number) => pad.t + h - v * h;

  // Segmentos contínuos (quebra onde não há dados).
  const segments: { i: number; v: number }[][] = [];
  let cur: { i: number; v: number }[] = [];
  points.forEach((p, i) => {
    if (p.value === null) {
      if (cur.length) segments.push(cur);
      cur = [];
    } else cur.push({ i, v: p.value });
  });
  if (cur.length) segments.push(cur);

  const step = points.length > 1 ? w / (points.length - 1) : w;
  const labelEvery = Math.max(1, Math.ceil(points.length / Math.max(1, Math.floor(w / 64))));

  return (
    <div ref={ref} className="relative" style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={ariaLabel} onMouseLeave={() => setHover(null)}>
          {[0, 0.25, 0.5, 0.75, 1].map((g) => (
            <g key={g}>
              <line x1={pad.l} x2={pad.l + w} y1={y(g)} y2={y(g)} stroke={GRID} strokeWidth={1} />
              <text x={pad.l - 8} y={y(g)} dy="0.32em" textAnchor="end" fontSize={11} fill={INK_3}>
                {Math.round(g * 100)}%
              </text>
            </g>
          ))}
          {reference && (
            <g>
              <line x1={pad.l} x2={pad.l + w} y1={y(reference.value)} y2={y(reference.value)} stroke={INK_3} strokeDasharray="3 4" strokeWidth={1} />
              <text x={pad.l + 6} y={y(reference.value) - 6} textAnchor="start" fontSize={11} fill={INK_3}>
                {reference.label}
              </text>
            </g>
          )}
          {points.map((p, i) =>
            (i % labelEvery === 0 && points.length - 1 - i >= labelEvery) || i === points.length - 1 ? (
              <text key={i} x={x(i)} y={height - 8} textAnchor={points.length > 1 && i === points.length - 1 ? "end" : points.length > 1 && i === 0 ? "start" : "middle"} fontSize={11} fill={INK_3}>
                {p.label}
              </text>
            ) : null,
          )}
          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + h} stroke="#C9C5CF" strokeWidth={1} />}
          {segments.map((seg, k) => (
            <path key={k} d={seg.map((s, j) => `${j ? "L" : "M"}${x(s.i)},${y(s.v)}`).join(" ")} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          ))}
          {points.map((p, i) =>
            p.value === null ? null : (
              <circle key={i} cx={x(i)} cy={y(p.value)} r={hover === i ? 5 : 4} fill={color} stroke="#fff" strokeWidth={2} />
            ),
          )}
          {/* Áreas de captura maiores que a marca */}
          {points.map((_, i) => (
            <rect
              key={i}
              x={x(i) - step / 2}
              y={pad.t}
              width={Math.max(step, 16)}
              height={h}
              fill="transparent"
              onMouseEnter={() => setHover(i)}
              onTouchStart={() => setHover(i)}
            />
          ))}
        </svg>
      )}
      {hover !== null && width > 0 && (
        <Tooltip x={x(hover)} y={points[hover].value === null ? pad.t + h / 2 : y(points[hover].value!)} width={width}>
          <p className="font-semibold">{points[hover].label}</p>
          <p className="text-white/80">{points[hover].value === null ? "Sem questões no período" : `${Math.round(points[hover].value! * 100)}% de acerto`}</p>
          {points[hover].detail && <p className="text-white/60">{points[hover].detail}</p>}
        </Tooltip>
      )}
    </div>
  );
}

/** Passo "redondo" para o eixo (no máximo ~4 divisões). */
function niceStep(max: number) {
  const candidates = [1, 2, 5, 10, 15, 30, 60, 120, 180, 240, 300, 600, 1200, 1800, 3000, 6000];
  return candidates.find((c) => max / c <= 4) ?? Math.ceil(max / 4);
}

export interface BarDatum {
  label: string;
  value: number;
  tooltip: ReactNode;
  highlight?: boolean;
}

/** Barras verticais com topo arredondado ancorado na base, dica por barra. */
export function BarChart({ bars, height = 200, color = "#2F7FD8", ariaLabel, format = (v: number) => String(v), goal }: { bars: BarDatum[]; height?: number; color?: string; ariaLabel: string; format?: (v: number) => string; goal?: { value: number; label: string } }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const clip = useId().replace(/:/g, "");
  const pad = { l: 40, r: 8, t: 14, b: 26 };
  const w = Math.max(0, width - pad.l - pad.r);
  const h = height - pad.t - pad.b;
  const raw = Math.max(1, goal?.value ?? 0, ...bars.map((b) => b.value));
  const stepSize = niceStep(raw);
  const max = Math.ceil((raw * 1.05) / stepSize) * stepSize;
  const band = bars.length ? w / bars.length : 0;
  const barW = Math.max(2, Math.min(28, band - 2));
  const y = (v: number) => pad.t + h - (v / max) * h;
  const ticks = Array.from({ length: Math.round(max / stepSize) + 1 }, (_, i) => i * stepSize);
  const labelEvery = Math.max(1, Math.ceil(bars.length / Math.max(1, Math.floor(w / 44))));

  return (
    <div ref={ref} className="relative" style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={ariaLabel} onMouseLeave={() => setHover(null)}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={pad.l + w} y1={y(t)} y2={y(t)} stroke={GRID} />
              <text x={pad.l - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill={INK_3}>
                {format(t)}
              </text>
            </g>
          ))}
          {goal && (
            <g>
              <line x1={pad.l} x2={pad.l + w} y1={y(goal.value)} y2={y(goal.value)} stroke={INK_3} strokeDasharray="3 4" />
              <text x={pad.l + w} y={y(goal.value) - 6} textAnchor="end" fontSize={11} fill={INK_3} stroke="#fff" strokeWidth={3} paintOrder="stroke">
                {goal.label}
              </text>
            </g>
          )}
          <defs>
            <clipPath id={clip}>
              <rect x={0} y={0} width={width} height={pad.t + h} />
            </clipPath>
          </defs>
          {bars.map((b, i) => {
            const cx = pad.l + band * i + band / 2;
            const top = y(b.value);
            const bh = pad.t + h - top;
            return (
              <g key={i} clipPath={`url(#${clip})`}>
                {b.value > 0 && (
                  <rect x={cx - barW / 2} y={top} width={barW} height={bh + 4} rx={Math.min(4, barW / 2)} fill={color} opacity={hover === null || hover === i ? (b.highlight === false ? 0.45 : 1) : 0.55} />
                )}
              </g>
            );
          })}
          {bars.map((b, i) =>
            (i % labelEvery === 0 && bars.length - 1 - i >= labelEvery) || i === bars.length - 1 ? (
              <text key={i} x={pad.l + band * i + band / 2} y={height - 8} textAnchor="middle" fontSize={11} fill={INK_3}>
                {b.label}
              </text>
            ) : null,
          )}
          {bars.map((_, i) => (
            <rect key={i} x={pad.l + band * i} y={pad.t} width={band} height={h} fill="transparent" onMouseEnter={() => setHover(i)} onTouchStart={() => setHover(i)} />
          ))}
        </svg>
      )}
      {hover !== null && width > 0 && (
        <Tooltip x={pad.l + band * hover + band / 2} y={y(bars[hover].value)} width={width}>
          {bars[hover].tooltip}
        </Tooltip>
      )}
    </div>
  );
}

export interface HBarRow {
  id: string;
  label: string;
  value: number;
  color: string;
  valueLabel: string;
  tooltip: ReactNode;
}

/** Barras horizontais rotuladas (uma por categoria), escala fixa 0–100. */
export function HBarList({ rows, ariaLabel }: { rows: HBarRow[]; ariaLabel: string }) {
  const [hover, setHover] = useState<string | null>(null);
  return (
    <ul aria-label={ariaLabel} className="space-y-3">
      {rows.map((r) => (
        <li key={r.id} className="relative" onMouseEnter={() => setHover(r.id)} onMouseLeave={() => setHover(null)}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-[13px]">
            <span className="flex min-w-0 items-center gap-2 text-ink">
              <span className="size-2.5 shrink-0 rounded-[3px]" style={{ background: r.color }} aria-hidden />
              <span className="truncate">{r.label}</span>
            </span>
            <span className="shrink-0 font-medium text-ink tabular">{r.valueLabel}</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-line" tabIndex={0} onFocus={() => setHover(r.id)} onBlur={() => setHover(null)} aria-label={`${r.label}: ${r.valueLabel}`}>
            <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${Math.max(0, Math.min(100, r.value))}%`, background: r.color }} />
          </div>
          {hover === r.id && (
            <div role="status" className="pointer-events-none absolute right-0 top-full z-10 mt-1.5 rounded-[10px] bg-navy px-3 py-2 text-[12px] leading-snug text-white shadow-lg">
              {r.tooltip}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
