import React, { memo, useState } from 'react';
import { Info } from 'lucide-react';

const DigitalTwinPID = memo(function DigitalTwinPID({
  tempC,
  waterWtPct,
  pulpDensityGL,
  metrics,
  chemistry,
  aiAuto,
  running,
  batchCount,
  justInjected,
  theme,
}) {
  const [selectedNode, setSelectedNode] = useState('R101');
  const c = theme.svg;
  const isTripped = metrics.interlockTriggered;
  const isHot = tempC > 92;
  const isSatWarn = metrics.saturationPct >= 88;
  const heaterColor = isHot ? c.rose : tempC >= 70 ? c.amber : c.cyan;

  const nodeSpecs = {
    AI: {
      tag: 'AI-INF-01',
      title: 'Inference Engine (XGBoost R² = 94,9% + Hukum Fick)',
      status: aiAuto ? 'Auto-Optimizer Aktif' : 'Override Manual Operator',
      detail: `Memantau dC/dx (${metrics.concGradient} g/L·mm) tiap detik. ${
        isSatWarn
          ? 'Mendekati kejenuhan ≥88% — menjadwalkan regenerasi DES otomatis.'
          : 'Mengunci rasio air–DES dan suhu jaket di jendela difusi optimal.'
      }`,
    },
    UMPAN: {
      tag: 'FD-101 / FIT-101',
      title: `Sistem Umpan ${chemistry} Black Mass & DES ChCl–Sitrat`,
      status: `Aliran ${metrics.flowIn} L/jam | Pulp ${pulpDensityGL} g/L`,
      detail: `Pelarut Deep Eutectic Solvent Kolin Klorida–Asam Sitrat (2:1) diencerkan ${waterWtPct} wt% air untuk menurunkan viskositas menjadi ${metrics.viscosityMpas} mPa·s.`,
    },
    R101: {
      tag: 'R-101 / TIC-101 / AIT-101',
      title: 'Reaktor Pelindian Hidrometalurgi DES Terkendali',
      status: `T = ${tempC.toFixed(1)} °C | Jenuh = ${metrics.saturationPct}%`,
      detail: `Fluks Fick J = ${metrics.fickFlux} mmol/m²·s | D = ${metrics.diffCoeff}×10⁻¹⁰ m²/s | pH ${metrics.reactorPh} | EC ${metrics.reactorEc} mS/cm | ORP ${metrics.reactorOrp} mV.`,
    },
    XV201: {
      tag: 'XV-201 / SIF-201 (ISA-84)',
      title: 'Katup Solenoid Interlock Keselamatan Lingkungan',
      status: isTripped ? 'TERTUTUP OTOMATIS (< 0,2 detik)' : 'TERBUKA NORMAL',
      detail: isTripped
        ? `Bypass aktif karena buangan melampaui ambang PP 22/2021 (pH ${metrics.effluentPh}, EC ${metrics.effluentEc} mS/cm). Zero Liquid Discharge terjaga.`
        : `Sensor AIT-202 terverifikasi aman (pH ${metrics.effluentPh}, EC ${metrics.effluentEc} mS/cm). Aliran menuju unit presipitasi selektif.`,
    },
    PRESIPITASI: {
      tag: 'CR-301 / CLOSED-LOOP DES',
      title: 'Unit Presipitasi Logam Kritis & Regenerasi DES',
      status: isTripped ? 'ISOLATED (Aliran Dihentikan)' : `Aktif (${metrics.effluentFlow} L/jam)`,
      detail: `Memanen Li ${metrics.liRecovery}% (${metrics.recoveredLiCarbKg} kg Li₂CO₃/t) serta memulihkan ${metrics.desReusePct}% pelarut DES untuk siklus ulang.`,
    },
    RETENSI: {
      tag: 'TK-901 FAIL-SAFE',
      title: 'Tangki Retensi Darurat Zero-Spill',
      status: isTripped ? 'MENERIMA ALIRAN BYPASS!' : 'Standby Siaga (0 L/jam)',
      detail: 'Menampung sementara larutan non-komplian untuk netralisasi ulang tertutup agar tidak pernah bocor ke badan sungai.',
    },
    TCLP: {
      tag: 'SL-401 / UJI TCLP',
      title: 'Gerbang Stabilisasi Residu Padat (PP No. 22/2021)',
      status: `Lindi Co = ${metrics.tclpCoMgL} mg/L (Lolos Ambang)`,
      detail: `Residu padat bebas logam labil dialihkan menjadi ${metrics.ceramicAggregateKg} kg/ton agregat keramik & filler beton non-struktural (zero waste).`,
    },
  };

  const activeSpec = nodeSpecs[selectedNode] || nodeSpecs.R101;
  const liquidLevelH = 112 * (0.55 + 0.35 * (pulpDensityGL / 160));
  const liquidTopY = 230 - liquidLevelH;

  const nodeStroke = (key, defaultColor) =>
    selectedNode === key ? c.textMain : defaultColor;

  const a11yProps = (key, label) => ({
    role: 'button',
    tabIndex: 0,
    'aria-label': label,
    'aria-pressed': selectedNode === key,
    style: { cursor: 'pointer' },
    onClick: () => setSelectedNode(key),
    onKeyDown: (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setSelectedNode(key);
      }
    },
  });

  return (
    <div>
      <div style={{ width: '100%', overflowX: 'auto' }}>
        <svg
          viewBox="0 0 940 385"
          role="img"
          aria-label="Diagram P&ID Reaktor Hidrometalurgi LITHIO-AI"
          style={{
            width: '100%',
            minWidth: '680px',
            height: 'auto',
            background: c.canvas,
            borderRadius: '12px',
            border: '1px solid var(--border-subtle)',
            display: 'block',
          }}
        >
          <defs>
            <marker id="arrCyan" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
              <path d="M0,0 L7,3.5 L0,7 Z" fill={c.cyan} />
            </marker>
            <marker id="arrGreen" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
              <path d="M0,0 L7,3.5 L0,7 Z" fill={c.emerald} />
            </marker>
            <marker id="arrRed" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
              <path d="M0,0 L7,3.5 L0,7 Z" fill={c.rose} />
            </marker>
            <marker id="arrViolet" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
              <path d="M0,0 L7,3.5 L0,7 Z" fill={c.violet} />
            </marker>
            <linearGradient id="desLiquidGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isHot ? c.amber : isSatWarn ? c.amber : c.liquidTop} stopOpacity={theme.isLight ? '0.24' : '0.32'} />
              <stop offset="100%" stopColor={isHot ? c.rose : c.liquidBot} stopOpacity={theme.isLight ? '0.4' : '0.58'} />
            </linearGradient>
          </defs>

          {/* Subtle SCADA Grid */}
          <g stroke={c.grid} strokeWidth="1" opacity="0.7">
            {[64, 128, 192, 256, 320].map((y) => (
              <line key={y} x1="0" y1={y} x2="940" y2={y} />
            ))}
            {[118, 236, 354, 472, 590, 708, 826].map((x) => (
              <line key={x} x1={x} y1="0" x2={x} y2="385" />
            ))}
          </g>

          {/* AI Control Orthogonal Telemetry Lines */}
          <path
            d="M 222 109 L 222 36 L 244 36"
            fill="none"
            stroke={c.cyan}
            strokeWidth="1.4"
            strokeDasharray="4 3"
            markerEnd="url(#arrCyan)"
          />
          <line x1="408" y1="58" x2="408" y2="63" stroke={c.amber} strokeWidth="1.8" />
          <path
            d="M 676 58 L 676 123"
            fill="none"
            stroke={isTripped ? c.rose : c.cyan}
            strokeWidth="1.6"
            strokeDasharray="4 3"
            markerEnd={isTripped ? 'url(#arrRed)' : 'url(#arrCyan)'}
          />
          <rect x="683" y="79" width="52" height="18" rx="4" fill={c.badgeBg} stroke={isTripped ? c.rose : c.axisLine} />
          <text x="709" y="91" textAnchor="middle" fill={isTripped ? c.rose : c.cyan} fontSize="8.5" fontFamily="JetBrains Mono">
            SIF-201
          </text>

          {/* 1. AI INFERENCE BUS */}
          <g {...a11yProps('AI', 'Inspeksi AI Inference Engine')}>
            <rect
              x="245"
              y="14"
              width="448"
              height="44"
              rx="10"
              fill={justInjected ? c.precBg : c.aiBusBg}
              stroke={nodeStroke('AI', justInjected ? c.teal : c.cyan)}
              strokeWidth={selectedNode === 'AI' || justInjected ? '2.2' : '1.5'}
            />
            <text x="469" y="31" textAnchor="middle" fill={c.textMain} fontSize="10.8" fontWeight="700">
              AI INFERENCE ENGINE (XGBoost R² = 94,9% + HUKUM FICK)
            </text>
            <text x="469" y="47" textAnchor="middle" fill={justInjected ? c.teal : aiAuto ? c.emerald : c.amber} fontSize="9.2" fontFamily="JetBrains Mono">
              {justInjected
                ? `DOSING POMPA P-101 AKTIF → DES SEGAR MASUK • SIKLUS #${batchCount}`
                : `${aiAuto ? 'AUTO-OPTIMIZER: ON' : 'MANUAL SETPOINT'} • J = ${metrics.fickFlux} mmol/m²·s • SIKLUS #${batchCount}`}
            </text>
          </g>

          {/* 2. FEED INPUT */}
          <g {...a11yProps('UMPAN', 'Inspeksi Sistem Umpan Reaktor')}>
            <rect
              x="18"
              y="102"
              width="144"
              height="106"
              rx="10"
              fill={c.cardFill}
              stroke={nodeStroke('UMPAN', c.amber)}
              strokeWidth={selectedNode === 'UMPAN' ? '2.2' : '1.5'}
            />
            <text x="90" y="122" textAnchor="middle" fill={c.amber} fontSize="10.5" fontWeight="700">
              UMPAN REAKTOR
            </text>
            <text x="90" y="140" textAnchor="middle" fill={c.textMain} fontSize="10" fontWeight="600">
              {chemistry} Black Mass
            </text>
            <text x="90" y="157" textAnchor="middle" fill={c.textMuted} fontSize="9.2">
              DES ChCl–Sitrat (2:1)
            </text>
            <text x="90" y="174" textAnchor="middle" fill={c.cyan} fontSize="9" fontFamily="JetBrains Mono">
              Air: {waterWtPct} wt% • {pulpDensityGL} g/L
            </text>
            <text x="90" y="191" textAnchor="middle" fill={c.textSub} fontSize="8.8" fontFamily="JetBrains Mono">
              {metrics.flowIn} L/jam
            </text>
          </g>

          {/* FEED PIPE */}
          <line x1="162" y1="155" x2="281" y2="155" stroke={c.pipeActiveBg} strokeWidth="5" />
          <line
            x1="162"
            y1="155"
            x2="281"
            y2="155"
            stroke={c.cyan}
            strokeWidth="2.5"
            className={running ? 'pipe-flow' : ''}
            markerEnd="url(#arrCyan)"
          />
          <rect x="188" y="109" width="68" height="30" rx="5" fill={c.badgeBg} stroke={c.orangeTag} strokeWidth="1.2" />
          <text x="222" y="121" textAnchor="middle" fill={c.orangeTag} fontSize="8.3" fontFamily="JetBrains Mono" fontWeight="700">
            FIT-101
          </text>
          <text x="222" y="133" textAnchor="middle" fill={c.textSub} fontSize="8.3" fontFamily="JetBrains Mono">
            AIT-101
          </text>

          {/* 3. REACTOR R-101 */}
          <g {...a11yProps('R101', 'Inspeksi Reaktor Pelindian R-101')}>
            <rect
              x="286"
              y="78"
              width="244"
              height="184"
              rx="16"
              fill={c.vesselShell}
              stroke={nodeStroke('R101', c.cyan)}
              strokeWidth={selectedNode === 'R101' ? '2.4' : '1.9'}
            />
            <text x="408" y="96" textAnchor="middle" fill={c.cyan} fontSize="10.2" fontWeight="700">
              REAKTOR R-101 (PELINDIAN DES)
            </text>

            <rect x="298" y="106" width="220" height="126" rx="9" fill={c.vesselInterior} stroke={c.axisLine} strokeWidth="1" />
            <rect x="299" y={liquidTopY} width="218" height={liquidLevelH} rx="7" fill="url(#desLiquidGrad)" />
            <line x1="299" y1={liquidTopY} x2="517" y2={liquidTopY} stroke={c.teal} strokeWidth="1.2" opacity="0.75" />

            {/* Side Saturation Bar */}
            <rect x="303" y="112" width="7" height="114" rx="3" fill={c.badgeBg} stroke={c.axisLine} />
            <rect
              x="304"
              y={225 - Math.max(4, (112 * metrics.saturationPct) / 100)}
              width="5"
              height={Math.max(4, (112 * metrics.saturationPct) / 100)}
              rx="2"
              fill={isSatWarn ? c.amber : c.emerald}
            />

            {/* Vessel wall baffles */}
            <rect x="315" y="114" width="3" height="106" fill={c.axisLine} opacity="0.6" />
            <rect x="498" y="114" width="3" height="106" fill={c.axisLine} opacity="0.6" />

            {/* Agitator Motor + Shaft + Turbine Impeller */}
            <rect x="390" y="64" width="36" height="14" rx="4" fill={c.cardFillAlt} stroke={c.axisLine} />
            <line x1="408" y1="78" x2="408" y2="206" stroke={c.textSub} strokeWidth="2.8" />
            <g className={`impeller-blades ${running ? '' : 'paused'}`}>
              <rect x="372" y="199" width="72" height="8" rx="3" fill={c.textSub} />
              <rect x="372" y="195" width="7" height="16" rx="2" fill={c.textMuted} />
              <rect x="437" y="195" width="7" height="16" rx="2" fill={c.textMuted} />
            </g>

            {/* Cathode particles & diffused Li ions */}
            {[
              { cx: 334, cy: 186, r: 4.5 },
              { cx: 356, cy: 214, r: 4 },
              { cx: 462, cy: 184, r: 4.8 },
              { cx: 482, cy: 212, r: 4.2 },
            ].map((pt, i) => (
              <g key={i}>
                <circle cx={pt.cx} cy={pt.cy} r={pt.r} fill={c.axisLine} stroke={c.textMuted} strokeWidth="1" />
                <circle cx={pt.cx + 8} cy={pt.cy - 8} r="2.4" fill={c.emerald} className={running ? 'live-beacon' : ''} />
              </g>
            ))}

            {/* HUD Inside Reactor */}
            <rect x="323" y="122" width="170" height="48" rx="7" fill={c.hudBg} stroke={c.teal} strokeWidth="1.2" />
            <text x="408" y="140" textAnchor="middle" fill={c.textMain} fontSize="9.1" fontFamily="JetBrains Mono">
              T: {tempC.toFixed(1)} °C • η: {metrics.viscosityMpas} mPa·s
            </text>
            <text x="408" y="157" textAnchor="middle" fill={isSatWarn ? c.amber : c.emerald} fontSize="9.1" fontFamily="JetBrains Mono">
              D: {metrics.diffCoeff}e-10 • Jenuh: {metrics.saturationPct}%
            </text>

            {/* Heating Jacket */}
            <rect x="302" y="238" width="212" height="18" rx="5" fill={c.badgeBg} stroke={heaterColor} strokeWidth="1.4" />
            <text x="408" y="250" textAnchor="middle" fill={heaterColor} fontSize="8.8" fontWeight="700" fontFamily="JetBrains Mono">
              JAKET PEMANAS TIC-101 ({tempC.toFixed(1)} °C)
            </text>
          </g>

          {/* OUTLET PIPE -> AIT-202 -> XV-201 */}
          <line x1="530" y1="155" x2="635" y2="155" stroke={c.pipeActiveBg} strokeWidth="5" />
          <line
            x1="530"
            y1="155"
            x2="635"
            y2="155"
            stroke={c.cyan}
            strokeWidth="2.5"
            className={running ? 'pipe-flow' : ''}
            markerEnd="url(#arrCyan)"
          />
          <rect x="551" y="109" width="68" height="30" rx="5" fill={c.badgeBg} stroke={c.orangeTag} strokeWidth="1.2" />
          <text x="585" y="121" textAnchor="middle" fill={c.orangeTag} fontSize="8.3" fontFamily="JetBrains Mono" fontWeight="700">
            AIT-202
          </text>
          <text x="585" y="133" textAnchor="middle" fill={c.textSub} fontSize="8.3" fontFamily="JetBrains Mono">
            FIT-201
          </text>

          {/* 4. SOLENOID VALVE XV-201 */}
          <g {...a11yProps('XV201', 'Inspeksi Katup Solenoid XV-201')}>
            <rect
              x="640"
              y="126"
              width="72"
              height="58"
              rx="10"
              fill={isTripped ? c.retTripBg : c.precBg}
              stroke={nodeStroke('XV201', isTripped ? c.rose : c.emerald)}
              strokeWidth={selectedNode === 'XV201' ? '2.4' : '1.9'}
            />
            <text x="676" y="145" textAnchor="middle" fill={c.textMain} fontSize="9.8" fontWeight="700">
              XV-201
            </text>
            <text x="676" y="161" textAnchor="middle" fill={isTripped ? c.rose : c.emerald} fontSize="8.8" fontFamily="JetBrains Mono" fontWeight="700">
              {isTripped ? 'TERTUTUP' : 'TERBUKA'}
            </text>
            <text x="676" y="175" textAnchor="middle" fill={c.textMuted} fontSize="8" fontFamily="JetBrains Mono">
              {isTripped ? 'INTERLOCK' : 'BYPASS OFF'}
            </text>
          </g>

          {/* BRANCH 1 PIPE: XV-201 -> PRESIPITASI */}
          <path d="M 712 144 L 740 144 L 740 100 L 765 100" fill="none" stroke={isTripped ? c.pipeIdle : c.pipeActiveBg} strokeWidth="4.5" />
          {!isTripped && (
            <path
              d="M 712 144 L 740 144 L 740 100 L 765 100"
              fill="none"
              stroke={c.emerald}
              strokeWidth="2.4"
              className={running ? 'pipe-flow' : ''}
              markerEnd="url(#arrGreen)"
            />
          )}

          {/* 5. PRECIPITATION & CLOSED-LOOP DES */}
          <g {...a11yProps('PRESIPITASI', 'Inspeksi Unit Presipitasi & Loop DES')}>
            <rect
              x="770"
              y="54"
              width="152"
              height="94"
              rx="10"
              fill={isTripped ? c.retBg : c.precBg}
              stroke={nodeStroke('PRESIPITASI', isTripped ? c.pipeIdle : c.emerald)}
              strokeWidth={selectedNode === 'PRESIPITASI' ? '2.2' : '1.6'}
            />
            <text x="846" y="74" textAnchor="middle" fill={isTripped ? c.textMuted : c.emerald} fontSize="9.8" fontWeight="700">
              PRESIPITASI &amp; LOOP
            </text>
            <text x="846" y="92" textAnchor="middle" fill={c.textMain} fontSize="9.2">
              Li₂CO₃ + Ni/Co/Mn
            </text>
            <text x="846" y="108" textAnchor="middle" fill={c.textMuted} fontSize="8.9">
              Regenerasi DES ({metrics.desReusePct}%)
            </text>
            <text x="846" y="126" textAnchor="middle" fill={isTripped ? c.textMuted : c.emerald} fontSize="8.8" fontFamily="JetBrains Mono">
              pH {metrics.effluentPh} • EC {metrics.effluentEc}
            </text>
          </g>

          {/* BRANCH 2 PIPE: XV-201 -> RETENTION TANK */}
          <path d="M 712 166 L 740 166 L 740 218 L 765 218" fill="none" stroke={isTripped ? c.rose : c.pipeIdle} strokeWidth="4.5" />
          {isTripped && (
            <path
              d="M 712 166 L 740 166 L 740 218 L 765 218"
              fill="none"
              stroke={c.rose}
              strokeWidth="2.5"
              className={running ? 'pipe-flow' : ''}
              markerEnd="url(#arrRed)"
            />
          )}

          {/* 6. RETENTION TANK */}
          <g {...a11yProps('RETENSI', 'Inspeksi Tangki Retensi Fail-Safe')}>
            <rect
              x="770"
              y="176"
              width="152"
              height="86"
              rx="10"
              fill={isTripped ? c.retTripBg : c.retBg}
              stroke={nodeStroke('RETENSI', isTripped ? c.rose : c.axisLine)}
              strokeWidth={selectedNode === 'RETENSI' ? '2.2' : '1.6'}
            />
            <text x="846" y="196" textAnchor="middle" fill={isTripped ? c.rose : c.textMain} fontSize="9.8" fontWeight="700">
              TANGKI RETENSI
            </text>
            <text x="846" y="214" textAnchor="middle" fill={isTripped ? c.rose : c.textMuted} fontSize="9">
              {isTripped ? 'ALIRAN DIALIHKAN!' : 'Standby Fail-Safe'}
            </text>
            <text x="846" y="230" textAnchor="middle" fill={c.textMuted} fontSize="8.8">
              Zero Liquid Discharge
            </text>
            <text x="846" y="246" textAnchor="middle" fill={isTripped ? c.rose : c.textMuted} fontSize="8.4" fontFamily="JetBrains Mono">
              PP No. 22/2021 Guard
            </text>
          </g>

          {/* Retention Rework Return Pipe */}
          <path
            d="M 770 250 L 548 250 L 533 226"
            fill="none"
            stroke={isTripped ? c.rose : c.pipeIdle}
            strokeWidth="1.6"
            strokeDasharray="5 4"
            className={isTripped && running ? 'pipe-flow' : ''}
          />

          {/* 7. SOLID RESIDUE -> TCLP GATE */}
          <line x1="408" y1="262" x2="408" y2="296" stroke={c.violet} strokeWidth="2.4" markerEnd="url(#arrViolet)" />
          <g {...a11yProps('TCLP', 'Inspeksi Gerbang Stabilisasi Residu TCLP')}>
            <rect
              x="248"
              y="300"
              width="320"
              height="62"
              rx="10"
              fill={c.tclpBg}
              stroke={nodeStroke('TCLP', c.violet)}
              strokeWidth={selectedNode === 'TCLP' ? '2.2' : '1.6'}
            />
            <text x="408" y="320" textAnchor="middle" fill={c.violet} fontSize="10" fontWeight="700">
              RESIDU PADAT &amp; GERBANG UJI TCLP (PP 22/2021)
            </text>
            <text x="408" y="337" textAnchor="middle" fill={c.textMain} fontSize="9">
              Stabilisasi → Lindi Co {metrics.tclpCoMgL} mg/L → Lolos TCLP
            </text>
            <text x="408" y="352" textAnchor="middle" fill={c.violet} fontSize="8.8" fontFamily="JetBrains Mono">
              Valorisasi: {metrics.ceramicAggregateKg} kg Agregat Keramik Non-Struktural / ton
            </text>
          </g>
        </svg>
      </div>

      {/* INTERACTIVE NODE INSPECTOR FOOTER */}
      <div className="pid-inspector">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 260, flex: 1 }}>
          <Info size={16} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="mono" style={{ color: 'var(--accent-primary)', fontWeight: 700, fontSize: '0.76rem' }}>
                [{activeSpec.tag}]
              </span>
              <strong style={{ color: 'var(--text-primary)' }}>{activeSpec.title}</strong>
            </div>
            <div style={{ color: 'var(--text-secondary)', marginTop: 3 }}>{activeSpec.detail}</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="panel-badge mono" style={{ color: 'var(--accent-success)' }}>
            {activeSpec.status}
          </span>
          <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
            Klik atau Tab unit P&amp;ID untuk inspeksi
          </span>
        </div>
      </div>
    </div>
  );
});

export default DigitalTwinPID;
