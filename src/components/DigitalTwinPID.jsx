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
}) {
  const [selectedNode, setSelectedNode] = useState('R101');
  const isTripped = metrics.interlockTriggered;
  const isHot = tempC > 92;
  const isSatWarn = metrics.saturationPct >= 88;
  const heaterColor = isHot ? '#f43f5e' : tempC >= 70 ? '#f59e0b' : '#38bdf8';

  const nodeSpecs = {
    AI: {
      tag: 'AI-INF-01',
      title: 'Inference Engine (XGBoost R² = 94,9% + Hukum Fick)',
      status: aiAuto ? 'Auto-Optimizer Aktif' : 'Override Manual Operator',
      detail: `Memantau dC/dx (${metrics.concGradient} g/L·mm) tiap detik. ${
        isSatWarn
          ? 'Mendekati kejenuhan >88% — menjadwalkan regenerasi DES otomatis.'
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
    selectedNode === key ? '#f8fafc' : defaultColor;

  return (
    <div>
      <div style={{ width: '100%', overflowX: 'auto' }}>
        <svg
          viewBox="0 0 940 385"
          style={{
            width: '100%',
            minWidth: '680px',
            height: 'auto',
            background: 'linear-gradient(180deg, #060e1c 0%, #091528 100%)',
            borderRadius: '12px',
            border: '1px solid rgba(56, 102, 165, 0.35)',
            display: 'block',
          }}
        >
          <defs>
            <marker id="arrCyan" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
              <path d="M0,0 L7,3.5 L0,7 Z" fill="#38bdf8" />
            </marker>
            <marker id="arrGreen" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
              <path d="M0,0 L7,3.5 L0,7 Z" fill="#10b981" />
            </marker>
            <marker id="arrRed" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
              <path d="M0,0 L7,3.5 L0,7 Z" fill="#f43f5e" />
            </marker>
            <marker id="arrViolet" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
              <path d="M0,0 L7,3.5 L0,7 Z" fill="#a78bfa" />
            </marker>
            <linearGradient id="desLiquidGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isHot ? '#f97316' : isSatWarn ? '#eab308' : '#0ea5e9'} stopOpacity="0.32" />
              <stop offset="100%" stopColor={isHot ? '#b91c1c' : '#1d4ed8'} stopOpacity="0.6" />
            </linearGradient>
            <linearGradient id="vesselShellGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#0e1b31" />
              <stop offset="50%" stopColor="#0a1425" />
              <stop offset="100%" stopColor="#0e1b31" />
            </linearGradient>
          </defs>

          {/* Subtle SCADA Grid */}
          <g stroke="#12233d" strokeWidth="1" opacity="0.5">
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
            stroke="#0284c7"
            strokeWidth="1.4"
            strokeDasharray="4 3"
            markerEnd="url(#arrCyan)"
          />
          <line x1="408" y1="58" x2="408" y2="63" stroke="#f59e0b" strokeWidth="1.8" />
          <path
            d="M 676 58 L 676 123"
            fill="none"
            stroke={isTripped ? '#f43f5e' : '#38bdf8'}
            strokeWidth="1.6"
            strokeDasharray="4 3"
            markerEnd={isTripped ? 'url(#arrRed)' : 'url(#arrCyan)'}
          />
          <rect x="683" y="79" width="52" height="18" rx="4" fill="#091528" stroke={isTripped ? '#f43f5e' : '#1e3557'} />
          <text x="709" y="91" textAnchor="middle" fill={isTripped ? '#fda4af' : '#7dd3fc'} fontSize="8.5" fontFamily="JetBrains Mono">
            SIF-201
          </text>

          {/* 1. AI INFERENCE BUS */}
          <g style={{ cursor: 'pointer' }} onClick={() => setSelectedNode('AI')}>
            <rect
              x="245"
              y="14"
              width="448"
              height="44"
              rx="10"
              fill={justInjected ? '#083344' : '#0c223d'}
              stroke={nodeStroke('AI', justInjected ? '#22d3ee' : '#0ea5e9')}
              strokeWidth={selectedNode === 'AI' || justInjected ? '2.2' : '1.5'}
            />
            <text x="469" y="31" textAnchor="middle" fill="#f8fafc" fontSize="10.8" fontWeight="700">
              AI INFERENCE ENGINE (XGBoost R² = 94,9% + HUKUM FICK)
            </text>
            <text x="469" y="47" textAnchor="middle" fill={justInjected ? '#67e8f9' : aiAuto ? '#34d399' : '#fbbf24'} fontSize="9.2" fontFamily="JetBrains Mono">
              {justInjected
                ? `DOSING POMPA P-101 AKTIF → DES SEGAR MASUK • SIKLUS #${batchCount}`
                : `${aiAuto ? 'AUTO-OPTIMIZER: ON' : 'MANUAL SETPOINT'} • J = ${metrics.fickFlux} mmol/m²·s • SIKLUS #${batchCount}`}
            </text>
          </g>

          {/* 2. FEED INPUT */}
          <g style={{ cursor: 'pointer' }} onClick={() => setSelectedNode('UMPAN')}>
            <rect
              x="18"
              y="102"
              width="144"
              height="106"
              rx="10"
              fill="#111f36"
              stroke={nodeStroke('UMPAN', '#d97706')}
              strokeWidth={selectedNode === 'UMPAN' ? '2.2' : '1.5'}
            />
            <text x="90" y="122" textAnchor="middle" fill="#fbbf24" fontSize="10.5" fontWeight="700">
              UMPAN REAKTOR
            </text>
            <text x="90" y="140" textAnchor="middle" fill="#f1f5f9" fontSize="10" fontWeight="600">
              {chemistry} Black Mass
            </text>
            <text x="90" y="157" textAnchor="middle" fill="#94a3b8" fontSize="9.2">
              DES ChCl–Sitrat (2:1)
            </text>
            <text x="90" y="174" textAnchor="middle" fill="#38bdf8" fontSize="9" fontFamily="JetBrains Mono">
              Air: {waterWtPct} wt% • {pulpDensityGL} g/L
            </text>
            <text x="90" y="191" textAnchor="middle" fill="#cbd5e1" fontSize="8.8" fontFamily="JetBrains Mono">
              {metrics.flowIn} L/jam
            </text>
          </g>

          {/* FEED PIPE */}
          <line x1="162" y1="155" x2="281" y2="155" stroke="#0c4a6e" strokeWidth="5" />
          <line
            x1="162"
            y1="155"
            x2="281"
            y2="155"
            stroke="#38bdf8"
            strokeWidth="2.5"
            className={running ? 'pipe-flow' : ''}
            markerEnd="url(#arrCyan)"
          />
          <rect x="188" y="109" width="68" height="30" rx="5" fill="#091528" stroke="#ea580c" strokeWidth="1.2" />
          <text x="222" y="121" textAnchor="middle" fill="#fdba74" fontSize="8.3" fontFamily="JetBrains Mono" fontWeight="700">
            FIT-101
          </text>
          <text x="222" y="133" textAnchor="middle" fill="#fed7aa" fontSize="8.3" fontFamily="JetBrains Mono">
            AIT-101
          </text>

          {/* 3. REACTOR R-101 */}
          <g style={{ cursor: 'pointer' }} onClick={() => setSelectedNode('R101')}>
            <rect
              x="286"
              y="78"
              width="244"
              height="184"
              rx="16"
              fill="url(#vesselShellGrad)"
              stroke={nodeStroke('R101', '#3b82f6')}
              strokeWidth={selectedNode === 'R101' ? '2.4' : '1.9'}
            />
            <text x="408" y="96" textAnchor="middle" fill="#93c5fd" fontSize="10.2" fontWeight="700">
              REAKTOR R-101 (PELINDIAN DES)
            </text>

            {/* Vessel interior cavity */}
            <rect x="298" y="106" width="220" height="126" rx="9" fill="#07101f" stroke="#1e3a5f" strokeWidth="1" />
            {/* Liquid body */}
            <rect x="299" y={liquidTopY} width="218" height={liquidLevelH} rx="7" fill="url(#desLiquidGrad)" />
            <line x1="299" y1={liquidTopY} x2="517" y2={liquidTopY} stroke="#38bdf8" strokeWidth="1.2" opacity="0.7" />

            {/* Side Saturation Bar inside vessel */}
            <rect x="303" y="112" width="7" height="114" rx="3" fill="#0f172a" stroke="#1e3557" />
            <rect
              x="304"
              y={225 - Math.max(4, (112 * metrics.saturationPct) / 100)}
              width="5"
              height={Math.max(4, (112 * metrics.saturationPct) / 100)}
              rx="2"
              fill={isSatWarn ? '#f59e0b' : '#10b981'}
            />

            {/* Vessel wall baffles */}
            <rect x="315" y="114" width="3" height="106" fill="#1e3557" />
            <rect x="498" y="114" width="3" height="106" fill="#1e3557" />

            {/* Agitator Motor + Shaft + Turbine Impeller */}
            <rect x="390" y="64" width="36" height="14" rx="4" fill="#1e293b" stroke="#64748b" />
            <line x1="408" y1="78" x2="408" y2="206" stroke="#cbd5e1" strokeWidth="2.8" />
            <g className={`impeller-blades ${running ? '' : 'paused'}`}>
              <rect x="372" y="199" width="72" height="8" rx="3" fill="#e2e8f0" />
              <rect x="372" y="195" width="7" height="16" rx="2" fill="#94a3b8" />
              <rect x="437" y="195" width="7" height="16" rx="2" fill="#94a3b8" />
            </g>

            {/* Cathode particles & diffused Li ions */}
            {[
              { cx: 334, cy: 186, r: 4.5 },
              { cx: 356, cy: 214, r: 4 },
              { cx: 462, cy: 184, r: 4.8 },
              { cx: 482, cy: 212, r: 4.2 },
            ].map((pt, i) => (
              <g key={i}>
                <circle cx={pt.cx} cy={pt.cy} r={pt.r} fill="#334155" stroke="#94a3b8" strokeWidth="1" />
                <circle cx={pt.cx + 8} cy={pt.cy - 8} r="2.3" fill="#34d399" className={running ? 'live-beacon' : ''} />
              </g>
            ))}

            {/* HUD Inside Reactor */}
            <rect x="323" y="122" width="170" height="48" rx="7" fill="rgba(5, 11, 22, 0.9)" stroke="#0ea5e9" strokeWidth="1.1" />
            <text x="408" y="140" textAnchor="middle" fill="#f8fafc" fontSize="9.1" fontFamily="JetBrains Mono">
              T: {tempC.toFixed(1)} °C • η: {metrics.viscosityMpas} mPa·s
            </text>
            <text x="408" y="157" textAnchor="middle" fill={isSatWarn ? '#fbbf24' : '#34d399'} fontSize="9.1" fontFamily="JetBrains Mono">
              D: {metrics.diffCoeff}e-10 • Jenuh: {metrics.saturationPct}%
            </text>

            {/* Heating Jacket */}
            <rect x="302" y="238" width="212" height="18" rx="5" fill="rgba(245, 158, 11, 0.14)" stroke={heaterColor} strokeWidth="1.4" />
            <text x="408" y="250" textAnchor="middle" fill={heaterColor} fontSize="8.8" fontWeight="700" fontFamily="JetBrains Mono">
              JAKET PEMANAS TIC-101 ({tempC.toFixed(1)} °C)
            </text>
          </g>

          {/* OUTLET PIPE -> AIT-202 -> XV-201 */}
          <line x1="530" y1="155" x2="635" y2="155" stroke="#0c4a6e" strokeWidth="5" />
          <line
            x1="530"
            y1="155"
            x2="635"
            y2="155"
            stroke="#38bdf8"
            strokeWidth="2.5"
            className={running ? 'pipe-flow' : ''}
            markerEnd="url(#arrCyan)"
          />
          <rect x="551" y="109" width="68" height="30" rx="5" fill="#091528" stroke="#ea580c" strokeWidth="1.2" />
          <text x="585" y="121" textAnchor="middle" fill="#fdba74" fontSize="8.3" fontFamily="JetBrains Mono" fontWeight="700">
            AIT-202
          </text>
          <text x="585" y="133" textAnchor="middle" fill="#fed7aa" fontSize="8.3" fontFamily="JetBrains Mono">
            FIT-201
          </text>

          {/* 4. SOLENOID VALVE XV-201 */}
          <g style={{ cursor: 'pointer' }} onClick={() => setSelectedNode('XV201')}>
            <rect
              x="640"
              y="126"
              width="72"
              height="58"
              rx="10"
              fill={isTripped ? 'rgba(244, 63, 94, 0.22)' : 'rgba(16, 185, 129, 0.14)'}
              stroke={nodeStroke('XV201', isTripped ? '#f43f5e' : '#10b981')}
              strokeWidth={selectedNode === 'XV201' ? '2.4' : '1.9'}
            />
            <text x="676" y="145" textAnchor="middle" fill="#f8fafc" fontSize="9.8" fontWeight="700">
              XV-201
            </text>
            <text x="676" y="161" textAnchor="middle" fill={isTripped ? '#fda4af' : '#34d399'} fontSize="8.8" fontFamily="JetBrains Mono" fontWeight="700">
              {isTripped ? 'TERTUTUP' : 'TERBUKA'}
            </text>
            <text x="676" y="175" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="JetBrains Mono">
              {isTripped ? 'INTERLOCK' : 'BYPASS OFF'}
            </text>
          </g>

          {/* BRANCH 1 PIPE: XV-201 -> PRESIPITASI */}
          <path d="M 712 144 L 740 144 L 740 100 L 765 100" fill="none" stroke={isTripped ? '#1e293b' : '#065f46'} strokeWidth="4.5" />
          {!isTripped && (
            <path
              d="M 712 144 L 740 144 L 740 100 L 765 100"
              fill="none"
              stroke="#10b981"
              strokeWidth="2.4"
              className={running ? 'pipe-flow' : ''}
              markerEnd="url(#arrGreen)"
            />
          )}

          {/* 5. PRECIPITATION & CLOSED-LOOP DES */}
          <g style={{ cursor: 'pointer' }} onClick={() => setSelectedNode('PRESIPITASI')}>
            <rect
              x="770"
              y="54"
              width="152"
              height="94"
              rx="10"
              fill={isTripped ? '#0f172a' : '#0b251f'}
              stroke={nodeStroke('PRESIPITASI', isTripped ? '#334155' : '#10b981')}
              strokeWidth={selectedNode === 'PRESIPITASI' ? '2.2' : '1.6'}
            />
            <text x="846" y="74" textAnchor="middle" fill={isTripped ? '#64748b' : '#34d399'} fontSize="9.8" fontWeight="700">
              PRESIPITASI &amp; LOOP
            </text>
            <text x="846" y="92" textAnchor="middle" fill="#e2e8f0" fontSize="9.2">
              Li₂CO₃ + Ni/Co/Mn
            </text>
            <text x="846" y="108" textAnchor="middle" fill="#94a3b8" fontSize="8.9">
              Regenerasi DES ({metrics.desReusePct}%)
            </text>
            <text x="846" y="126" textAnchor="middle" fill={isTripped ? '#64748b' : '#34d399'} fontSize="8.8" fontFamily="JetBrains Mono">
              pH {metrics.effluentPh} • EC {metrics.effluentEc}
            </text>
          </g>

          {/* BRANCH 2 PIPE: XV-201 -> RETENTION TANK */}
          <path d="M 712 166 L 740 166 L 740 218 L 765 218" fill="none" stroke={isTripped ? '#7f1d1d' : '#1e293b'} strokeWidth="4.5" />
          {isTripped && (
            <path
              d="M 712 166 L 740 166 L 740 218 L 765 218"
              fill="none"
              stroke="#f43f5e"
              strokeWidth="2.5"
              className={running ? 'pipe-flow' : ''}
              markerEnd="url(#arrRed)"
            />
          )}

          {/* 6. RETENTION TANK */}
          <g style={{ cursor: 'pointer' }} onClick={() => setSelectedNode('RETENSI')}>
            <rect
              x="770"
              y="176"
              width="152"
              height="86"
              rx="10"
              fill={isTripped ? 'rgba(244, 63, 94, 0.16)' : '#121b2d'}
              stroke={nodeStroke('RETENSI', isTripped ? '#f43f5e' : '#475569')}
              strokeWidth={selectedNode === 'RETENSI' ? '2.2' : '1.6'}
            />
            <text x="846" y="196" textAnchor="middle" fill={isTripped ? '#fda4af' : '#cbd5e1'} fontSize="9.8" fontWeight="700">
              TANGKI RETENSI
            </text>
            <text x="846" y="214" textAnchor="middle" fill={isTripped ? '#fecdd3' : '#94a3b8'} fontSize="9">
              {isTripped ? 'ALIRAN DIALIHKAN!' : 'Standby Fail-Safe'}
            </text>
            <text x="846" y="230" textAnchor="middle" fill="#94a3b8" fontSize="8.8">
              Zero Liquid Discharge
            </text>
            <text x="846" y="246" textAnchor="middle" fill={isTripped ? '#fda4af' : '#64748b'} fontSize="8.4" fontFamily="JetBrains Mono">
              PP No. 22/2021 Guard
            </text>
          </g>

          {/* Retention Rework Return Pipe */}
          <path
            d="M 770 250 L 548 250 L 533 226"
            fill="none"
            stroke={isTripped ? '#f43f5e' : '#334155'}
            strokeWidth="1.6"
            strokeDasharray="5 4"
            className={isTripped && running ? 'pipe-flow' : ''}
          />

          {/* 7. SOLID RESIDUE -> TCLP GATE */}
          <line x1="408" y1="262" x2="408" y2="296" stroke="#a78bfa" strokeWidth="2.4" markerEnd="url(#arrViolet)" />
          <g style={{ cursor: 'pointer' }} onClick={() => setSelectedNode('TCLP')}>
            <rect
              x="248"
              y="300"
              width="320"
              height="62"
              rx="10"
              fill="#14132e"
              stroke={nodeStroke('TCLP', '#8b5cf6')}
              strokeWidth={selectedNode === 'TCLP' ? '2.2' : '1.6'}
            />
            <text x="408" y="320" textAnchor="middle" fill="#c4b5fd" fontSize="10" fontWeight="700">
              RESIDU PADAT &amp; GERBANG UJI TCLP (PP 22/2021)
            </text>
            <text x="408" y="337" textAnchor="middle" fill="#e2e8f0" fontSize="9">
              Stabilisasi → Lindi Co {metrics.tclpCoMgL} mg/L → Lolos TCLP
            </text>
            <text x="408" y="352" textAnchor="middle" fill="#a78bfa" fontSize="8.8" fontFamily="JetBrains Mono">
              Valorisasi: {metrics.ceramicAggregateKg} kg Agregat Keramik Non-Struktural / ton
            </text>
          </g>
        </svg>
      </div>

      {/* INTERACTIVE NODE INSPECTOR FOOTER */}
      <div className="pid-inspector">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 260, flex: 1 }}>
          <Info size={16} color="#38bdf8" style={{ flexShrink: 0 }} />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="mono" style={{ color: '#38bdf8', fontWeight: 700, fontSize: '0.74rem' }}>
                [{activeSpec.tag}]
              </span>
              <strong style={{ color: '#f8fafc' }}>{activeSpec.title}</strong>
            </div>
            <div style={{ color: '#94a3b8', marginTop: 3 }}>{activeSpec.detail}</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="panel-badge mono" style={{ color: '#34d399' }}>
            {activeSpec.status}
          </span>
          <span style={{ fontSize: '0.69rem', color: '#64748b' }}>
            Klik unit pada diagram P&amp;ID untuk inspeksi
          </span>
        </div>
      </div>
    </div>
  );
});

export default DigitalTwinPID;
