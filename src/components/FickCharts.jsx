import React, { useState } from 'react';

function nearestIndexFromEvent(e, w, padL, plotW, count) {
  const rect = e.currentTarget.getBoundingClientRect();
  const relX = ((e.clientX - rect.left) / rect.width) * w;
  const clamped = Math.max(padL, Math.min(padL + plotW, relX));
  const frac = (clamped - padL) / Math.max(1, plotW);
  return Math.max(0, Math.min(count - 1, Math.round(frac * Math.max(1, count - 1))));
}

export function FickCurveChart({ history, cSat }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const w = 480;
  const h = 215;
  const padL = 44;
  const padR = 46;
  const padT = 22;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const data = history.length > 0 ? history : [{ t: 0, conc: 0, flux: 0, saturationPct: 0, liRecovery: 0 }];
  const maxC = Math.max(cSat * 1.12, 25);
  const maxJ = Math.max(...data.map((d) => d.flux), 22) * 1.1;

  const toX = (i) => padL + (i / Math.max(1, data.length - 1)) * plotW;
  const toYC = (c) => padT + plotH - (Math.min(c, maxC) / maxC) * plotH;
  const toYJ = (j) => padT + plotH - (Math.min(j, maxJ) / maxJ) * plotH;

  const concPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toYC(d.conc).toFixed(1)}`)
    .join(' ');
  const concArea =
    concPath + ` L ${toX(data.length - 1).toFixed(1)} ${padT + plotH} L ${toX(0).toFixed(1)} ${padT + plotH} Z`;
  const fluxPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toYJ(d.flux).toFixed(1)}`)
    .join(' ');
  const satY = toYC(cSat);
  const sat90Y = toYC(cSat * 0.9);
  const active = hoverIdx !== null && data[hoverIdx] ? data[hoverIdx] : null;
  const activeX = hoverIdx !== null ? toX(hoverIdx) : null;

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

        {/* Horizontal grid */}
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
        <text x={padL + 6} y={satY - 4} fill="#fbbf24" fontSize="8.5" fontFamily="JetBrains Mono">
          C_sat AI = {cSat} g/L (Zona Injeksi DES ≥90%)
        </text>

        {/* Axis labels */}
        <text x="10" y={padT + plotH / 2} transform={`rotate(-90 10 ${padT + plotH / 2})`} textAnchor="middle" fill="#38bdf8" fontSize="8.5">
          Conc (g/L)
        </text>
        <text x={w - 8} y={padT + plotH / 2} transform={`rotate(90 ${w - 8} ${padT + plotH / 2})`} textAnchor="middle" fill="#10b981" fontSize="8.5">
          Fluks J
        </text>

        {data.length > 1 && (
          <>
            <path d={concArea} fill="url(#concFillGrad)" />
            <path d={concPath} fill="none" stroke="#38bdf8" strokeWidth="2.4" />
            <path d={fluxPath} fill="none" stroke="#10b981" strokeWidth="2" strokeDasharray="4 2" />
          </>
        )}

        {/* X-axis timestamps */}
        {[0, Math.floor((data.length - 1) / 2), data.length - 1].map((idx) => (
          <text key={idx} x={toX(idx)} y={padT + plotH + 14} textAnchor="middle" fill="#64748b" fontSize="8.5" fontFamily="JetBrains Mono">
            {data[idx]?.t ?? 0}m
          </text>
        ))}

        {/* Hover Crosshair */}
        {active && activeX !== null && (
          <g>
            <line x1={activeX} y1={padT} x2={activeX} y2={padT + plotH} stroke="#94a3b8" strokeDasharray="3 3" strokeWidth="1" />
            <circle cx={activeX} cy={toYC(active.conc)} r="4" fill="#38bdf8" stroke="#f8fafc" strokeWidth="1.5" />
            <circle cx={activeX} cy={toYJ(active.flux)} r="4" fill="#10b981" stroke="#f8fafc" strokeWidth="1.5" />
          </g>
        )}

        {/* Legend */}
        <rect x={padL + 10} y={h - 11} width="10" height="3" fill="#38bdf8" />
        <text x={padL + 24} y={h - 7} fill="#cbd5e1" fontSize="8.5">Konsentrasi Terlarut (g/L)</text>
        <rect x={padL + 178} y={h - 11} width="10" height="3" fill="#10b981" />
        <text x={padL + 192} y={h - 7} fill="#cbd5e1" fontSize="8.5">Fluks Fick J (mmol/m²·s)</text>
      </svg>

      {active && (
        <div
          className="mono"
          style={{
            position: 'absolute',
            top: 8,
            right: 12,
            background: 'rgba(6, 13, 24, 0.94)',
            border: '1px solid rgba(56, 189, 248, 0.45)',
            borderRadius: 8,
            padding: '6px 9px',
            fontSize: '0.7rem',
            lineHeight: 1.45,
            pointerEvents: 'none',
          }}
        >
          <div style={{ color: '#94a3b8' }}>Siklus t = {active.t} menit</div>
          <div style={{ color: '#38bdf8' }}>Conc: {active.conc} g/L ({active.saturationPct}%)</div>
          <div style={{ color: '#34d399' }}>Fluks J: {active.flux} mmol/m²·s</div>
        </div>
      )}
    </div>
  );
}

export function SensorTrendChart({ history }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const w = 480;
  const h = 215;
  const padL = 44;
  const padR = 44;
  const padT = 22;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const data = history.length > 0 ? history : [{ t: 0, ec: 20, temp: 80, ph: 2.3 }];
  const maxEc = 60;
  const maxTemp = 100;

  const toX = (i) => padL + (i / Math.max(1, data.length - 1)) * plotW;
  const toYEc = (v) => padT + plotH - (Math.min(v, maxEc) / maxEc) * plotH;
  const toYTemp = (v) => padT + plotH - (Math.min(v, maxTemp) / maxTemp) * plotH;

  const ecPath = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toYEc(d.ec).toFixed(1)}`).join(' ');
  const tempPath = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toYTemp(d.temp).toFixed(1)}`).join(' ');

  const optTopY = toYTemp(90);
  const optBotY = toYTemp(70);
  const active = hoverIdx !== null && data[hoverIdx] ? data[hoverIdx] : null;
  const activeX = hoverIdx !== null ? toX(hoverIdx) : null;

  return (
    <div style={{ position: 'relative' }}>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        onMouseMove={(e) => data.length > 1 && setHoverIdx(nearestIndexFromEvent(e, w, padL, plotW, data.length))}
        onMouseLeave={() => setHoverIdx(null)}
        style={{ width: '100%', height: 'auto', background: '#070f1d', borderRadius: 11, cursor: 'crosshair', display: 'block' }}
      >
        {/* Optimal DES temperature window 70-90°C */}
        <rect x={padL} y={optTopY} width={plotW} height={optBotY - optTopY} fill="rgba(16, 185, 129, 0.08)" />
        <text x={padL + 6} y={optTopY + 11} fill="#34d399" fontSize="8" fontFamily="JetBrains Mono" opacity="0.85">
          Jendela Termal Optimal (70–90 °C)
        </text>

        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const y = padT + plotH * f;
          return (
            <g key={f}>
              <line x1={padL} y1={y} x2={padL + plotW} y2={y} stroke="#152642" strokeDasharray={f === 1 ? undefined : '3 3'} />
              <text x={padL - 6} y={y + 3} textAnchor="end" fill="#c4b5fd" fontSize="8.5" fontFamily="JetBrains Mono">
                {(maxEc * (1 - f)).toFixed(0)}
              </text>
              <text x={padL + plotW + 6} y={y + 3} textAnchor="start" fill="#fbbf24" fontSize="8.5" fontFamily="JetBrains Mono">
                {(maxTemp * (1 - f)).toFixed(0)}°
              </text>
            </g>
          );
        })}

        <text x="10" y={padT + plotH / 2} transform={`rotate(-90 10 ${padT + plotH / 2})`} textAnchor="middle" fill="#a78bfa" fontSize="8.5">
          EC (mS/cm)
        </text>
        <text x={w - 8} y={padT + plotH / 2} transform={`rotate(90 ${w - 8} ${padT + plotH / 2})`} textAnchor="middle" fill="#f59e0b" fontSize="8.5">
          Suhu (°C)
        </text>

        {data.length > 1 && (
          <>
            <path d={ecPath} fill="none" stroke="#a78bfa" strokeWidth="2.4" />
            <path d={tempPath} fill="none" stroke="#f59e0b" strokeWidth="2.1" />
          </>
        )}

        {[0, Math.floor((data.length - 1) / 2), data.length - 1].map((idx) => (
          <text key={idx} x={toX(idx)} y={padT + plotH + 14} textAnchor="middle" fill="#64748b" fontSize="8.5" fontFamily="JetBrains Mono">
            {data[idx]?.t ?? 0}m
          </text>
        ))}

        {active && activeX !== null && (
          <g>
            <line x1={activeX} y1={padT} x2={activeX} y2={padT + plotH} stroke="#94a3b8" strokeDasharray="3 3" strokeWidth="1" />
            <circle cx={activeX} cy={toYEc(active.ec)} r="4" fill="#a78bfa" stroke="#f8fafc" strokeWidth="1.5" />
            <circle cx={activeX} cy={toYTemp(active.temp)} r="4" fill="#f59e0b" stroke="#f8fafc" strokeWidth="1.5" />
          </g>
        )}

        <rect x={padL + 10} y={h - 11} width="10" height="3" fill="#a78bfa" />
        <text x={padL + 24} y={h - 7} fill="#cbd5e1" fontSize="8.5">Konduktivitas EC (mS/cm)</text>
        <rect x={padL + 178} y={h - 11} width="10" height="3" fill="#f59e0b" />
        <text x={padL + 192} y={h - 7} fill="#cbd5e1" fontSize="8.5">Suhu Jaket (°C)</text>
      </svg>

      {active && (
        <div
          className="mono"
          style={{
            position: 'absolute',
            top: 8,
            right: 12,
            background: 'rgba(6, 13, 24, 0.94)',
            border: '1px solid rgba(167, 139, 250, 0.45)',
            borderRadius: 8,
            padding: '6px 9px',
            fontSize: '0.7rem',
            lineHeight: 1.45,
            pointerEvents: 'none',
          }}
        >
          <div style={{ color: '#94a3b8' }}>Siklus t = {active.t} menit</div>
          <div style={{ color: '#c4b5fd' }}>EC: {active.ec} mS/cm | pH: {active.ph}</div>
          <div style={{ color: '#fbbf24' }}>Suhu: {active.temp} °C</div>
        </div>
      )}
    </div>
  );
}

export function SpatialDiffusionChart({ profile, cSat, dissolvedConc, concGradient, fickFlux }) {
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
      <text x={padL + 16} y={padT + 12} fill="#fbbf24" fontSize="8.5" fontFamily="JetBrains Mono">
        Permukaan Katoda (C_s = {cSat} g/L)
      </text>

      <path d={areaPath} fill="url(#spatialGrad)" />
      <path d={linePath} fill="none" stroke="#34d399" strokeWidth="2.6" />

      <circle cx={toX(0)} cy={toY(cSat)} r="4" fill="#fbbf24" />
      <circle cx={toX(profile.length - 1)} cy={toY(dissolvedConc)} r="4.5" fill="#38bdf8" stroke="#f8fafc" strokeWidth="1.2" />

      <text x={padL + plotW - 4} y={toY(dissolvedConc) - 8} textAnchor="end" fill="#7dd3fc" fontSize="8.5" fontFamily="JetBrains Mono">
        Bulk DES: {dissolvedConc} g/L
      </text>

      <text x={padL} y={padT + plotH + 15} fill="#94a3b8" fontSize="8.5" fontFamily="JetBrains Mono">
        x = 0 mm
      </text>
      <text x={padL + plotW / 2} y={padT + plotH + 15} textAnchor="middle" fill="#34d399" fontSize="8.5" fontFamily="JetBrains Mono">
        Gradien dC/dx = {concGradient} g/L·mm → J = {fickFlux}
      </text>
      <text x={padL + plotW} y={padT + plotH + 15} textAnchor="end" fill="#94a3b8" fontSize="8.5" fontFamily="JetBrains Mono">
        δ = 0,12 mm
      </text>
    </svg>
  );
}

export function ThermalSweepChart({ sweepData, currentTempC }) {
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
      <text x={(optX1 + optX2) / 2} y={padT + 12} textAnchor="middle" fill="#34d399" fontSize="8" fontFamily="JetBrains Mono">
        AI Sweet Spot (75–88 °C)
      </text>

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

      <path d={viscPath} fill="none" stroke="#fb7185" strokeWidth="2.3" />
      <path d={recPath} fill="none" stroke="#34d399" strokeWidth="2.4" />

      {/* Current Temperature Crosshair */}
      <line x1={curX} y1={padT} x2={curX} y2={padT + plotH} stroke="#fbbf24" strokeWidth="1.6" strokeDasharray="3 2" />
      <text x={Math.min(curX + 5, padL + plotW - 56)} y={padT + plotH - 6} fill="#fbbf24" fontSize="8.5" fontFamily="JetBrains Mono">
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
}
