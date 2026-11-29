import React, { memo, useState } from 'react';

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
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ flexShrink: 0 }}>
      <path d={d} fill="none" stroke={color} strokeWidth="1.7" opacity="0.85" />
      <circle cx={last[0]} cy={last[1]} r="2.3" fill={color} />
    </svg>
  );
});

export const FickCurveChart = memo(function FickCurveChart({ history, cSat, maxFluxScale = 165 }) {
  const [hoverIdx, setHoverIdx] = useState(null);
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
  // Anchor maxJ to physical feedstock capacity so flux sweeps visibly across batches
  const maxJ = Math.max(maxFluxScale, ...data.map((d) => d.flux * 1.08));

  const toX = (i) => padL + (i / Math.max(1, data.length - 1)) * plotW;
  const toYC = (c) => padT + plotH - (Math.min(c, maxC) / maxC) * plotH;
  const toYJ = (j) => padT + plotH - (Math.min(j, maxJ) / maxJ) * plotH;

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
        onMouseMove={(e) => data.length > 1 && setHoverIdx(nearestIndexFromEvent(e, w, padL, plotW, data.length))}
        onMouseLeave={() => setHoverIdx(null)}
        style={{ width: '100%', height: 'auto', background: '#070f1d', borderRadius: 11, cursor: 'crosshair', display: 'block' }}
      >
        <defs>
          <linearGradient id="concFillGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Grid & Dual Axes */}
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const y = padT + plotH * f;
          const valC = maxC * (1 - f);
          const valJ = maxJ * (1 - f);
          return (
            <g key={f}>
              <line x1={padL} y1={y} x2={padL + plotW} y2={y} stroke="#152642" strokeDasharray={f === 1 ? undefined : '3 3'} />
              <text x={padL - 6} y={y + 3} textAnchor="end" fill="#7dd3fc" fontSize="8.5" fontFamily="JetBrains Mono">
                {valC.toFixed(0)}
              </text>
              <text x={padL + plotW + 6} y={y + 3} textAnchor="start" fill="#34d399" fontSize="8.5" fontFamily="JetBrains Mono">
                {valJ.toFixed(0)}
              </text>
            </g>
          );
        })}

        {/* Saturation warning zone (90% -> 100% C_sat) */}
        <rect x={padL} y={satY} width={plotW} height={Math.max(2, sat90Y - satY)} fill="rgba(245, 158, 11, 0.1)" />
        <line x1={padL} y1={satY} x2={padL + plotW} y2={satY} stroke="#f59e0b" strokeDasharray="4 3" strokeWidth="1.3" />
        <text x={padL + 6} y={satY - 4} fill="#fbbf24" fontSize="8.3" fontFamily="JetBrains Mono">
          C_sat AI = {cSat} g/L (Zona Injeksi DES ≥90%)
        </text>

        {/* AI Solvent Swap vertical markers */}
        {data.map((d, idx) => {
          if (!d.cycleInjected || idx <= 0) return null;
          const xPos = toX(idx);
          const pillX = Math.max(padL + 26, Math.min(padL + plotW - 26, xPos));
          return (
            <g key={`inj-${idx}`}>
              <line
                x1={xPos}
                y1={satY + 2}
                x2={xPos}
                y2={padT + plotH - 18}
                stroke="#22d3ee"
                strokeWidth="1.2"
                strokeDasharray="2 3"
              />
              <rect x={pillX - 24} y={padT + plotH - 18} width="48" height="13" rx="3" fill="#082f49" stroke="#22d3ee" strokeWidth="0.8" />
              <text x={pillX} y={padT + plotH - 9} textAnchor="middle" fill="#67e8f9" fontSize="7.4" fontFamily="JetBrains Mono">
                DES SWAP
              </text>
            </g>
          );
        })}

        {/* Axis titles */}
        <text x="10" y={padT + plotH / 2} transform={`rotate(-90 10 ${padT + plotH / 2})`} textAnchor="middle" fill="#38bdf8" fontSize="8.3">
          Conc (g/L)
        </text>
        <text x={w - 8} y={padT + plotH / 2} transform={`rotate(90 ${w - 8} ${padT + plotH / 2})`} textAnchor="middle" fill="#10b981" fontSize="8.3">
          Fluks J
        </text>

        {data.length > 1 && (
          <>
            <path d={concArea} fill="url(#concFillGrad)" />
            <path d={concPath} fill="none" stroke="#38bdf8" strokeWidth="2.3" />
            <path d={fluxPath} fill="none" stroke="#10b981" strokeWidth="2.1" strokeDasharray="4 2" />
            {data.map((d, i) => (
              <g key={i}>
                <circle cx={toX(i)} cy={toYC(d.conc)} r="1.8" fill="#38bdf8" opacity="0.65" />
                <circle cx={toX(i)} cy={toYJ(d.flux)} r="1.8" fill="#10b981" opacity="0.65" />
              </g>
            ))}
          </>
        )}

        {/* Live pulsing edge beacons */}
        {hoverIdx === null && (
          <g>
            <circle cx={lastX} cy={lastYC} r="4" fill="#38bdf8" opacity="0.5" className="chart-pulse" />
            <circle cx={lastX} cy={lastYC} r="3.4" fill="#38bdf8" stroke="#f8fafc" strokeWidth="1.2" />
            <circle cx={lastX} cy={lastYJ} r="4" fill="#10b981" opacity="0.5" className="chart-pulse" />
            <circle cx={lastX} cy={lastYJ} r="3.4" fill="#10b981" stroke="#f8fafc" strokeWidth="1.2" />
          </g>
        )}

        {/* X-axis scrolling minute ticks */}
        {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
          const idx = Math.min(data.length - 1, Math.round(frac * Math.max(0, data.length - 1)));
          return (
            <text key={frac} x={toX(idx)} y={padT + plotH + 14} textAnchor="middle" fill="#64748b" fontSize="8.2" fontFamily="JetBrains Mono">
              {data[idx]?.t ?? 0}m
            </text>
          );
        })}

        {/* Hover Crosshair */}
        {active && activeX !== null && (
          <g>
            <line x1={activeX} y1={padT} x2={activeX} y2={padT + plotH} stroke="#94a3b8" strokeDasharray="3 3" strokeWidth="1" />
            <circle cx={activeX} cy={toYC(active.conc)} r="4.2" fill="#38bdf8" stroke="#f8fafc" strokeWidth="1.5" />
            <circle cx={activeX} cy={toYJ(active.flux)} r="4.2" fill="#10b981" stroke="#f8fafc" strokeWidth="1.5" />
          </g>
        )}

        {/* Footer Legend with Live Readout */}
        <rect x={padL} y={h - 11} width="10" height="3" fill="#38bdf8" />
        <text x={padL + 14} y={h - 7} fill="#cbd5e1" fontSize="8.3">
          C(t): <tspan fill="#7dd3fc" fontFamily="JetBrains Mono">{latest.conc} g/L</tspan>
        </text>
        <rect x={padL + 150} y={h - 11} width="10" height="3" fill="#10b981" />
        <text x={padL + 164} y={h - 7} fill="#cbd5e1" fontSize="8.3">
          Fluks J: <tspan fill="#34d399" fontFamily="JetBrains Mono">{latest.flux} mmol/m²·s</tspan>
        </text>
      </svg>

      {active && (
        <div
          className="mono"
          style={{
            position: 'absolute',
            top: 12,
            ...(flipLeft ? { left: '12%' } : { right: '12%' }),
            background: 'rgba(6, 13, 24, 0.96)',
            border: '1px solid rgba(56, 189, 248, 0.5)',
            borderRadius: 8,
            padding: '6px 10px',
            fontSize: '0.7rem',
            lineHeight: 1.45,
            pointerEvents: 'none',
            boxShadow: '0 6px 20px rgba(0,0,0,0.45)',
          }}
        >
          <div style={{ color: '#94a3b8' }}>Siklus t = {active.t} menit</div>
          <div style={{ color: '#38bdf8' }}>Conc: {active.conc} g/L ({active.saturationPct}%)</div>
          <div style={{ color: '#34d399' }}>Fluks J: {active.flux} mmol/m²·s</div>
        </div>
      )}
    </div>
  );
});

export const SensorTrendChart = memo(function SensorTrendChart({ history }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const [showPh, setShowPh] = useState(true);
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

  // Zoom thermal scale to 40-100°C so PID waves around 82°C occupy readable space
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
          className={`btn btn-sm ${showPh ? 'btn-active-emerald' : ''}`}
          style={{ fontSize: '0.68rem', padding: '3px 9px' }}
          onClick={() => setShowPh((s) => !s)}
        >
          {showPh ? 'Overlay pH: ON' : 'Overlay pH: OFF'}
        </button>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        onMouseMove={(e) => data.length > 1 && setHoverIdx(nearestIndexFromEvent(e, w, padL, plotW, data.length))}
        onMouseLeave={() => setHoverIdx(null)}
        style={{ width: '100%', height: 'auto', background: '#070f1d', borderRadius: 11, cursor: 'crosshair', display: 'block' }}
      >
        {/* Optimal DES temperature window 70-90°C */}
        <rect x={padL} y={optTopY} width={plotW} height={optBotY - optTopY} fill="rgba(16, 185, 129, 0.08)" />
        <text x={padL + 6} y={optTopY + 11} fill="#34d399" fontSize="8" fontFamily="JetBrains Mono" opacity="0.9">
          Jendela Termal Optimal (70–90 °C)
        </text>

        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const y = padT + plotH * f;
          const tVal = 40 + 60 * (1 - f);
          return (
            <g key={f}>
              <line x1={padL} y1={y} x2={padL + plotW} y2={y} stroke="#152642" strokeDasharray={f === 1 ? undefined : '3 3'} />
              <text x={padL - 6} y={y + 3} textAnchor="end" fill="#c4b5fd" fontSize="8.5" fontFamily="JetBrains Mono">
                {(maxEc * (1 - f)).toFixed(0)}
              </text>
              <text x={padL + plotW + 6} y={y + 3} textAnchor="start" fill="#fbbf24" fontSize="8.5" fontFamily="JetBrains Mono">
                {tVal.toFixed(0)}°
              </text>
            </g>
          );
        })}

        <text x="10" y={padT + plotH / 2} transform={`rotate(-90 10 ${padT + plotH / 2})`} textAnchor="middle" fill="#a78bfa" fontSize="8.3">
          EC (mS/cm)
        </text>
        <text x={w - 8} y={padT + plotH / 2} transform={`rotate(90 ${w - 8} ${padT + plotH / 2})`} textAnchor="middle" fill="#f59e0b" fontSize="8.3">
          Suhu (°C)
        </text>

        {data.length > 1 && (
          <>
            <path d={ecPath} fill="none" stroke="#a78bfa" strokeWidth="2.3" />
            <path d={tempPath} fill="none" stroke="#f59e0b" strokeWidth="2.0" />
            {showPh && <path d={phPath} fill="none" stroke="#34d399" strokeWidth="1.7" strokeDasharray="3 3" />}
            {data.map((d, i) => (
              <g key={i}>
                <circle cx={toX(i)} cy={toYEc(d.ec)} r="1.7" fill="#a78bfa" opacity="0.6" />
                <circle cx={toX(i)} cy={toYTemp(d.temp)} r="1.7" fill="#f59e0b" opacity="0.6" />
              </g>
            ))}
          </>
        )}

        {/* Live pulsing edge beacons */}
        {hoverIdx === null && (
          <g>
            <circle cx={lastX} cy={toYEc(latest.ec)} r="4" fill="#a78bfa" opacity="0.5" className="chart-pulse" />
            <circle cx={lastX} cy={toYEc(latest.ec)} r="3.4" fill="#a78bfa" stroke="#f8fafc" strokeWidth="1.2" />
            <circle cx={lastX} cy={toYTemp(latest.temp)} r="4" fill="#f59e0b" opacity="0.5" className="chart-pulse" />
            <circle cx={lastX} cy={toYTemp(latest.temp)} r="3.4" fill="#f59e0b" stroke="#f8fafc" strokeWidth="1.2" />
          </g>
        )}

        {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
          const idx = Math.min(data.length - 1, Math.round(frac * Math.max(0, data.length - 1)));
          return (
            <text key={frac} x={toX(idx)} y={padT + plotH + 14} textAnchor="middle" fill="#64748b" fontSize="8.2" fontFamily="JetBrains Mono">
              {data[idx]?.t ?? 0}m
            </text>
          );
        })}

        {active && activeX !== null && (
          <g>
            <line x1={activeX} y1={padT} x2={activeX} y2={padT + plotH} stroke="#94a3b8" strokeDasharray="3 3" strokeWidth="1" />
            <circle cx={activeX} cy={toYEc(active.ec)} r="4.2" fill="#a78bfa" stroke="#f8fafc" strokeWidth="1.5" />
            <circle cx={activeX} cy={toYTemp(active.temp)} r="4.2" fill="#f59e0b" stroke="#f8fafc" strokeWidth="1.5" />
          </g>
        )}

        <rect x={padL} y={h - 11} width="10" height="3" fill="#a78bfa" />
        <text x={padL + 14} y={h - 7} fill="#cbd5e1" fontSize="8.2">
          EC: <tspan fill="#c4b5fd" fontFamily="JetBrains Mono">{latest.ec}</tspan>
        </text>
        <rect x={padL + 92} y={h - 11} width="10" height="3" fill="#f59e0b" />
        <text x={padL + 106} y={h - 7} fill="#cbd5e1" fontSize="8.2">
          Suhu: <tspan fill="#fbbf24" fontFamily="JetBrains Mono">{latest.temp}°C</tspan>
        </text>
        {showPh && (
          <>
            <rect x={padL + 195} y={h - 11} width="10" height="3" fill="#34d399" />
            <text x={padL + 209} y={h - 7} fill="#cbd5e1" fontSize="8.2">
              pH: <tspan fill="#34d399" fontFamily="JetBrains Mono">{latest.ph}</tspan>
            </text>
          </>
        )}
      </svg>

      {active && (
        <div
          className="mono"
          style={{
            position: 'absolute',
            top: 40,
            ...(flipLeft ? { left: '12%' } : { right: '12%' }),
            background: 'rgba(6, 13, 24, 0.96)',
            border: '1px solid rgba(167, 139, 250, 0.5)',
            borderRadius: 8,
            padding: '6px 10px',
            fontSize: '0.7rem',
            lineHeight: 1.45,
            pointerEvents: 'none',
            boxShadow: '0 6px 20px rgba(0,0,0,0.45)',
          }}
        >
          <div style={{ color: '#94a3b8' }}>Siklus t = {active.t} menit</div>
          <div style={{ color: '#c4b5fd' }}>EC: {active.ec} mS/cm | pH: {active.ph}</div>
          <div style={{ color: '#fbbf24' }}>Suhu: {active.temp} °C</div>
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
}) {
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
  const toY = (c) => padT + plotH - (Math.min(c, maxC) / maxC) * plotH;

  const linePath = profile.map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(p.conc).toFixed(1)}`).join(' ');
  const areaPath =
    linePath + ` L ${toX(profile.length - 1).toFixed(1)} ${padT + plotH} L ${toX(0).toFixed(1)} ${padT + plotH} Z`;
  const endY = toY(dissolvedConc);
  const badgeY = Math.max(padT + 22, endY - 26);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', background: '#070f1d', borderRadius: 11, display: 'block' }}>
      <defs>
        <linearGradient id="spatialGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#10b981" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.06" />
        </linearGradient>
      </defs>

      {[0, 0.25, 0.5, 0.75, 1].map((f) => {
        const y = padT + plotH * f;
        return (
          <g key={f}>
            <line x1={padL} y1={y} x2={padL + plotW} y2={y} stroke="#152642" strokeDasharray={f === 1 ? undefined : '3 3'} />
            <text x={padL - 6} y={y + 3} textAnchor="end" fill="#94a3b8" fontSize="8.5" fontFamily="JetBrains Mono">
              {(maxC * (1 - f)).toFixed(0)}
            </text>
          </g>
        );
      })}

      {/* Solid-Liquid Boundary Marker */}
      <rect x={padL} y={padT} width="12" height={plotH} fill="rgba(245, 158, 11, 0.18)" />
      <rect x={padL + 16} y={padT + 3} width="176" height="16" rx="4" fill="#091528" stroke="#d97706" strokeWidth="0.8" />
      <text x={padL + 22} y={padT + 14} fill="#fbbf24" fontSize="8.2" fontFamily="JetBrains Mono">
        Permukaan Katoda (C_s = {cSat} g/L)
      </text>

      <path d={areaPath} fill="url(#spatialGrad)" />
      <path d={linePath} fill="none" stroke="#34d399" strokeWidth="2.6" />

      <circle cx={toX(0)} cy={toY(cSat)} r="4" fill="#fbbf24" />
      <circle cx={toX(profile.length - 1)} cy={endY} r="4.5" fill="#38bdf8" stroke="#f8fafc" strokeWidth="1.2" />

      {/* Collision-free pill badge above bulk endpoint */}
      <rect x={padL + plotW - 118} y={badgeY} width="114" height="17" rx="4" fill="#091528" stroke="#0284c7" strokeWidth="0.9" />
      <text x={padL + plotW - 61} y={badgeY + 11.5} textAnchor="middle" fill="#7dd3fc" fontSize="8.2" fontFamily="JetBrains Mono">
        Bulk DES: {dissolvedConc} g/L
      </text>

      <text x={padL} y={padT + plotH + 15} fill="#94a3b8" fontSize="8.5" fontFamily="JetBrains Mono">
        x = 0 mm
      </text>
      <text x={padL + plotW / 2} y={padT + plotH + 15} textAnchor="middle" fill="#34d399" fontSize="8.3" fontFamily="JetBrains Mono">
        dC/dx = {concGradient} g/L·mm → J = {fickFlux}
      </text>
      <text x={padL + plotW} y={padT + plotH + 15} textAnchor="end" fill="#94a3b8" fontSize="8.5" fontFamily="JetBrains Mono">
        δ = 0,12 mm
      </text>
    </svg>
  );
});

export const ThermalSweepChart = memo(function ThermalSweepChart({ sweepData, currentTempC }) {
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
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', background: '#070f1d', borderRadius: 11, display: 'block' }}>
      {/* AI Sweet Spot Band */}
      <rect x={optX1} y={padT} width={optX2 - optX1} height={plotH} fill="rgba(16, 185, 129, 0.1)" />

      {[0, 0.5, 1].map((f) => {
        const y = padT + plotH * f;
        return (
          <g key={f}>
            <line x1={padL} y1={y} x2={padL + plotW} y2={y} stroke="#152642" strokeDasharray={f === 1 ? undefined : '3 3'} />
            <text x={padL - 6} y={y + 3} textAnchor="end" fill="#fb7185" fontSize="8.5" fontFamily="JetBrains Mono">
              {(maxVisc * (1 - f)).toFixed(0)}
            </text>
            <text x={padL + plotW + 6} y={y + 3} textAnchor="start" fill="#34d399" fontSize="8.5" fontFamily="JetBrains Mono">
              {(100 * (1 - f)).toFixed(0)}%
            </text>
          </g>
        );
      })}

      {/* Current Temperature Crosshair clipped cleanly below pill badge */}
      <line x1={curX} y1={padT + 22} x2={curX} y2={padT + plotH} stroke="#fbbf24" strokeWidth="1.6" strokeDasharray="3 2" />

      <path d={viscPath} fill="none" stroke="#fb7185" strokeWidth="2.3" />
      <path d={recPath} fill="none" stroke="#34d399" strokeWidth="2.4" />

      {/* Solid pill header above crosshair so vertical line never slices text */}
      <rect x={(optX1 + optX2) / 2 - 70} y={padT + 3} width="140" height="16" rx="4" fill="#06281e" stroke="#10b981" strokeWidth="0.9" />
      <text x={(optX1 + optX2) / 2} y={padT + 14} textAnchor="middle" fill="#34d399" fontSize="8" fontFamily="JetBrains Mono">
        AI Sweet Spot (75–88 °C)
      </text>

      <rect x={Math.min(curX + 4, padL + plotW - 68)} y={padT + plotH - 20} width="64" height="15" rx="4" fill="#091528" stroke="#f59e0b" strokeWidth="0.8" />
      <text x={Math.min(curX + 36, padL + plotW - 36)} y={padT + plotH - 10} textAnchor="middle" fill="#fbbf24" fontSize="8.2" fontFamily="JetBrains Mono">
        Aktif: {currentTempC.toFixed(0)}°C
      </text>

      {[45, 65, 80, 98].map((t) => (
        <text key={t} x={toX(t)} y={padT + plotH + 14} textAnchor="middle" fill="#64748b" fontSize="8.5" fontFamily="JetBrains Mono">
          {t}°C
        </text>
      ))}

      <rect x={padL + 8} y={h - 11} width="10" height="3" fill="#fb7185" />
      <text x={padL + 22} y={h - 7} fill="#cbd5e1" fontSize="8.5">Viskositas DES (mPa·s)</text>
      <rect x={padL + 172} y={h - 11} width="10" height="3" fill="#34d399" />
      <text x={padL + 186} y={h - 7} fill="#cbd5e1" fontSize="8.5">Pemulihan Li (%)</text>
    </svg>
  );
});
