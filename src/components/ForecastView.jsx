import React, { memo, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  FlaskConical,
  Gauge,
  Leaf,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  computeNationalForecast,
  computeProcessForecast,
  FEEDSTOCK_PROFILES,
  fmtId,
} from '../utils/fickModel';

function nearestIdx(e, w, padL, plotW, count) {
  const rect = e.currentTarget.getBoundingClientRect();
  const relX = ((e.clientX - rect.left) / rect.width) * w;
  const clamped = Math.max(padL, Math.min(padL + plotW, relX));
  const frac = (clamped - padL) / Math.max(1, plotW);
  return Math.max(0, Math.min(count - 1, Math.round(frac * Math.max(1, count - 1))));
}

const ProcessForecastChart = memo(function ProcessForecastChart({
  points,
  swapThresholdPct,
  swapOffsetMin,
  theme,
}) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const c = theme.svg;
  const w = 500;
  const h = 236;
  const padL = 44;
  const padR = 46;
  const padT = 22;
  const padB = 38;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const data = points.length > 0 ? points : [{ offsetMin: 0, saturationPct: 0, fickFlux: 0, liRecovery: 0 }];
  const maxJ = Math.max(10, ...data.map((d) => d.fickFlux * 1.15));

  const toX = (i) => padL + (i / Math.max(1, data.length - 1)) * plotW;
  const toYSat = (val) => padT + plotH - (Math.min(100, Math.max(0, val)) / 100) * plotH;
  const toYJ = (val) => padT + plotH - (Math.min(maxJ, Math.max(0, val)) / maxJ) * plotH;

  const satPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toYSat(d.saturationPct).toFixed(1)}`)
    .join(' ');
  const fluxPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toYJ(d.fickFlux).toFixed(1)}`)
    .join(' ');

  const threshY = toYSat(swapThresholdPct);
  const active = hoverIdx !== null && data[hoverIdx] ? data[hoverIdx] : null;
  const activeX = hoverIdx !== null ? toX(hoverIdx) : null;
  const flipLeft = hoverIdx !== null && hoverIdx > data.length * 0.54;

  const swapIdx =
    swapOffsetMin !== null ? data.findIndex((d) => d.offsetMin >= swapOffsetMin) : -1;

  return (
    <div style={{ position: 'relative' }}>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label="Grafik Forecast Kejenuhan Pelarut DES dan Fluks Fick"
        onMouseMove={(e) => data.length > 1 && setHoverIdx(nearestIdx(e, w, padL, plotW, data.length))}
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
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const y = padT + plotH * f;
          return (
            <g key={f}>
              <line
                x1={padL}
                y1={y}
                x2={padL + plotW}
                y2={y}
                stroke={c.grid}
                strokeDasharray={f === 1 ? undefined : '3 3'}
              />
              <text x={padL - 6} y={y + 3} textAnchor="end" fill={c.cyan} fontSize="8.5" fontFamily="JetBrains Mono">
                {(100 * (1 - f)).toFixed(0)}%
              </text>
              <text x={padL + plotW + 6} y={y + 3} textAnchor="start" fill={c.emerald} fontSize="8.5" fontFamily="JetBrains Mono">
                {fmtId(maxJ * (1 - f), 1)}
              </text>
            </g>
          );
        })}

        <line
          x1={padL}
          y1={threshY}
          x2={padL + plotW}
          y2={threshY}
          stroke={c.amber}
          strokeDasharray="4 3"
          strokeWidth="1.3"
        />
        <text x={padL + 6} y={threshY - 5} fill={c.amber} fontSize="8.2" fontFamily="JetBrains Mono" fontWeight="600">
          Ambang DES SWAP ({swapThresholdPct}%)
        </text>

        {swapIdx >= 0 && (
          <g>
            <line
              x1={toX(swapIdx)}
              y1={padT}
              x2={toX(swapIdx)}
              y2={padT + plotH}
              stroke={c.amber}
              strokeDasharray="2 3"
              strokeWidth="1.2"
            />
            <circle cx={toX(swapIdx)} cy={toYSat(data[swapIdx].saturationPct)} r="4" fill={c.amber} />
          </g>
        )}

        <path d={satPath} fill="none" stroke={c.cyan} strokeWidth="2.3" strokeDasharray="6 3" />
        <path d={fluxPath} fill="none" stroke={c.emerald} strokeWidth="2.1" />

        {data.map((d, i) => {
          if (i !== 0 && i !== data.length - 1 && i % Math.max(1, Math.floor(data.length / 4)) !== 0) {
            return null;
          }
          return (
            <text
              key={d.offsetMin}
              x={toX(i)}
              y={padT + plotH + 14}
              textAnchor="middle"
              fill={c.textMuted}
              fontSize="8.2"
              fontFamily="JetBrains Mono"
            >
              +{d.offsetMin}m
            </text>
          );
        })}

        {active && (
          <g>
            <line x1={activeX} y1={padT} x2={activeX} y2={padT + plotH} stroke={c.axisLine} strokeDasharray="3 3" />
            <circle cx={activeX} cy={toYSat(active.saturationPct)} r="3.8" fill={c.cyan} />
            <circle cx={activeX} cy={toYJ(active.fickFlux)} r="3.8" fill={c.emerald} />
            <g transform={`translate(${flipLeft ? activeX - 156 : activeX + 8}, ${padT + 6})`}>
              <rect width="148" height="58" rx="6" fill={c.tooltipBg} stroke={c.teal} />
              <text x="8" y="15" fill={c.textMain} fontSize="8.2" fontFamily="JetBrains Mono" fontWeight="700">
                Horizon +{active.offsetMin} menit (t={active.tTarget}m)
              </text>
              <text x="8" y="30" fill={c.cyan} fontSize="8.2" fontFamily="JetBrains Mono">
                Jenuh DES: {fmtId(active.saturationPct, 1)}%
              </text>
              <text x="8" y="43" fill={c.emerald} fontSize="8.2" fontFamily="JetBrains Mono">
                Fluks J: {fmtId(active.fickFlux, 2)} mmol/m²·s
              </text>
              <text x="8" y="54" fill={c.amber} fontSize="7.6" fontFamily="JetBrains Mono">
                Li+ Est.: {fmtId(active.liRecovery, 1)}%
              </text>
            </g>
          </g>
        )}

        <g transform={`translate(${padL}, ${h - 10})`}>
          <line x1="0" y1="-3" x2="14" y2="-3" stroke={c.cyan} strokeWidth="2.2" strokeDasharray="4 2" />
          <text x="18" y="0" fill={c.textMain} fontSize="8.2" fontFamily="Inter">
            Forecast Kejenuhan (%)
          </text>
          <line x1="145" y1="-3" x2="159" y2="-3" stroke={c.emerald} strokeWidth="2.2" />
          <text x="163" y="0" fill={c.textMain} fontSize="8.2" fontFamily="Inter">
            Proyeksi Fluks J (mmol/m²·s)
          </text>
        </g>
      </svg>
    </div>
  );
});

const NationalForecastChart = memo(function NationalForecastChart({ years, theme }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const c = theme.svg;
  const w = 520;
  const h = 236;
  const padL = 50;
  const padR = 24;
  const padT = 24;
  const padB = 38;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const maxTons = Math.max(1000, ...years.map((d) => d.eolWasteTons * 1.12));
  const toX = (i) => padL + (i / Math.max(1, years.length - 1)) * plotW;
  const toY = (val) => padT + plotH - (Math.min(maxTons, Math.max(0, val)) / maxTons) * plotH;

  const eolPath = years
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(d.eolWasteTons).toFixed(1)}`)
    .join(' ');
  const capPath = years
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(d.capturedTons).toFixed(1)}`)
    .join(' ');
  const capArea =
    capPath +
    ` L ${toX(years.length - 1).toFixed(1)} ${padT + plotH} L ${toX(0).toFixed(1)} ${padT + plotH} Z`;

  // Phase boundaries: 2029 (idx 3) and 2036 (idx 10)
  const xPilot = toX(3);
  const xNational = toX(10);

  const active = hoverIdx !== null && years[hoverIdx] ? years[hoverIdx] : null;
  const activeX = hoverIdx !== null ? toX(hoverIdx) : null;
  const flipLeft = hoverIdx !== null && hoverIdx > years.length * 0.52;

  return (
    <div style={{ position: 'relative' }}>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label="Grafik Forecast Gelombang Limbah Baterai EV dan Kapasitas Sirkular 2026-2045"
        onMouseMove={(e) => years.length > 1 && setHoverIdx(nearestIdx(e, w, padL, plotW, years.length))}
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
          <linearGradient id="capFillGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={c.emerald} stopOpacity={theme.isLight ? '0.2' : '0.26'} />
            <stop offset="100%" stopColor={c.emerald} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Phase bands */}
        <rect x={padL} y={padT} width={xPilot - padL} height={plotH} fill="rgba(56, 189, 248, 0.05)" />
        <rect x={xPilot} y={padT} width={xNational - xPilot} height={plotH} fill="rgba(251, 191, 36, 0.05)" />
        <rect x={xNational} y={padT} width={padL + plotW - xNational} height={plotH} fill="rgba(52, 211, 153, 0.06)" />

        <text x={(padL + xPilot) / 2} y={padT + 11} textAnchor="middle" fill={c.textMuted} fontSize="7.4" fontFamily="JetBrains Mono">
          26–28 Lab
        </text>
        <text x={(xPilot + xNational) / 2} y={padT + 11} textAnchor="middle" fill={c.amber} fontSize="7.4" fontFamily="JetBrains Mono">
          2029–2035 Uji Pilot Scrap
        </text>
        <text x={(xNational + padL + plotW) / 2} y={padT + 11} textAnchor="middle" fill={c.emerald} fontSize="7.4" fontFamily="JetBrains Mono">
          2036–2045 Skala Nasional
        </text>

        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const y = padT + plotH * f;
          return (
            <g key={f}>
              <line
                x1={padL}
                y1={y}
                x2={padL + plotW}
                y2={y}
                stroke={c.grid}
                strokeDasharray={f === 1 ? undefined : '3 3'}
              />
              <text x={padL - 6} y={y + 3} textAnchor="end" fill={c.textMuted} fontSize="8.2" fontFamily="JetBrains Mono">
                {Math.round(maxTons * (1 - f)).toLocaleString('id-ID')}
              </text>
            </g>
          );
        })}

        <path d={capArea} fill="url(#capFillGrad)" />
        <path d={eolPath} fill="none" stroke={c.amber} strokeWidth="2.2" strokeDasharray="5 3" />
        <path d={capPath} fill="none" stroke={c.emerald} strokeWidth="2.4" />

        {[2026, 2030, 2035, 2040, 2045].map((yr) => {
          const idx = yr - 2026;
          return (
            <text
              key={yr}
              x={toX(idx)}
              y={padT + plotH + 14}
              textAnchor="middle"
              fill={c.textMuted}
              fontSize="8.2"
              fontFamily="JetBrains Mono"
            >
              {yr}
            </text>
          );
        })}

        {active && (
          <g>
            <line x1={activeX} y1={padT} x2={activeX} y2={padT + plotH} stroke={c.axisLine} strokeDasharray="3 3" />
            <circle cx={activeX} cy={toY(active.eolWasteTons)} r="3.8" fill={c.amber} />
            <circle cx={activeX} cy={toY(active.capturedTons)} r="3.8" fill={c.emerald} />
            <g transform={`translate(${flipLeft ? activeX - 166 : activeX + 8}, ${padT + 18})`}>
              <rect width="158" height="68" rx="6" fill={c.tooltipBg} stroke={c.teal} />
              <text x="8" y="15" fill={c.textMain} fontSize="8.4" fontFamily="JetBrains Mono" fontWeight="700">
                Tahun {active.year} ({fmtId(active.capturePct, 1)}% serapan)
              </text>
              <text x="8" y="29" fill={c.amber} fontSize="8" fontFamily="JetBrains Mono">
                Limbah EV: {active.eolWasteTons.toLocaleString('id-ID')} t/th
              </text>
              <text x="8" y="42" fill={c.emerald} fontSize="8" fontFamily="JetBrains Mono">
                Serapan LITHIO: {active.capturedTons.toLocaleString('id-ID')} t/th
              </text>
              <text x="8" y="55" fill={c.cyan} fontSize="8" fontFamily="JetBrains Mono">
                Target Li₂CO₃: {fmtId(active.liCarbTons, 1)} t/th
              </text>
            </g>
          </g>
        )}

        <g transform={`translate(${padL}, ${h - 10})`}>
          <line x1="0" y1="-3" x2="14" y2="-3" stroke={c.amber} strokeWidth="2.2" strokeDasharray="4 2" />
          <text x="18" y="0" fill={c.textMain} fontSize="8.1" fontFamily="Inter">
            Gelombang Limbah EV (ton/thn, ilustratif)
          </text>
          <line x1="238" y1="-3" x2="252" y2="-3" stroke={c.emerald} strokeWidth="2.2" />
          <text x="256" y="0" fill={c.textMain} fontSize="8.1" fontFamily="Inter">
            Kapasitas Sirkular LITHIO-AI (ton/thn)
          </text>
        </g>
      </svg>
    </div>
  );
});

export function ForecastView({ tempC, waterWtPct, pulpDensityGL, elapsedMin, chemistry, metrics, theme }) {
  const [horizonMin, setHorizonMin] = useState(180);
  const [swapThresholdPct, setSwapThresholdPct] = useState(90);
  const [scenario, setScenario] = useState('moderat');
  const [bevGrowthPct, setBevGrowthPct] = useState(35);
  const [domesticCapturePct, setDomesticCapturePct] = useState(45);

  const processForecast = useMemo(
    () =>
      computeProcessForecast({
        tempC,
        waterWtPct,
        pulpDensityGL,
        elapsedMin,
        chemistry,
        horizonMin,
        swapThresholdPct,
      }),
    [tempC, waterWtPct, pulpDensityGL, elapsedMin, chemistry, horizonMin, swapThresholdPct]
  );

  const nationalYears = useMemo(
    () =>
      computeNationalForecast({
        scenario,
        bevGrowthPct,
        domesticCapturePct,
        chemistry,
      }),
    [scenario, bevGrowthPct, domesticCapturePct, chemistry]
  );

  const yr2035 = nationalYears.find((y) => y.year === 2035) || nationalYears[0];
  const yr2045 = nationalYears[nationalYears.length - 1];
  const profile = FEEDSTOCK_PROFILES[chemistry] || FEEDSTOCK_PROFILES.NMC;

  const milestones = [
    {
      window: '2026–2028',
      phase: 'Fase 1: Validasi Lab & Model AI',
      focus: 'Uji viskositas-kinetika DES, neraca massa regenerasi, pelatihan ulang XGBoost memakai data DES, serta uji TCLP Lampiran XI–XII.',
      refYear: nationalYears.find((y) => y.year === 2028),
    },
    {
      window: '2029–2035',
      phase: 'Fase 2: Uji Pilot Scrap Manufaktur',
      focus: 'Pemanfaatan scrap manufaktur sel sebelum puncak limbah EV, pemisahan selektif NMC/LFP, serta formalisasi SOP K3 & green jobs.',
      refYear: yr2035,
    },
    {
      window: '2036–2040',
      phase: 'Fase 3A: Akselerasi Gelombang EOL',
      focus: 'Penangkapan gelombang baterai pasca-second-life BESS melalui skema EPR operasional dan rantai logistik B3 kode A102d.',
      refYear: nationalYears.find((y) => y.year === 2040),
    },
    {
      window: '2041–2045',
      phase: 'Fase 3B: Ekosistem Indonesia Emas 2045',
      focus: 'Kematangan daur ulang domestik untuk menekan ketergantungan fasilitas luar negeri (>80% terpusat di Tiongkok) menuju ekonomi sirkular.',
      refYear: yr2045,
    },
  ];

  return (
    <div>
      {/* BANNER PENAFIAN FORECAST */}
      <section className="ai-ribbon" style={{ marginBottom: 14 }}>
        <div className="ai-left">
          <div className="ai-tag">
            <TrendingUp size={13} />
            <span>Forecast Konseptual</span>
          </div>
          <span className="ai-text">
            Seluruh kurva forecast di bawah merupakan <strong>proyeksi simulasi &amp; skenario ilustratif</strong> berbasis model Fick I (asumsi D), jeda struktural 10–15 tahun (IEA, 2026), dan acuan GWP −39% NMC (Stegemann &amp; Gutsch, 2025) — bukan data uji laboratorium fisik maupun proyeksi pasar resmi.
          </span>
        </div>
        <span className="panel-badge mono">Umpan: {profile.label}</span>
      </section>

      {/* KPI FORECAST */}
      <section className="kpi-grid" style={{ marginBottom: 14 }}>
        <div className="kpi-card">
          <div className="kpi-label">
            <span>PREDIKSI DES SWAP ({swapThresholdPct}%)</span>
            <CalendarClock size={15} color="var(--accent-warning)" />
          </div>
          <div className="kpi-val-row">
            <span className="kpi-value mono" style={{ color: 'var(--accent-warning)' }}>
              {processForecast.swapOffsetMin === null
                ? `>${horizonMin}`
                : processForecast.swapOffsetMin === 0
                ? 'JENUH'
                : `+${processForecast.swapOffsetMin}`}
            </span>
            <span className="kpi-unit">{processForecast.swapOffsetMin === 0 ? 'sekarang' : 'menit'}</span>
          </div>
          <div className="kpi-sub">
            Kejenuhan saat ini: {fmtId(metrics.saturationPct, 1)}% @ {fmtId(tempC, 1)} °C
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>PROYEKSI FLUKS (+{horizonMin}M)</span>
            <Gauge size={15} color="var(--accent-primary)" />
          </div>
          <div className="kpi-val-row">
            <span className="kpi-value mono" style={{ color: 'var(--accent-primary)' }}>
              {fmtId(processForecast.endFlux, 2)}
            </span>
            <span className="kpi-unit">mmol/m²·s</span>
          </div>
          <div className="kpi-sub">
            Estimasi Li+ akhir horizon: {fmtId(processForecast.endLiRecovery, 1)}%
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>PROYEKSI SERAPAN 2035 (PILOT)</span>
            <FlaskConical size={15} color="var(--accent-secondary)" />
          </div>
          <div className="kpi-val-row">
            <span className="kpi-value mono" style={{ color: 'var(--accent-secondary)' }}>
              {yr2035.capturedTons.toLocaleString('id-ID')}
            </span>
            <span className="kpi-unit">ton/thn</span>
          </div>
          <div className="kpi-sub">
            {fmtId(yr2035.capturePct, 1)}% dari gelombang limbah {yr2035.eolWasteTons.toLocaleString('id-ID')} t
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>TARGET Li₂CO₃ SKENARIO 2045</span>
            <Leaf size={15} color="var(--accent-success)" />
          </div>
          <div className="kpi-val-row">
            <span className="kpi-value mono" style={{ color: 'var(--accent-success)' }}>
              {fmtId(yr2045.liCarbTons, 1)}
            </span>
            <span className="kpi-unit">ton/thn</span>
          </div>
          <div className="kpi-sub">
            Acuan GWP −39% ≈ {yr2045.co2SavedTons.toLocaleString('id-ID')} t CO₂eq
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>REDUKSI GWP 2045 (ACUAN NMC)</span>
            <TrendingUp size={15} color="var(--accent-violet)" />
          </div>
          <div className="kpi-val-row">
            <span className="kpi-value mono" style={{ color: 'var(--accent-violet)' }}>
              {yr2045.co2SavedTons.toLocaleString('id-ID')}
            </span>
            <span className="kpi-unit">t CO₂eq</span>
          </div>
          <div className="kpi-sub">
            Serapan {fmtId(yr2045.capturePct, 1)}% dari {yr2045.eolWasteTons.toLocaleString('id-ID')} t
          </div>
        </div>
      </section>

      {/* DUAL HORIZON FORECAST CHARTS */}
      <section className="two-col" style={{ marginBottom: 14 }}>
        {/* PANEL 1: PROCESS FORECAST */}
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">
              <Sparkles size={17} color="var(--accent-primary)" />
              <span>Forecast Kejenuhan Pelarut DES &amp; Fluks Fick</span>
            </h2>
            <span className="panel-badge mono">t₀ = {elapsedMin} m</span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 12, alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
              <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Horizon:</span>
              {[60, 120, 180].map((hz) => (
                <button
                  key={hz}
                  type="button"
                  aria-pressed={horizonMin === hz}
                  className={`btn btn-sm ${horizonMin === hz ? 'btn-primary' : ''}`}
                  onClick={() => setHorizonMin(hz)}
                >
                  +{hz}m
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
              <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Ambang Swap:</span>
              {[85, 90, 95].map((th) => (
                <button
                  key={th}
                  type="button"
                  aria-pressed={swapThresholdPct === th}
                  className={`btn btn-sm ${swapThresholdPct === th ? 'btn-active-emerald' : ''}`}
                  onClick={() => setSwapThresholdPct(th)}
                >
                  {th}%
                </button>
              ))}
            </div>
          </div>

          <ProcessForecastChart
            points={processForecast.points}
            swapThresholdPct={swapThresholdPct}
            swapOffsetMin={processForecast.swapOffsetMin}
            theme={theme}
          />

          <div className="alarm-item" style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={15} color="var(--accent-warning)" style={{ flexShrink: 0 }} />
            <span>
              Parameter reaktor aktif: <strong>{fmtId(tempC, 1)} °C</strong>, air DES <strong>{waterWtPct}%</strong>, pulp <strong>{pulpDensityGL} g/L</strong>. Ubah slider di tab SCADA untuk melihat dampak ke waktu DES SWAP.
            </span>
          </div>
        </div>

        {/* PANEL 2: NATIONAL 2026-2045 FORECAST */}
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">
              <TrendingUp size={17} color="var(--accent-warning)" />
              <span>Forecast Gelombang Limbah EV &amp; Sirkular (2026–2045)</span>
            </h2>
            <span className="panel-badge mono">Ilustratif</span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10, alignItems: 'center' }}>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Skenario:</span>
            {[
              { id: 'konservatif', label: 'Konservatif' },
              { id: 'moderat', label: 'Moderat' },
              { id: 'akselerasi', label: 'Akselerasi' },
            ].map((sc) => (
              <button
                key={sc.id}
                type="button"
                aria-pressed={scenario === sc.id}
                className={`btn btn-sm ${scenario === sc.id ? 'btn-primary' : ''}`}
                onClick={() => setScenario(sc.id)}
              >
                {sc.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 10 }}>
            <div className="slider-group" style={{ marginBottom: 0 }}>
              <div className="slider-head">
                <span className="slider-label">Laju Adopsi BEV</span>
                <span className="slider-val mono">{bevGrowthPct}%/thn</span>
              </div>
              <input
                type="range"
                min={15}
                max={60}
                step={5}
                value={bevGrowthPct}
                onChange={(e) => setBevGrowthPct(Number(e.target.value))}
                aria-label="Laju Adopsi BEV Tahunan"
              />
            </div>
            <div className="slider-group" style={{ marginBottom: 0 }}>
              <div className="slider-head">
                <span className="slider-label">Target Serapan 2045</span>
                <span className="slider-val mono">{domesticCapturePct}%</span>
              </div>
              <input
                type="range"
                min={20}
                max={80}
                step={5}
                value={domesticCapturePct}
                onChange={(e) => setDomesticCapturePct(Number(e.target.value))}
                aria-label="Target Serapan Domestik 2045"
              />
            </div>
          </div>

          <NationalForecastChart years={nationalYears} theme={theme} />
        </div>
      </section>

      {/* PANEL 3: MILESTONE ROADMAP FORECAST TABLE */}
      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <CalendarClock size={17} color="var(--accent-secondary)" />
            <span>Matriks Proyeksi Peta Jalan LITHIO-AI Menuju Indonesia Emas 2045</span>
          </h2>
          <span className="panel-badge mono">Skenario: {scenario.toUpperCase()}</span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="scada-table">
            <thead>
              <tr>
                <th>Rentang Tahun</th>
                <th>Fase Peta Jalan</th>
                <th>Fokus Validasi &amp; Implementasi</th>
                <th>Est. Limbah EV (ton/thn)</th>
                <th>Est. Serapan Sirkular</th>
                <th>Target Li₂CO₃ (ton/thn)</th>
              </tr>
            </thead>
            <tbody>
              {milestones.map((m) => (
                <tr key={m.window}>
                  <td className="mono" style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>
                    {m.window}
                  </td>
                  <td style={{ fontWeight: 600 }}>{m.phase}</td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}>{m.focus}</td>
                  <td className="mono">{m.refYear.eolWasteTons.toLocaleString('id-ID')}</td>
                  <td className="mono" style={{ color: 'var(--accent-success)', fontWeight: 600 }}>
                    {m.refYear.capturedTons.toLocaleString('id-ID')} t ({fmtId(m.refYear.capturePct, 1)}%)
                  </td>
                  <td className="mono" style={{ color: 'var(--accent-secondary)', fontWeight: 700 }}>
                    {fmtId(m.refYear.liCarbTons, 1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
