import React from 'react';

export default function DigitalTwinPID({
  tempC,
  waterWtPct,
  metrics,
  chemistry,
  aiAuto,
}) {
  const isTripped = metrics.interlockTriggered;
  const isHot = tempC > 92;
  const heaterColor = isHot ? '#f43f5e' : tempC >= 70 ? '#f59e0b' : '#38bdf8';

  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <svg
        viewBox="0 0 880 340"
        style={{
          width: '100%',
          minWidth: '640px',
          height: 'auto',
          background: '#08111f',
          borderRadius: '10px',
          border: '1px solid #1e3557',
        }}
      >
        <defs>
          <marker id="arrCyan" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill="#38bdf8" />
          </marker>
          <marker id="arrGreen" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill="#10b981" />
          </marker>
          <marker id="arrRed" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill="#f43f5e" />
          </marker>
          <linearGradient id="desLiquid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.55" />
          </linearGradient>
        </defs>

        {/* Grid lines */}
        <g stroke="#12233d" strokeWidth="1" opacity="0.6">
          {[60, 120, 180, 240, 300].map((y) => (
            <line key={y} x1="0" y1={y} x2="880" y2={y} />
          ))}
          {[110, 220, 330, 440, 550, 660, 770].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="340" />
          ))}
        </g>

        {/* Top AI Control Bus Banner */}
        <rect x="240" y="14" width="400" height="36" rx="8" fill="#0f2942" stroke="#0284c7" strokeWidth="1.5" />
        <text x="440" y="30" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="700">
          AI INFERENCE ENGINE (XGBoost R² = 94,9% + FICK MODEL)
        </text>
        <text x="440" y="43" textAnchor="middle" fill={aiAuto ? '#34d399' : '#fbbf24'} fontSize="9.5" fontFamily="JetBrains Mono">
          {aiAuto ? 'AUTO-OPTIMIZER: ACTIVE' : 'MANUAL SETPOINT MODE'} | J = {metrics.fickFlux} mmol/m²·s
        </text>

        {/* Feed Input Block */}
        <rect x="20" y="96" width="128" height="92" rx="8" fill="#17253b" stroke="#d97706" strokeWidth="1.5" />
        <text x="84" y="116" textAnchor="middle" fill="#fbbf24" fontSize="10.5" fontWeight="700">
          UMPAN REAKTOR
        </text>
        <text x="84" y="135" textAnchor="middle" fill="#e2e8f0" fontSize="10">
          {chemistry} Black Mass
        </text>
        <text x="84" y="151" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
          DES ChCl–Sitrat (2:1)
        </text>
        <text x="84" y="167" textAnchor="middle" fill="#38bdf8" fontSize="9.5" fontFamily="JetBrains Mono">
          Air: {waterWtPct} wt% | {metrics.flowIn} L/h
        </text>

        {/* Input Pipe + FIT-101 / AIT-101 */}
        <line x1="148" y1="142" x2="270" y2="142" stroke="#38bdf8" strokeWidth="3" markerEnd="url(#arrCyan)" />
        <rect x="172" y="108" width="76" height="24" rx="5" fill="#0c1729" stroke="#ea580c" strokeWidth="1.2" />
        <text x="210" y="123" textAnchor="middle" fill="#fdba74" fontSize="9" fontFamily="JetBrains Mono">
          FIT-101 | AIT-101
        </text>

        {/* Reactor Tank (Center) */}
        <rect x="275" y="74" width="210" height="170" rx="14" fill="#0c1729" stroke="#3b82f6" strokeWidth="2" />
        <rect x="285" y="102" width="190" height="118" rx="8" fill="url(#desLiquid)" stroke="#38bdf8" strokeWidth="1" />
        <text x="380" y="92" textAnchor="middle" fill="#93c5fd" fontSize="10.5" fontWeight="700">
          REAKTOR R-101 (PELINDIAN DES)
        </text>

        {/* Agitator shaft & spinning blades */}
        <line x1="380" y1="74" x2="380" y2="188" stroke="#cbd5e1" strokeWidth="3" />
        <rect x="350" y="184" width="60" height="7" rx="3" fill="#e2e8f0" className="spin-agitator" />
        <rect x="366" y="64" width="28" height="12" rx="3" fill="#334155" stroke="#94a3b8" />

        {/* Diffusing Particles */}
        {[
          { cx: 315, cy: 132, r: 5 },
          { cx: 342, cy: 162, r: 4.5 },
          { cx: 422, cy: 140, r: 5.5 },
          { cx: 446, cy: 170, r: 4.5 },
          { cx: 332, cy: 192, r: 4 },
          { cx: 410, cy: 194, r: 4.5 },
        ].map((pt, i) => (
          <g key={i}>
            <circle cx={pt.cx} cy={pt.cy} r={pt.r} fill="#334155" stroke="#94a3b8" strokeWidth="1" />
            <circle cx={pt.cx + 9} cy={pt.cy - 6} r="2.2" fill="#34d399" opacity="0.9" />
          </g>
        ))}

        {/* Live Telemetry Box inside reactor */}
        <rect x="312" y="120" width="136" height="44" rx="6" fill="rgba(6, 13, 24, 0.85)" stroke="#38bdf8" strokeWidth="1" />
        <text x="380" y="136" textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontFamily="JetBrains Mono">
          T: {tempC.toFixed(1)} °C | η: {metrics.viscosityMpas} mPa·s
        </text>
        <text x="380" y="152" textAnchor="middle" fill="#34d399" fontSize="9.5" fontFamily="JetBrains Mono">
          D: {metrics.diffCoeff}e-10 | Jenuh: {metrics.saturationPct}%
        </text>

        {/* Heating Jacket */}
        <rect x="290" y="224" width="180" height="14" rx="4" fill="rgba(245, 158, 11, 0.16)" stroke={heaterColor} strokeWidth="1.4" />
        <text x="380" y="234" textAnchor="middle" fill={heaterColor} fontSize="8.8" fontWeight="700" fontFamily="JetBrains Mono">
          JAKET PEMANAS TIC-101 ({tempC.toFixed(0)} °C)
        </text>

        {/* AI Control Arrows */}
        <line x1="380" y1="50" x2="380" y2="62" stroke="#f59e0b" strokeWidth="1.8" strokeDasharray="4 3" markerEnd="url(#arrCyan)" />
        <line x1="590" y1="50" x2="646" y2="115" stroke="#f43f5e" strokeWidth="1.8" strokeDasharray="4 3" markerEnd="url(#arrRed)" />

        {/* Reactor -> Output Sensor AIT-202 */}
        <line x1="485" y1="142" x2="622" y2="142" stroke="#38bdf8" strokeWidth="3" markerEnd="url(#arrCyan)" />
        <rect x="514" y="108" width="90" height="26" rx="5" fill="#0c1729" stroke="#ea580c" strokeWidth="1.2" />
        <text x="559" y="124" textAnchor="middle" fill="#fdba74" fontSize="9" fontFamily="JetBrains Mono">
          AIT-202 | FIT-201
        </text>

        {/* Solenoid Interlock Valve */}
        <rect
          x="626"
          y="118"
          width="66"
          height="48"
          rx="8"
          fill={isTripped ? 'rgba(244, 63, 94, 0.2)' : 'rgba(16, 185, 129, 0.16)'}
          stroke={isTripped ? '#f43f5e' : '#10b981'}
          strokeWidth="2"
        />
        <text x="659" y="138" textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontWeight="700">
          XV-201
        </text>
        <text x="659" y="153" textAnchor="middle" fill={isTripped ? '#fda4af' : '#34d399'} fontSize="8.8" fontFamily="JetBrains Mono" fontWeight="700">
          {isTripped ? 'TERTUTUP' : 'TERBUKA'}
        </text>

        {/* Branch 1: Safe Output -> Precipitation & Closed-Loop DES */}
        <line
          x1="692"
          y1="132"
          x2="736"
          y2="98"
          stroke={isTripped ? '#334155' : '#10b981'}
          strokeWidth="2.8"
          markerEnd={isTripped ? undefined : 'url(#arrGreen)'}
        />
        <rect x="740" y="54" width="124" height="86" rx="9" fill="#0f2922" stroke="#10b981" strokeWidth="1.6" />
        <text x="802" y="73" textAnchor="middle" fill="#34d399" fontSize="10" fontWeight="700">
          PRESIPITASI &amp; LOOP
        </text>
        <text x="802" y="90" textAnchor="middle" fill="#e2e8f0" fontSize="9.2">
          Li₂CO₃ + Ni/Co/Mn
        </text>
        <text x="802" y="106" textAnchor="middle" fill="#94a3b8" fontSize="9">
          Regenerasi DES
        </text>
        <text x="802" y="123" textAnchor="middle" fill="#34d399" fontSize="8.8" fontFamily="JetBrains Mono">
          pH {metrics.effluentPh} | EC {metrics.effluentEc}
        </text>

        {/* Branch 2: Interlock Retention Tank */}
        <line
          x1="692"
          y1="154"
          x2="736"
          y2="205"
          stroke={isTripped ? '#f43f5e' : '#334155'}
          strokeWidth="2.8"
          markerEnd={isTripped ? 'url(#arrRed)' : undefined}
        />
        <rect
          x="740"
          y="174"
          width="124"
          height="78"
          rx="9"
          fill={isTripped ? 'rgba(244, 63, 94, 0.16)' : '#171f30'}
          stroke={isTripped ? '#f43f5e' : '#475569'}
          strokeWidth="1.6"
        />
        <text x="802" y="194" textAnchor="middle" fill={isTripped ? '#fda4af' : '#cbd5e1'} fontSize="10" fontWeight="700">
          TANGKI RETENSI
        </text>
        <text x="802" y="212" textAnchor="middle" fill="#94a3b8" fontSize="9">
          {isTripped ? 'ALIRAN DIALIHKAN!' : 'Standby Fail-Safe'}
        </text>
        <text x="802" y="229" textAnchor="middle" fill="#94a3b8" fontSize="8.8">
          Zero Spill PP 22/2021
        </text>

        {/* Retention return line */}
        <path
          d="M 740 232 L 500 232 L 487 215"
          fill="none"
          stroke={isTripped ? '#f43f5e' : '#334155'}
          strokeWidth="1.6"
          strokeDasharray="5 4"
        />

        {/* Bottom Solid Residue -> TCLP Gate */}
        <line x1="380" y1="244" x2="380" y2="276" stroke="#a78bfa" strokeWidth="2.2" markerEnd="url(#arrCyan)" />
        <rect x="245" y="278" width="270" height="48" rx="8" fill="#171631" stroke="#8b5cf6" strokeWidth="1.5" />
        <text x="380" y="296" textAnchor="middle" fill="#c4b5fd" fontSize="10" fontWeight="700">
          RESIDU PADAT &amp; GERBANG UJI TCLP (PP 22/2021)
        </text>
        <text x="380" y="313" textAnchor="middle" fill="#cbd5e1" fontSize="9">
          Stabilisasi → Lolos TCLP → Agregat Keramik Non-Struktural
        </text>
      </svg>
    </div>
  );
}
