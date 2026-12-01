import React, { memo, useState } from 'react';
import { fmtId } from '../utils/fickModel';

function nearestIndexFromEvent(e, w, padL, plotW, count) {
  const rect = e.currentTarget.getBoundingClientRect();
  const relX = ((e.clientX - rect.left) / rect.width) * w;
  const clamped = Math.max(padL, Math.min(padL + plotW, relX));
  const frac = (clamped - padL) / Math.max(1, plotW);
  return Math.max(0, Math.min(count - 1, Math.round(frac * Math.max(1, count - 1))));
}

export const MiniSparkline = memo(function MiniSparkline({ values, color }) {
  if (!values || values.length < 2) return null;
  const w = 74;
  const h = 24;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(0.01, max - min);

  const pts = values.map((v, i) => {
    const x = 2 + (i / (values.length - 1)) * (w - 6);
    const y = 3 + (1 - (v - min) / span) * (h - 6);
    return [x, y];
  });

  const d = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const last = pts[pts.length - 1];

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" style={{ flexShrink: 0 }}>
      <path d={d} fill="none" stroke={color} strokeWidth="1.8" opacity="0.9" />
      <circle cx={last[0]} cy={last[1]} r="2.4" fill={color} />
    </svg>
  );
});

export const FickCurveChart = memo(function FickCurveChart({ history, cSat, maxFluxScale = 165, theme }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const c = theme.svg;
  const w = 480;
  const h = 224;
  const padL = 44;
  const padR = 46;
  const padT = 22;
  const padB = 38;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const data = history.length > 0 ? history : [{ t: 0, conc: 0, flux: 0, saturationPct: 0, liRecovery: 0 }];
  const latest = data[data.length - 1];
  const maxC = Math.max(cSat * 1.12, 25);
  const maxJ = Math.max(maxFluxScale, ...data.map((d) => d.flux * 1.08));

  const toX = (i) => padL + (i / Math.max(1, data.length - 1)) * plotW;
  const toYC = (val) => padT + plotH - (Math.min(val, maxC) / maxC) * plotH;
  const toYJ = (val) => padT + plotH - (Math.min(val, maxJ) / maxJ) * plotH;

  const concPath = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toYC(d.conc).toFixed(1)}`).join(' ');
  const concArea = concPath + ` L ${toX(data.length - 1).toFixed(1)} ${padT + plotH} L ${toX(0).toFixed(1)} ${padT + plotH} Z`;
  const fluxPath = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toYJ(d.flux).toFixed(1)}`).join(' ');

  const satY = toYC(cSat);
  const sat90Y = toYC(cSat * 0.9);
  const active = hoverIdx !== null && data[hoverIdx] ? data[hoverIdx] : null;
  const activeX = hoverIdx !== null ? toX(hoverIdx) : null;
  const flipLeft = hoverIdx !== null && hoverIdx > data.length * 0.52;

  const lastX = toX(data.length - 1);
  const lastYC = toYC(latest.conc);
  const lastYJ = toYJ(latest.flux);

  return (
    <div style={{ position: 'relative' }}>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label="Grafik Kinetika Hukum Fick Konsentrasi vs Fluks Difusi"
        onMouseMove={(e) => data.length > 1 && setHoverIdx(nearestIndexFromEvent(e, w, padL, plotW, data.length))}
        onMouseLeave={() => setHoverIdx(null)}
        style={{
          width: '100%',
          height: 'auto',
          background: c.canvas,
          border: '1px solid var(--border-subtle)',
          borderRadius: 11,
          cursor: 'crosshair',
          display: 'block',
        }}
      >
        <defs>
          <linearGradient id="concFillGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={c.cyan} stopOpacity={theme.isLight ? '0.2' : '0.28'} />
            <stop offset="100%" stopColor={c.cyan} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const y = padT + plotH * f;
          return (
            <g key={f}>
              <line x1={padL} y1={y} x2={padL + plotW} y2={y} stroke={c.grid} strokeDasharray={f === 1 ? undefined : '3 3'} />
              <text x={padL - 6} y={y + 3} textAnchor="end" fill={c.cyan} fontSize="8.5" fontFamily="JetBrains Mono">
                {(maxC * (1 - f)).toFixed(0)}
              </text>
              <text x={padL + plotW + 6} y={y + 3} textAnchor="start" fill={c.emerald} fontSize="8.5" fontFamily="JetBrains Mono">
                {fmtId(maxJ * (1 - f), 1)}
              </text>
            </g>
          );
        })}

        <rect x={padL} y={satY} width={plotW} height={Math.max(2, sat90Y - satY)} fill="rgba(245, 158, 11, 0.12)" />
        <line x1={padL} y1={satY} x2={padL + plotW} y2={satY} stroke={c.amber} strokeDasharray="4 3" strokeWidth="1.3" />
        <text x={padL + 6} y={satY - 4} fill={c.amber} fontSize="8.3" fontFamily="JetBrains Mono" fontWeight="600">
          C_sat (Simulasi) = {fmtId(cSat, 1)} g/L (Zona Injeksi ≥90%)
        </text>

        {data.map((d, idx) => {
          if (!d.cycleInjected || idx <= 0) return null;
          const xPos = toX(idx);
          const pillX = Math.max(padL + 26, Math.min(padL + plotW - 26, xPos));
          return (
            <g key={`inj-${idx}`}>
              <line x1={xPos} y1={satY + 2} x2={xPos} y2={padT + plotH - 18} stroke={c.teal} strokeWidth="1.3" strokeDasharray="2 3" />
              <rect x={pillX - 24} y={padT + plotH - 18} width="48" height="13" rx="3" fill={c.badgeBg} stroke={c.teal} strokeWidth="0.9" />
              <text x={pillX} y={padT + plotH - 9} textAnchor="middle" fill={c.teal} fontSize="7.4" fontFamily="JetBrains Mono" fontWeight="700">
                DES SWAP
              </text>
            </g>
          );
        })}

        <text x="10" y={padT + plotH / 2} transform={`rotate(-90 10 ${padT + plotH / 2})`} textAnchor="middle" fill={c.cyan} fontSize="8.3">
          Conc (g/L)
        </text>
        <text x={w - 8} y={padT + plotH / 2} transform={`rotate(90 ${w - 8} ${padT + plotH / 2})`} textAnchor="middle" fill={c.emerald} fontSize="8.3">
          Fluks J
        </text>

        {data.length > 1 && (
          <>
            <path d={concArea} fill="url(#concFillGrad)" />
            <path d={concPath} fill="none" stroke={c.cyan} strokeWidth="2.4" />
            <path d={fluxPath} fill="none" stroke={c.emerald} strokeWidth="2.2" strokeDasharray="4 2" />
            {data.map((d, i) => (
              <g key={i}>
                <circle cx={toX(i)} cy={toYC(d.conc)} r="1.8" fill={c.cyan} opacity="0.65" />
                <circle cx={toX(i)} cy={toYJ(d.flux)} r="1.8" fill={c.emerald} opacity="0.65" />
              </g>
            ))}
          </>
        )}

        {hoverIdx === null && (
          <g>
            <circle cx={lastX} cy={lastYC} r="4" fill={c.cyan} opacity="0.45" className="chart-pulse" />
            <circle cx={lastX} cy={lastYC} r="3.5" fill={c.cyan} stroke={c.canvas} strokeWidth="1.3" />
            <circle cx={lastX} cy={lastYJ} r="4" fill={c.emerald} opacity="0.45" className="chart-pulse" />
            <circle cx={lastX} cy={lastYJ} r="3.5" fill={c.emerald} stroke={c.canvas} strokeWidth="1.3" />
          </g>
        )}

        {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
          const idx = Math.min(data.length - 1, Math.round(frac * Math.max(0, data.length - 1)));
          return (
            <text key={frac} x={toX(idx)} y={padT + plotH + 14} textAnchor="middle" fill={c.textMuted} fontSize="8.3" fontFamily="JetBrains Mono">
              {data[idx]?.tTotal ?? data[idx]?.t ?? 0}m
            </text>
          );
        })}

        {active && activeX !== null && (
          <g>
            <line x1={activeX} y1={padT} x2={activeX} y2={padT + plotH} stroke={c.textMuted} strokeDasharray="3 3" strokeWidth="1" />
            <circle cx={activeX} cy={toYC(active.conc)} r="4.2" fill={c.cyan} stroke={c.canvas} strokeWidth="1.5" />
            <circle cx={activeX} cy={toYJ(active.flux)} r="4.2" fill={c.emerald} stroke={c.canvas} strokeWidth="1.5" />
          </g>
        )}

        <rect x={padL} y={h - 11} width="10" height="3" fill={c.cyan} />
        <text x={padL + 14} y={h - 7} fill={c.textSub} fontSize="8.3">
          C(t): <tspan fill={c.cyan} fontFamily="JetBrains Mono" fontWeight="700">{fmtId(latest.conc, 2)} g/L</tspan>
        </text>
        <rect x={padL + 150} y={h - 11} width="10" height="3" fill={c.emerald} />
        <text x={padL + 164} y={h - 7} fill={c.textSub} fontSize="8.3">
          Fluks J: <tspan fill={c.emerald} fontFamily="JetBrains Mono" fontWeight="700">{fmtId(latest.flux, 2)} mmol/m²·s</tspan>
        </text>
      </svg>

      {active && (
        <div
          className="mono"
          style={{
            position: 'absolute',
            top: 12,
            ...(flipLeft ? { left: '12%' } : { right: '12%' }),
            background: c.tooltipBg,
            border: '1px solid var(--border-bright)',
            borderRadius: 8,
            padding: '7px 10px',
            fontSize: '0.75rem',
            lineHeight: 1.45,
            pointerEvents: 'none',
            boxShadow: 'var(--shadow-panel)',
          }}
        >
          <div style={{ color: 'var(--text-muted)' }}>Waktu total = {active.tTotal ?? active.t} m (Siklus: {active.t} m)</div>
          <div style={{ color: 'var(--accent-secondary)', fontWeight: 700 }}>
            Conc: {fmtId(active.conc, 2)} g/L ({fmtId(active.saturationPct, 1)}%)
          </div>
          <div style={{ color: 'var(--accent-success)', fontWeight: 700 }}>Fluks J: {fmtId(active.flux, 2)} mmol/m²·s</div>
        </div>
      )}
    </div>
  );
});

export const SensorTrendChart = memo(function SensorTrendChart({ history, theme }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const [showPh, setShowPh] = useState(true);
  const c = theme.svg;
  const w = 480;
  const h = 224;
  const padL = 44;
  const padR = 44;
  const padT = 22;
  const padB = 38;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const data = history.length > 0 ? history : [{ t: 0, ec: 20, temp: 80, ph: 2.3 }];
  const latest = data[data.length - 1];
  const maxEc = 60;

  const toX = (i) => padL + (i / Math.max(1, data.length - 1)) * plotW;
  const toYEc = (v) => padT + plotH - (Math.min(v, maxEc) / maxEc) * plotH;
  const toYTemp = (v) => padT + plotH - ((Math.max(40, Math.min(100, v)) - 40) / 60) * plotH;
  const toYPh = (v) => padT + plotH - ((Math.max(1.5, Math.min(4.0, v)) - 1.5) / 2.5) * plotH;

  const ecPath = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toYEc(d.ec).toFixed(1)}`).join(' ');
  const tempPath = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toYTemp(d.temp).toFixed(1)}`).join(' ');
  const phPath = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toYPh(d.ph).toFixed(1)}`).join(' ');

  const optTopY = toYTemp(90);
  const optBotY = toYTemp(70);
  const active = hoverIdx !== null && data[hoverIdx] ? data[hoverIdx] : null;
  const activeX = hoverIdx !== null ? toX(hoverIdx) : null;
  const flipLeft = hoverIdx !== null && hoverIdx > data.length * 0.52;

  const lastX = toX(data.length - 1);

  return (
    <div style={{ position: 'relative' }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 6 }}>
        <button
          type="button"
          aria-pressed={showPh}
          className={`btn btn-sm ${showPh ? 'btn-active-emerald' : ''}`}
          onClick={() => setShowPh((s) => !s)}
        >
          {showPh ? 'Overlay pH: ON' : 'Overlay pH: OFF'}
        </button>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label="Grafik Tren Sensor Inline EC Suhu dan pH"
        onMouseMove={(e) => data.length > 1 && setHoverIdx(nearestIndexFromEvent(e, w, padL, plotW, data.length))}
        onMouseLeave={() => setHoverIdx(null)}
        style={{
          width: '100%',
          height: 'auto',
          background: c.canvas,
          border: '1px solid var(--border-subtle)',
          borderRadius: 11,
          cursor: 'crosshair',
          display: 'block',
        }}
      >
        <rect x={padL} y={optTopY} width={plotW} height={optBotY - optTopY} fill="rgba(16, 185, 129, 0.1)" />
        <text x={padL + 6} y={optTopY + 11} fill={c.emerald} fontSize="8.2" fontFamily="JetBrains Mono" fontWeight="600">
          Jendela Termal Optimal (70–90 °C)
        </text>

        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const y = padT + plotH * f;
          const tVal = 40 + 60 * (1 - f);
          return (
            <g key={f}>
              <line x1={padL} y1={y} x2={padL + plotW} y2={y} stroke={c.grid} strokeDasharray={f === 1 ? undefined : '3 3'} />
              <text x={padL - 6} y={y + 3} textAnchor="end" fill={c.violet} fontSize="8.5" fontFamily="JetBrains Mono">
                {(maxEc * (1 - f)).toFixed(0)}
              </text>
              <text x={padL + plotW + 6} y={y + 3} textAnchor="start" fill={c.amber} fontSize="8.5" fontFamily="JetBrains Mono">
                {tVal.toFixed(0)}°
              </text>
            </g>
          );
        })}

        <text x="10" y={padT + plotH / 2} transform={`rotate(-90 10 ${padT + plotH / 2})`} textAnchor="middle" fill={c.violet} fontSize="8.3">
          EC (mS/cm)
        </text>
        <text x={w - 8} y={padT + plotH / 2} transform={`rotate(90 ${w - 8} ${padT + plotH / 2})`} textAnchor="middle" fill={c.amber} fontSize="8.3">
          Suhu (°C)
        </text>

        {data.length > 1 && (
          <>
            <path d={ecPath} fill="none" stroke={c.violet} strokeWidth="2.3" />
            <path d={tempPath} fill="none" stroke={c.amber} strokeWidth="2.1" />
            {showPh && <path d={phPath} fill="none" stroke={c.emerald} strokeWidth="1.8" strokeDasharray="3 3" />}
            {data.map((d, i) => (
              <g key={i}>
                <circle cx={toX(i)} cy={toYEc(d.ec)} r="1.7" fill={c.violet} opacity="0.6" />
                <circle cx={toX(i)} cy={toYTemp(d.temp)} r="1.7" fill={c.amber} opacity="0.6" />
              </g>
            ))}
          </>
        )}

        {hoverIdx === null && (
          <g>
            <circle cx={lastX} cy={toYEc(latest.ec)} r="4" fill={c.violet} opacity="0.45" className="chart-pulse" />
            <circle cx={lastX} cy={toYEc(latest.ec)} r="3.5" fill={c.violet} stroke={c.canvas} strokeWidth="1.3" />
            <circle cx={lastX} cy={toYTemp(latest.temp)} r="4" fill={c.amber} opacity="0.45" className="chart-pulse" />
            <circle cx={lastX} cy={toYTemp(latest.temp)} r="3.5" fill={c.amber} stroke={c.canvas} strokeWidth="1.3" />
          </g>
        )}

        {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
          const idx = Math.min(data.length - 1, Math.round(frac * Math.max(0, data.length - 1)));
          return (
            <text key={frac} x={toX(idx)} y={padT + plotH + 14} textAnchor="middle" fill={c.textMuted} fontSize="8.3" fontFamily="JetBrains Mono">
              {data[idx]?.tTotal ?? data[idx]?.t ?? 0}m
            </text>
          );
        })}

        {active && activeX !== null && (
          <g>
            <line x1={activeX} y1={padT} x2={activeX} y2={padT + plotH} stroke={c.textMuted} strokeDasharray="3 3" strokeWidth="1" />
            <circle cx={activeX} cy={toYEc(active.ec)} r="4.2" fill={c.violet} stroke={c.canvas} strokeWidth="1.5" />
            <circle cx={activeX} cy={toYTemp(active.temp)} r="4.2" fill={c.amber} stroke={c.canvas} strokeWidth="1.5" />
          </g>
        )}

        <rect x={padL} y={h - 11} width="10" height="3" fill={c.violet} />
        <text x={padL + 14} y={h - 7} fill={c.textSub} fontSize="8.2">
          EC: <tspan fill={c.violet} fontFamily="JetBrains Mono" fontWeight="700">{fmtId(latest.ec, 1)}</tspan>
        </text>
        <rect x={padL + 92} y={h - 11} width="10" height="3" fill={c.amber} />
        <text x={padL + 106} y={h - 7} fill={c.textSub} fontSize="8.2">
          Suhu: <tspan fill={c.amber} fontFamily="JetBrains Mono" fontWeight="700">{fmtId(latest.temp, 1)}°C</tspan>
        </text>
        {showPh && (
          <>
            <rect x={padL + 195} y={h - 11} width="10" height="3" fill={c.emerald} />
            <text x={padL + 209} y={h - 7} fill={c.textSub} fontSize="8.2">
              pH: <tspan fill={c.emerald} fontFamily="JetBrains Mono" fontWeight="700">{fmtId(latest.ph, 2)}</tspan>
            </text>
          </>
        )}
      </svg>

      {active && (
        <div
          className="mono"
          style={{
            position: 'absolute',
            top: 44,
            ...(flipLeft ? { left: '12%' } : { right: '12%' }),
            background: c.tooltipBg,
            border: '1px solid var(--border-bright)',
            borderRadius: 8,
            padding: '7px 10px',
            fontSize: '0.75rem',
            lineHeight: 1.45,
            pointerEvents: 'none',
            boxShadow: 'var(--shadow-panel)',
          }}
        >
          <div style={{ color: 'var(--text-muted)' }}>Waktu total = {active.tTotal ?? active.t} m (Siklus: {active.t} m)</div>
          <div style={{ color: 'var(--accent-violet)', fontWeight: 700 }}>
            EC: {fmtId(active.ec, 1)} mS/cm | pH: {fmtId(active.ph, 2)}
          </div>
          <div style={{ color: 'var(--accent-warning)', fontWeight: 700 }}>Suhu: {fmtId(active.temp, 1)} °C</div>
        </div>
      )}
    </div>
  );
});

export const SpatialDiffusionChart = memo(function SpatialDiffusionChart({
  profile,
  cSat,
  dissolvedConc,
  concGradient,
  fickFlux,
  theme,
}) {
  const c = theme.svg;
  const w = 460;
  const h = 210;
  const padL = 46;
  const padR = 20;
  const padT = 22;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const maxC = Math.max(cSat * 1.1, 25);

  const toX = (i) => padL + (i / Math.max(1, profile.length - 1)) * plotW;
  const toY = (val) => padT + plotH - (Math.min(val, maxC) / maxC) * plotH;

  const linePath = profile.map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(p.conc).toFixed(1)}`).join(' ');
  const areaPath =
    linePath + ` L ${toX(profile.length - 1).toFixed(1)} ${padT + plotH} L ${toX(0).toFixed(1)} ${padT + plotH} Z`;
  const endY = toY(dissolvedConc);
  const badgeY = Math.max(padT + 22, endY - 26);

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      role="img"
      aria-label="Profil Gradien Konsentrasi Lapisan Batas Hukum Fick"
      style={{
        width: '100%',
        height: 'auto',
        background: c.canvas,
        border: '1px solid var(--border-subtle)',
        borderRadius: 11,
        display: 'block',
      }}
    >
      <defs>
        <linearGradient id="spatialGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={c.emerald} stopOpacity={theme.isLight ? '0.24' : '0.34'} />
          <stop offset="100%" stopColor={c.cyan} stopOpacity="0.06" />
        </linearGradient>
      </defs>

      {[0, 0.25, 0.5, 0.75, 1].map((f) => {
        const y = padT + plotH * f;
        return (
          <g key={f}>
            <line x1={padL} y1={y} x2={padL + plotW} y2={y} stroke={c.grid} strokeDasharray={f === 1 ? undefined : '3 3'} />
            <text x={padL - 6} y={y + 3} textAnchor="end" fill={c.textMuted} fontSize="8.5" fontFamily="JetBrains Mono">
              {(maxC * (1 - f)).toFixed(0)}
            </text>
          </g>
        );
      })}

      <rect x={padL} y={padT} width="12" height={plotH} fill="rgba(245, 158, 11, 0.16)" />
      <rect x={padL + 16} y={padT + 3} width="182" height="16" rx="4" fill={c.badgeBg} stroke={c.amber} strokeWidth="0.9" />
      <text x={padL + 22} y={padT + 14} fill={c.amber} fontSize="8.2" fontFamily="JetBrains Mono" fontWeight="600">
        Permukaan Katoda (C_s = {fmtId(cSat, 1)} g/L)
      </text>

      <path d={areaPath} fill="url(#spatialGrad)" />
      <path d={linePath} fill="none" stroke={c.emerald} strokeWidth="2.6" />

      <circle cx={toX(0)} cy={toY(cSat)} r="4" fill={c.amber} />
      <circle cx={toX(profile.length - 1)} cy={endY} r="4.5" fill={c.cyan} stroke={c.canvas} strokeWidth="1.3" />

      <rect x={padL + plotW - 120} y={badgeY} width="116" height="17" rx="4" fill={c.badgeBg} stroke={c.cyan} strokeWidth="0.9" />
      <text x={padL + plotW - 62} y={badgeY + 11.5} textAnchor="middle" fill={c.cyan} fontSize="8.2" fontFamily="JetBrains Mono" fontWeight="600">
        Bulk DES: {fmtId(dissolvedConc, 2)} g/L
      </text>

      <text x={padL} y={padT + plotH + 15} fill={c.textMuted} fontSize="8.5" fontFamily="JetBrains Mono">
        x = 0 mm
      </text>
      <text x={padL + plotW / 2} y={padT + plotH + 15} textAnchor="middle" fill={c.emerald} fontSize="8.1" fontFamily="JetBrains Mono" fontWeight="600">
        dC/dx = {fmtId(concGradient, 2)}×10⁶ mol/m⁴ → J = {fmtId(fickFlux, 2)} mmol/m²·s
      </text>
      <text x={padL + plotW} y={padT + plotH + 15} textAnchor="end" fill={c.textMuted} fontSize="8.5" fontFamily="JetBrains Mono">
        δ = 0,12 mm
      </text>
    </svg>
  );
});

export const ThermalSweepChart = memo(function ThermalSweepChart({ sweepData, currentTempC, theme }) {
  const c = theme.svg;
  const w = 460;
  const h = 210;
  const padL = 44;
  const padR = 44;
  const padT = 22;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const maxVisc = Math.max(...sweepData.map((d) => d.viscosity), 50);
  const toX = (t) => padL + ((t - 45) / (98 - 45)) * plotW;
  const toYVisc = (v) => padT + plotH - (Math.min(v, maxVisc) / maxVisc) * plotH;
  const toYRec = (r) => padT + plotH - (Math.min(r, 100) / 100) * plotH;

  const viscPath = sweepData.map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(d.tempC).toFixed(1)} ${toYVisc(d.viscosity).toFixed(1)}`).join(' ');
  const recPath = sweepData.map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(d.tempC).toFixed(1)} ${toYRec(d.liRecovery).toFixed(1)}`).join(' ');

  const optX1 = toX(75);
  const optX2 = toX(88);
  const curX = Math.max(padL, Math.min(padL + plotW, toX(currentTempC)));

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      role="img"
      aria-label="Kurva Termal Arrhenius Viskositas vs Pemulihan Lithium"
      style={{
        width: '100%',
        height: 'auto',
        background: c.canvas,
        border: '1px solid var(--border-subtle)',
        borderRadius: 11,
        display: 'block',
      }}
    >
      <rect x={optX1} y={padT} width={optX2 - optX1} height={plotH} fill="rgba(16, 185, 129, 0.1)" />

      {[0, 0.5, 1].map((f) => {
        const y = padT + plotH * f;
        return (
          <g key={f}>
            <line x1={padL} y1={y} x2={padL + plotW} y2={y} stroke={c.grid} strokeDasharray={f === 1 ? undefined : '3 3'} />
            <text x={padL - 6} y={y + 3} textAnchor="end" fill={c.rose} fontSize="8.5" fontFamily="JetBrains Mono">
              {(maxVisc * (1 - f)).toFixed(0)}
            </text>
            <text x={padL + plotW + 6} y={y + 3} textAnchor="start" fill={c.emerald} fontSize="8.5" fontFamily="JetBrains Mono">
              {(100 * (1 - f)).toFixed(0)}%
            </text>
          </g>
        );
      })}

      <line x1={curX} y1={padT + 22} x2={curX} y2={padT + plotH} stroke={c.amber} strokeWidth="1.6" strokeDasharray="3 2" />

      <path d={viscPath} fill="none" stroke={c.rose} strokeWidth="2.4" />
      <path d={recPath} fill="none" stroke={c.emerald} strokeWidth="2.5" />

      <rect x={(optX1 + optX2) / 2 - 70} y={padT + 3} width="140" height="16" rx="4" fill={c.sweetSpotBg} stroke={c.emerald} strokeWidth="0.9" />
      <text x={(optX1 + optX2) / 2} y={padT + 14} textAnchor="middle" fill={c.emerald} fontSize="8" fontFamily="JetBrains Mono" fontWeight="600">
        Zona Simulasi (70–90 °C)
      </text>

      <rect x={Math.min(curX + 4, padL + plotW - 68)} y={padT + plotH - 20} width="64" height="15" rx="4" fill={c.badgeBg} stroke={c.amber} strokeWidth="0.9" />
      <text x={Math.min(curX + 36, padL + plotW - 36)} y={padT + plotH - 10} textAnchor="middle" fill={c.amber} fontSize="8.2" fontFamily="JetBrains Mono" fontWeight="600">
        Aktif: {currentTempC.toFixed(0)}°C
      </text>

      {[45, 65, 80, 98].map((t) => (
        <text key={t} x={toX(t)} y={padT + plotH + 14} textAnchor="middle" fill={c.textMuted} fontSize="8.5" fontFamily="JetBrains Mono">
          {t}°C
        </text>
      ))}

      <rect x={padL + 8} y={h - 11} width="10" height="3" fill={c.rose} />
      <text x={padL + 22} y={h - 7} fill={c.textSub} fontSize="8.4">Viskositas DES (mPa·s)</text>
      <rect x={padL + 172} y={h - 11} width="10" height="3" fill={c.emerald} />
      <text x={padL + 186} y={h - 7} fill={c.textSub} fontSize="8.4">Skenario Li (%)</text>
    </svg>
  );
});
