import React, { memo, useState } from 'react';
import { Info } from 'lucide-react';
import { fmtId } from '../utils/fickModel';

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
      tag: 'SIM-INF-01',
      title: 'Model Transfer Konsep (Acuan Bioleaching R² = 0,949 + Fick I)',
      status: aiAuto ? 'Mode Simulasi Auto' : 'Setpoint Manual',
      detail: `Simulasi gradien dC/dx = ${fmtId(metrics.concGradient1e6, 2)}×10⁶ mol/m⁴ (basis Li⁺). ${
        isSatWarn
          ? 'Mendekati kejenuhan ilustratif ≥88% — memicu skenario regenerasi DES.'
          : 'Mempertahankan jendela rasio air–DES dan suhu simulasi.'
      }`,
    },
    UMPAN: {
      tag: 'FD-101 / FIT-101',
      title: `Simulasi Umpan ${chemistry} & DES Sitrat–ChCl`,
      status: `Aliran ${fmtId(metrics.flowIn, 1)} L/jam | Pulp ${pulpDensityGL} g/L`,
      detail: `Kandidat pelarut DES Asam Sitrat–Kolin Klorida (rasio 2:1) diencerkan ${waterWtPct}% berat air; viskositas simulasi ${fmtId(metrics.viscosityMpas, 2)} mPa·s.`,
    },
    R101: {
      tag: 'R-101 / TIC-101 / AIT-101',
      title: 'Simulasi Konseptual Reaktor Pelindian DES',
      status: `T = ${fmtId(tempC, 1)} °C | Jenuh Simulasi = ${fmtId(metrics.saturationPct, 1)}%`,
      detail: `Fluks Fick J = ${fmtId(metrics.fickFlux, 2)} mmol/m²·s | Asumsi D = ${fmtId(metrics.diffCoeff, 2)}×10⁻¹⁰ m²/s | pH ${fmtId(metrics.reactorPh, 2)} | EC ${fmtId(metrics.reactorEc, 1)} mS/cm | ORP ${metrics.reactorOrp} mV.`,
    },
    NT201: {
      tag: 'NT-201 / UNIT NETRALISASI',
      title: 'Unit Netralisasi Awal Sebelum Sensor Keluaran',
      status: `Keluaran Pascanetralisasi: pH ${fmtId(metrics.effluentPh, 2)} | EC ${fmtId(metrics.effluentEc, 2)} mS/cm`,
      detail: 'Menyeimbangkan pH keluaran agar indikator kontrol pH dan EC pada AIT-202 terbaca sebelum katup pengaman XV-201.',
    },
    XV201: {
      tag: 'XV-201 / SIF-201 (KONSEPTUAL)',
      title: 'Katup Pengaman Interlock Pascanetralisasi',
      status: isTripped ? 'TERTUTUP OTOMATIS (SIMULASI)' : 'TERBUKA (ALIRAN NORMAL)',
      detail: isTripped
        ? `Bypass aktif karena indikator proses pascanetralisasi melewati ambang (pH ${fmtId(metrics.effluentPh, 2)}, EC ${fmtId(metrics.effluentEc, 2)} mS/cm). Kepatuhan tetap wajib diuji lab.`
        : `Indikator pascanetralisasi AIT-202 berada dalam batas simulasi (pH ${fmtId(metrics.effluentPh, 2)}, EC ${fmtId(metrics.effluentEc, 2)} mS/cm); uji lab baku mutu tetap wajib.`,
    },
    PRESIPITASI: {
      tag: 'CR-301 / TARGET SIRKULAR',
      title: 'Target Presipitasi Bertingkat & Regenerasi DES (Konseptual)',
      status: isTripped ? 'ISOLATED (Aliran Dihentikan)' : `Simulasi Aliran (${fmtId(metrics.effluentFlow, 1)} L/jam)`,
      detail: `Skenario ilustratif pemulihan Li (${fmtId(metrics.liRecovery, 1)}%) dan sirkulasi DES (${fmtId(metrics.desReusePct, 1)}%); pemisahan selektif & neraca massa masih perlu uji lab.`,
    },
    RETENSI: {
      tag: 'TK-901 FAIL-SAFE',
      title: 'Tangki Retensi Pengaman Cairan',
      status: isTripped ? 'MENERIMA ALIRAN BYPASS!' : 'Standby Siaga (0 L/jam)',
      detail: 'Menampung sementara larutan yang melampaui ambang kendali untuk diolah ulang sebelum verifikasi baku mutu.',
    },
    TCLP: {
      tag: 'SL-401 / TARGET UJI TCLP',
      title: 'Residu Padat & Target Uji TCLP PP 22/2021 (Terpisah dari Sensor Cair)',
      status:
        chemistry === 'LFP'
          ? 'Umpan LFP (Perlu Uji TCLP Lab PP 22/2021)'
          : `Estimasi Ni (Simulasi): ${fmtId(metrics.tclpNiSimMgL, 2)} mg/L — Bukan Hasil Uji TCLP`,
      detail: 'Sensor pH/EC hanya memantau larutan; TCLP merupakan uji lab residu padat (Lampiran XI–XII PP 22/2021 untuk Ni, Cr⁶⁺, Cu, Pb; Co tidak tercantum di Lamp. XI).',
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
          aria-label="Diagram Alur P&ID Konseptual LITHIO-AI"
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

          <g stroke={c.grid} strokeWidth="1" opacity="0.7">
            {[64, 128, 192, 256, 320].map((y) => (
              <line key={y} x1="0" y1={y} x2="940" y2={y} />
            ))}
            {[118, 236, 354, 472, 590, 708, 826].map((x) => (
              <line key={x} x1={x} y1="0" x2={x} y2="385" />
            ))}
          </g>

          <path
            d="M 206 109 L 206 36 L 244 36"
            fill="none"
            stroke={c.cyan}
            strokeWidth="1.4"
            strokeDasharray="4 3"
            markerEnd="url(#arrCyan)"
          />
          <line x1="363" y1="58" x2="363" y2="63" stroke={c.amber} strokeWidth="1.8" />
          <path
            d="M 678 58 L 678 123"
            fill="none"
            stroke={isTripped ? c.rose : c.cyan}
            strokeWidth="1.6"
            strokeDasharray="4 3"
            markerEnd={isTripped ? 'url(#arrRed)' : 'url(#arrCyan)'}
          />
          <rect x="685" y="79" width="52" height="18" rx="4" fill={c.badgeBg} stroke={isTripped ? c.rose : c.axisLine} />
          <text x="711" y="91" textAnchor="middle" fill={isTripped ? c.rose : c.cyan} fontSize="8.5" fontFamily="JetBrains Mono">
            SIF-201
          </text>

          {/* 1. MODEL SIMULASI */}
          <g {...a11yProps('AI', 'Inspeksi Model Simulasi')}>
            <rect
              x="245"
              y="14"
              width="450"
              height="44"
              rx="10"
              fill={justInjected ? c.precBg : c.aiBusBg}
              stroke={nodeStroke('AI', justInjected ? c.teal : c.cyan)}
              strokeWidth={selectedNode === 'AI' || justInjected ? '2.2' : '1.5'}
            />
            <text x="470" y="31" textAnchor="middle" fill={c.textMain} fontSize="10.4" fontWeight="700">
              MODEL TRANSFER KONSEPTUAL (R² = 0,949 + FICK I)
            </text>
            <text x="470" y="47" textAnchor="middle" fill={justInjected ? c.teal : aiAuto ? c.emerald : c.amber} fontSize="9.1" fontFamily="JetBrains Mono">
              {justInjected
                ? `SIMULASI INJEKSI DES SEGAR (P-101) • SIKLUS #${batchCount}`
                : `${aiAuto ? 'MODE SIMULASI: AUTO' : 'SETPOINT MANUAL'} • J = ${fmtId(metrics.fickFlux, 2)} mmol/m²·s • SIKLUS #${batchCount}`}
            </text>
          </g>

          {/* 2. FEED INPUT */}
          <g {...a11yProps('UMPAN', 'Inspeksi Sistem Umpan Reaktor')}>
            <rect
              x="16"
              y="102"
              width="140"
              height="106"
              rx="10"
              fill={c.cardFill}
              stroke={nodeStroke('UMPAN', c.amber)}
              strokeWidth={selectedNode === 'UMPAN' ? '2.2' : '1.5'}
            />
            <text x="86" y="122" textAnchor="middle" fill={c.amber} fontSize="10.4" fontWeight="700">
              UMPAN SIMULASI
            </text>
            <text x="86" y="140" textAnchor="middle" fill={c.textMain} fontSize="9.8" fontWeight="600">
              {chemistry} Black Mass
            </text>
            <text x="86" y="157" textAnchor="middle" fill={c.textMuted} fontSize="9.1">
              DES Sitrat–ChCl (2:1)
            </text>
            <text x="86" y="174" textAnchor="middle" fill={c.cyan} fontSize="8.8" fontFamily="JetBrains Mono">
              Air: {waterWtPct}% berat • {pulpDensityGL} g/L
            </text>
            <text x="86" y="191" textAnchor="middle" fill={c.textSub} fontSize="8.8" fontFamily="JetBrains Mono">
              {fmtId(metrics.flowIn, 1)} L/jam
            </text>
          </g>

          {/* FEED PIPE */}
          <line x1="156" y1="155" x2="250" y2="155" stroke={c.pipeActiveBg} strokeWidth="5" />
          <line
            x1="156"
            y1="155"
            x2="250"
            y2="155"
            stroke={c.cyan}
            strokeWidth="2.5"
            className={running ? 'pipe-flow' : ''}
            markerEnd="url(#arrCyan)"
          />
          <rect x="172" y="109" width="68" height="30" rx="5" fill={c.badgeBg} stroke={c.orangeTag} strokeWidth="1.2" />
          <text x="206" y="121" textAnchor="middle" fill={c.orangeTag} fontSize="8.3" fontFamily="JetBrains Mono" fontWeight="700">
            FIT-101
          </text>
          <text x="206" y="133" textAnchor="middle" fill={c.textSub} fontSize="8.3" fontFamily="JetBrains Mono">
            AIT-101
          </text>

          {/* 3. REACTOR R-101 */}
          <g {...a11yProps('R101', 'Inspeksi Simulasi Reaktor Pelindian R-101')}>
            <rect
              x="254"
              y="78"
              width="218"
              height="184"
              rx="16"
              fill={c.vesselShell}
              stroke={nodeStroke('R101', c.cyan)}
              strokeWidth={selectedNode === 'R101' ? '2.4' : '1.9'}
            />
            <text x="363" y="96" textAnchor="middle" fill={c.cyan} fontSize="9.9" fontWeight="700">
              REAKTOR R-101 (DES SIMULASI)
            </text>

            <rect x="266" y="106" width="194" height="126" rx="9" fill={c.vesselInterior} stroke={c.axisLine} strokeWidth="1" />
            <rect x="267" y={liquidTopY} width="192" height={liquidLevelH} rx="7" fill="url(#desLiquidGrad)" />
            <line x1="267" y1={liquidTopY} x2="459" y2={liquidTopY} stroke={c.teal} strokeWidth="1.2" opacity="0.75" />

            <rect x="271" y="112" width="7" height="114" rx="3" fill={c.badgeBg} stroke={c.axisLine} />
            <rect
              x="272"
              y={225 - Math.max(4, (112 * metrics.saturationPct) / 100)}
              width="5"
              height={Math.max(4, (112 * metrics.saturationPct) / 100)}
              rx="2"
              fill={isSatWarn ? c.amber : c.emerald}
            />

            <rect x="283" y="114" width="3" height="106" fill={c.axisLine} opacity="0.6" />
            <rect x="441" y="114" width="3" height="106" fill={c.axisLine} opacity="0.6" />

            <rect x="345" y="64" width="36" height="14" rx="4" fill={c.cardFillAlt} stroke={c.axisLine} />
            <line x1="363" y1="78" x2="363" y2="206" stroke={c.textSub} strokeWidth="2.8" />
            <g className={`impeller-blades ${running ? '' : 'paused'}`}>
              <rect x="327" y="199" width="72" height="8" rx="3" fill={c.textSub} />
              <rect x="327" y="195" width="7" height="16" rx="2" fill={c.textMuted} />
              <rect x="392" y="195" width="7" height="16" rx="2" fill={c.textMuted} />
            </g>

            {[
              { cx: 300, cy: 186, r: 4.5 },
              { cx: 320, cy: 214, r: 4 },
              { cx: 412, cy: 184, r: 4.8 },
              { cx: 428, cy: 212, r: 4.2 },
            ].map((pt, i) => (
              <g key={i}>
                <circle cx={pt.cx} cy={pt.cy} r={pt.r} fill={c.axisLine} stroke={c.textMuted} strokeWidth="1" />
                <circle cx={pt.cx + 8} cy={pt.cy - 8} r="2.4" fill={c.emerald} className={running ? 'live-beacon' : ''} />
              </g>
            ))}

            <rect x="288" y="122" width="150" height="48" rx="7" fill={c.hudBg} stroke={c.teal} strokeWidth="1.2" />
            <text x="363" y="140" textAnchor="middle" fill={c.textMain} fontSize="8.8" fontFamily="JetBrains Mono">
              T: {fmtId(tempC, 1)} °C • η: {fmtId(metrics.viscosityMpas, 2)} mPa·s
            </text>
            <text x="363" y="157" textAnchor="middle" fill={isSatWarn ? c.amber : c.emerald} fontSize="8.7" fontFamily="JetBrains Mono">
              Asumsi D: {fmtId(metrics.diffCoeff, 2)}e-10 • {fmtId(metrics.saturationPct, 1)}%
            </text>

            <rect x="268" y="238" width="190" height="18" rx="5" fill={c.badgeBg} stroke={heaterColor} strokeWidth="1.4" />
            <text x="363" y="250" textAnchor="middle" fill={heaterColor} fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">
              JAKET PEMANAS ({fmtId(tempC, 1)} °C)
            </text>
          </g>

          {/* OUTLET PIPE -> NT-201 NETRALISASI -> AIT-202 -> XV-201 */}
          <line x1="472" y1="155" x2="500" y2="155" stroke={c.pipeActiveBg} strokeWidth="5" />
          <line x1="472" y1="155" x2="500" y2="155" stroke={c.cyan} strokeWidth="2.5" className={running ? 'pipe-flow' : ''} markerEnd="url(#arrCyan)" />

          <g {...a11yProps('NT201', 'Inspeksi Unit Netralisasi NT-201')}>
            <rect
              x="504"
              y="130"
              width="66"
              height="50"
              rx="8"
              fill={c.cardFill}
              stroke={nodeStroke('NT201', c.cyan)}
              strokeWidth={selectedNode === 'NT201' ? '2.2' : '1.4'}
            />
            <text x="537" y="148" textAnchor="middle" fill={c.cyan} fontSize="8.5" fontFamily="JetBrains Mono" fontWeight="700">
              NT-201
            </text>
            <text x="537" y="162" textAnchor="middle" fill={c.textMain} fontSize="8.2" fontWeight="600">
              Netralisasi
            </text>
            <text x="537" y="173" textAnchor="middle" fill={c.textMuted} fontSize="7.6" fontFamily="JetBrains Mono">
              pH {fmtId(metrics.effluentPh, 2)}
            </text>
          </g>

          <line x1="570" y1="155" x2="637" y2="155" stroke={c.pipeActiveBg} strokeWidth="5" />
          <line
            x1="570"
            y1="155"
            x2="637"
            y2="155"
            stroke={c.cyan}
            strokeWidth="2.5"
            className={running ? 'pipe-flow' : ''}
            markerEnd="url(#arrCyan)"
          />
          <rect x="576" y="109" width="58" height="30" rx="5" fill={c.badgeBg} stroke={c.orangeTag} strokeWidth="1.2" />
          <text x="605" y="121" textAnchor="middle" fill={c.orangeTag} fontSize="8.1" fontFamily="JetBrains Mono" fontWeight="700">
            AIT-202
          </text>
          <text x="605" y="133" textAnchor="middle" fill={c.textSub} fontSize="8.1" fontFamily="JetBrains Mono">
            pH / EC
          </text>

          {/* 4. SOLENOID VALVE XV-201 */}
          <g {...a11yProps('XV201', 'Inspeksi Katup Solenoid XV-201')}>
            <rect
              x="642"
              y="126"
              width="72"
              height="58"
              rx="10"
              fill={isTripped ? c.retTripBg : c.precBg}
              stroke={nodeStroke('XV201', isTripped ? c.rose : c.emerald)}
              strokeWidth={selectedNode === 'XV201' ? '2.4' : '1.9'}
            />
            <text x="678" y="145" textAnchor="middle" fill={c.textMain} fontSize="9.8" fontWeight="700">
              XV-201
            </text>
            <text x="678" y="161" textAnchor="middle" fill={isTripped ? c.rose : c.emerald} fontSize="8.8" fontFamily="JetBrains Mono" fontWeight="700">
              {isTripped ? 'TERTUTUP' : 'TERBUKA'}
            </text>
            <text x="678" y="175" textAnchor="middle" fill={c.textMuted} fontSize="8" fontFamily="JetBrains Mono">
              {isTripped ? 'INTERLOCK' : 'SIAGA'}
            </text>
          </g>

          {/* BRANCH 1 PIPE: XV-201 -> PRESIPITASI */}
          <path d="M 714 144 L 740 144 L 740 100 L 765 100" fill="none" stroke={isTripped ? c.pipeIdle : c.pipeActiveBg} strokeWidth="4.5" />
          {!isTripped && (
            <path
              d="M 714 144 L 740 144 L 740 100 L 765 100"
              fill="none"
              stroke={c.emerald}
              strokeWidth="2.4"
              className={running ? 'pipe-flow' : ''}
              markerEnd="url(#arrGreen)"
            />
          )}

          {/* 5. PRECIPITATION & TARGET CLOSED-LOOP DES */}
          <g {...a11yProps('PRESIPITASI', 'Inspeksi Target Presipitasi & Loop DES')}>
            <rect
              x="770"
              y="54"
              width="154"
              height="94"
              rx="10"
              fill={isTripped ? c.retBg : c.precBg}
              stroke={nodeStroke('PRESIPITASI', isTripped ? c.pipeIdle : c.emerald)}
              strokeWidth={selectedNode === 'PRESIPITASI' ? '2.2' : '1.6'}
            />
            <text x="847" y="74" textAnchor="middle" fill={isTripped ? c.textMuted : c.emerald} fontSize="9.4" fontWeight="700">
              TARGET PRESIPITASI
            </text>
            <text x="847" y="92" textAnchor="middle" fill={c.textMain} fontSize="8.9">
              {chemistry === 'LFP' ? 'Li₂CO₃ (Umpan LFP)' : 'Li₂CO₃ & Ni/Co/Mn'}
            </text>
            <text x="847" y="108" textAnchor="middle" fill={c.textMuted} fontSize="8.6">
              Simulasi DES ({fmtId(metrics.desReusePct, 1)}%)
            </text>
            <text x="847" y="126" textAnchor="middle" fill={isTripped ? c.textMuted : c.emerald} fontSize="8.6" fontFamily="JetBrains Mono">
              pH {fmtId(metrics.effluentPh, 2)} • EC {fmtId(metrics.effluentEc, 2)}
            </text>
          </g>

          {/* BRANCH 2 PIPE: XV-201 -> RETENTION TANK */}
          <path d="M 714 166 L 740 166 L 740 218 L 765 218" fill="none" stroke={isTripped ? c.rose : c.pipeIdle} strokeWidth="4.5" />
          {isTripped && (
            <path
              d="M 714 166 L 740 166 L 740 218 L 765 218"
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
              width="154"
              height="86"
              rx="10"
              fill={isTripped ? c.retTripBg : c.retBg}
              stroke={nodeStroke('RETENSI', isTripped ? c.rose : c.axisLine)}
              strokeWidth={selectedNode === 'RETENSI' ? '2.2' : '1.6'}
            />
            <text x="847" y="196" textAnchor="middle" fill={isTripped ? c.rose : c.textMain} fontSize="9.6" fontWeight="700">
              TANGKI RETENSI
            </text>
            <text x="847" y="214" textAnchor="middle" fill={isTripped ? c.rose : c.textMuted} fontSize="8.9">
              {isTripped ? 'ALIRAN DIALIHKAN!' : 'Standby Pengaman'}
            </text>
            <text x="847" y="230" textAnchor="middle" fill={c.textMuted} fontSize="8.6">
              Tampungan Non-Komplian
            </text>
            <text x="847" y="246" textAnchor="middle" fill={isTripped ? c.rose : c.textMuted} fontSize="8.2" fontFamily="JetBrains Mono">
              Simulasi PP No. 22/2021
            </text>
          </g>

          <path
            d="M 770 250 L 537 250 L 537 184"
            fill="none"
            stroke={isTripped ? c.rose : c.pipeIdle}
            strokeWidth="1.6"
            strokeDasharray="5 4"
            className={isTripped && running ? 'pipe-flow' : ''}
          />

          {/* 7. SOLID RESIDUE -> TCLP GATE */}
          <line x1="363" y1="262" x2="363" y2="296" stroke={c.violet} strokeWidth="2.4" markerEnd="url(#arrViolet)" />
          <g {...a11yProps('TCLP', 'Inspeksi Residu dan Target Uji TCLP')}>
            <rect
              x="185"
              y="300"
              width="356"
              height="62"
              rx="10"
              fill={c.tclpBg}
              stroke={nodeStroke('TCLP', c.violet)}
              strokeWidth={selectedNode === 'TCLP' ? '2.2' : '1.6'}
            />
            <text x="363" y="320" textAnchor="middle" fill={c.violet} fontSize="9.4" fontWeight="700">
              RESIDU PADAT &amp; TARGET UJI TCLP (TERPISAH DARI pH/EC)
            </text>
            <text x="363" y="337" textAnchor="middle" fill={c.textMain} fontSize="8.6">
              {chemistry === 'LFP'
                ? 'Uji TCLP lab PP 22/2021 tetap wajib dilakukan fisik'
                : `Estimasi Ni (Simulasi): ${fmtId(metrics.tclpNiSimMgL, 2)} mg/L — Bukan Hasil Uji TCLP`}
            </text>
            <text x="363" y="352" textAnchor="middle" fill={c.violet} fontSize="8.2" fontFamily="JetBrains Mono">
              Acuan Lab PP 22/2021 Lamp. XI–XII (Ni ≤ 3,5; Cr⁶⁺, Cu, Pb)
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
