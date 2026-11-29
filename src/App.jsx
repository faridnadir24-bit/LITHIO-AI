import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BatteryCharging,
  CheckCircle2,
  Cpu,
  Download,
  Factory,
  Flame,
  FlaskConical,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  Zap,
} from 'lucide-react';
import DigitalTwinPID from './components/DigitalTwinPID';
import { FickCurveChart, SensorTrendChart } from './components/FickCharts';
import { ComplianceEconomicsView, KineticsLabView } from './components/AnalyticsViews';
import {
  computeLithioMetrics,
  FEEDSTOCK_PROFILES,
  generateInitialHistory,
} from './utils/fickModel';

function nowTimeStr() {
  return new Date().toLocaleTimeString('id-ID', { hour12: false });
}

export default function App() {
  const [activeTab, setActiveTab] = useState('scada');
  const [chemistry, setChemistry] = useState('NMC');
  const [tempC, setTempC] = useState(80);
  const [waterWtPct, setWaterWtPct] = useState(45);
  const [pulpDensityGL, setPulpDensityGL] = useState(100);
  const [elapsedMin, setElapsedMin] = useState(110);
  const [batchCount, setBatchCount] = useState(1);
  const [aiAuto, setAiAuto] = useState(true);
  const [running, setRunning] = useState(true);
  const [anomalyMode, setAnomalyMode] = useState('NORMAL');
  const [alarmFilter, setAlarmFilter] = useState('ALL');
  const [history, setHistory] = useState(() =>
    generateInitialHistory({ tempC: 80, waterWtPct: 45, pulpDensityGL: 100, chemistry: 'NMC' })
  );
  const [alarms, setAlarms] = useState([
    {
      time: nowTimeStr(),
      level: 'info',
      msg: 'Inference Engine aktif: model stacking XGBoost (R² = 94,9%) & Hukum Difusi Fick online.',
    },
    {
      time: nowTimeStr(),
      level: 'info',
      msg: 'DES Kolin Klorida–Asam Sitrat (2:1) + 45 wt% air siap melindi umpan NMC-811.',
    },
  ]);

  const metrics = useMemo(
    () =>
      computeLithioMetrics({
        tempC,
        waterWtPct,
        pulpDensityGL,
        elapsedMin,
        chemistry,
        anomalyMode,
      }),
    [tempC, waterWtPct, pulpDensityGL, elapsedMin, chemistry, anomalyMode]
  );

  const pushAlarm = (level, msg) => {
    setAlarms((prev) => [{ time: nowTimeStr(), level, msg }, ...prev.slice(0, 19)]);
  };

  // Simulation tick loop + AI closed-loop thermal & auto-purge optimizer
  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => {
      setElapsedMin((prev) => {
        if (prev >= 420) {
          if (aiAuto && anomalyMode === 'NORMAL') {
            setBatchCount((b) => b + 1);
            setAlarms((a) => [
              {
                time: nowTimeStr(),
                level: 'info',
                msg: 'Auto-Purge AI: DES mencapai titik jenuh → pelarut disirkulasi ke presipitasi & siklus baru dimulai.',
              },
              ...a.slice(0, 19),
            ]);
          }
          return 60;
        }
        return prev + 8;
      });
      if (aiAuto && anomalyMode === 'NORMAL') {
        setTempC((t) => (Math.abs(t - 82) > 0.8 ? Number((t + (82 - t) * 0.25).toFixed(1)) : 82));
      }
    }, 1500);
    return () => clearInterval(timer);
  }, [running, aiAuto, anomalyMode]);

  // Append full historical metric snapshots for charts & CSV export
  useEffect(() => {
    setHistory((prev) => {
      // Avoid jagged wrap-around lines when cycle resets from 420 -> 25
      const base = prev.length > 0 && elapsedMin < prev[prev.length - 1].t ? [] : prev.slice(-29);
      return [
        ...base,
        {
          t: elapsedMin,
          conc: metrics.dissolvedConc,
          flux: metrics.fickFlux,
          ec: metrics.reactorEc,
          temp: tempC,
          ph: metrics.reactorPh,
          viscosity: metrics.viscosityMpas,
          diffCoeff: metrics.diffCoeff,
          saturationPct: metrics.saturationPct,
          liRecovery: metrics.liRecovery,
          coRecovery: metrics.coRecovery,
          interlock: metrics.interlockTriggered ? 'TRIP' : 'AMAN',
        },
      ];
    });
  }, [
    elapsedMin,
    metrics.dissolvedConc,
    metrics.fickFlux,
    metrics.reactorEc,
    metrics.reactorPh,
    metrics.viscosityMpas,
    metrics.diffCoeff,
    metrics.saturationPct,
    metrics.liRecovery,
    metrics.coRecovery,
    metrics.interlockTriggered,
    tempC,
  ]);

  const triggerScenario = (mode) => {
    setAnomalyMode(mode);
    if (mode === 'NORMAL') {
      setAiAuto(true);
      setTempC(82);
      setWaterWtPct(45);
      pushAlarm('info', 'Mode operasi NORMAL dipulihkan. Katup XV-201 kembali TERBUKA aman.');
    } else if (mode === 'SATURATION') {
      setElapsedMin(380);
      pushAlarm('warn', 'Peringatan AI: gradien dC/dx mendekati nol (jenuh ≥93%). Siapkan injeksi DES segar!');
    } else if (mode === 'THERMAL_DRIFT') {
      setAiAuto(false);
      setTempC(95);
      pushAlarm('warn', 'Anomali Suhu (>92 °C): risiko degradasi pelarut DES & penguapan air terdeteksi.');
    } else if (mode === 'EFFLUENT_SPIKE') {
      pushAlarm('crit', 'INTERLOCK TRIP PP 22/2021! pH/EC buangan keluar batas aman → Katup XV-201 TERTUTUP otomatis.');
    }
  };

  const applyPreset = (preset) => {
    setAnomalyMode('NORMAL');
    if (preset === 'OPTIMAL') {
      setAiAuto(true);
      setTempC(82);
      setWaterWtPct(45);
      setPulpDensityGL(100);
      pushAlarm('info', 'Preset AI Optimal diterapkan (82 °C, 45 wt% air, densitas pulp 100 g/L).');
    } else if (preset === 'HIGH_MOBILITY') {
      setAiAuto(false);
      setTempC(88);
      setWaterWtPct(50);
      setPulpDensityGL(125);
      pushAlarm('info', 'Preset Mobilitas Difusi Tinggi aktif (88 °C, 50 wt% air, 125 g/L).');
    }
  };

  const handleReset = () => {
    setAnomalyMode('NORMAL');
    setTempC(80);
    setWaterWtPct(45);
    setPulpDensityGL(100);
    setElapsedMin(110);
    setBatchCount(1);
    setAiAuto(true);
    setHistory(generateInitialHistory({ tempC: 80, waterWtPct: 45, pulpDensityGL: 100, chemistry }));
    pushAlarm('info', `Siklus reaktor di-reset: umpan ${FEEDSTOCK_PROFILES[chemistry].label} & DES segar dimuat.`);
  };

  const handleExportCsv = () => {
    const header =
      'waktu_menit,suhu_C,kadar_air_pct,viskositas_mPas,koef_difusi_e10,fluks_Fick,kejenuhan_pct,recovery_Li_pct,recovery_Co_pct,status_interlock\n';
    const rows = history
      .map(
        (h) =>
          `${h.t},${h.temp},${waterWtPct},${h.viscosity},${h.diffCoeff},${h.flux},${h.saturationPct},${h.liRecovery},${h.coRecovery},${h.interlock}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lithio_ai_audit_${chemistry.toLowerCase()}_batch${batchCount}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushAlarm('info', `Audit telemetri (${history.length} titik sampel historis) diekspor ke CSV.`);
  };

  const statusPillClass =
    metrics.status === 'INTERLOCK TRIP'
      ? 'pill pill-rose'
      : metrics.status === 'PERINGATAN'
      ? 'pill pill-amber'
      : 'pill pill-emerald';

  const rangeStyle = (val, min, max, color) => ({
    '--pct': `${((val - min) / (max - min)) * 100}%`,
    '--range-color': color,
  });

  const filteredAlarms = alarms.filter((a) => {
    if (alarmFilter === 'ALL') return true;
    if (alarmFilter === 'CRIT') return a.level === 'crit';
    if (alarmFilter === 'WARN') return a.level === 'warn';
    return true;
  });

  const kpiCards = [
    {
      label: 'Fluks Difusi Fick (J)',
      value: `${metrics.fickFlux}`,
      unit: 'mmol/m²·s',
      sub: `J = −D(dC/dx) | dC/dx = ${metrics.concGradient} g/L·mm`,
      color: '#38bdf8',
      pct: Math.min(100, (metrics.fickFlux / 45) * 100),
      icon: <Activity size={15} color="#38bdf8" />,
    },
    {
      label: 'Viskositas DES & Difusi (D)',
      value: `${metrics.viscosityMpas}`,
      unit: 'mPa·s',
      sub: `D = ${metrics.diffCoeff}×10⁻¹⁰ m²/s @ ${tempC.toFixed(1)} °C`,
      color: tempC > 92 ? '#fb7185' : '#fbbf24',
      pct: Math.max(12, 100 - metrics.viscosityMpas * 1.4),
      icon: <Flame size={15} color="#f59e0b" />,
    },
    {
      label: 'Prediksi Pemulihan Logam (AI)',
      value: `Li ${metrics.liRecovery}%`,
      unit: '',
      sub:
        chemistry === 'LFP'
          ? 'Pemulihan selektif LFP (bebas Co/Ni)'
          : `Co ${metrics.coRecovery}% | Mn ${metrics.mnRecovery}% | Ni ${metrics.niRecovery}%`,
      color: '#34d399',
      pct: metrics.liRecovery,
      icon: <Zap size={15} color="#10b981" />,
    },
    {
      label: 'Kejenuhan Pelarut DES',
      value: `${metrics.saturationPct}%`,
      unit: '',
      sub: `Estimasi jenuh dalam ${Math.floor(metrics.timeToSaturationMin / 60)}j ${metrics.timeToSaturationMin % 60}m`,
      color: metrics.saturationPct >= 88 ? '#fbbf24' : '#c4b5fd',
      pct: metrics.saturationPct,
      icon: <Gauge size={15} color="#a78bfa" />,
    },
    {
      label: 'Interlock PP No. 22/2021',
      value: metrics.interlockTriggered ? 'TERTUTUP' : 'TERBUKA',
      unit: '',
      sub: `pH Out: ${metrics.effluentPh} | EC Out: ${metrics.effluentEc} mS/cm`,
      color: metrics.interlockTriggered ? '#fb7185' : '#34d399',
      pct: metrics.interlockTriggered ? 100 : 100,
      icon: metrics.interlockTriggered ? (
        <AlertTriangle size={15} color="#f43f5e" />
      ) : (
        <CheckCircle2 size={15} color="#10b981" />
      ),
    },
  ];

  return (
    <div className="scada-shell">
      {/* TOP BAR */}
      <header className="topbar">
        <div className="brand-wrap">
          <div className="brand-badge">
            <BatteryCharging size={22} color="#38bdf8" />
          </div>
          <div>
            <div className="brand-title display-font">
              <span>LITHIO-AI</span>
              <span className="brand-chip">DIGITAL TWIN &amp; SCADA</span>
            </div>
            <div className="brand-sub">
              Closed-Loop DES Hydrometallurgy • Hukum Difusi Fick • Prediksi XGBoost (R² = 94,9%) • PP No. 22/2021
            </div>
          </div>
        </div>

        <div className="topbar-actions">
          <select
            className="select-input"
            value={chemistry}
            onChange={(e) => {
              const nextChem = e.target.value;
              setChemistry(nextChem);
              setHistory(generateInitialHistory({ tempC, waterWtPct, pulpDensityGL, chemistry: nextChem }));
              pushAlarm('info', `Profil umpan diubah ke ${FEEDSTOCK_PROFILES[nextChem].label}.`);
            }}
          >
            <option value="NMC">Umpan: NMC-811 Black Mass</option>
            <option value="LFP">Umpan: LFP Cathode Powder</option>
            <option value="MIXED">Umpan: Mixed NMC + LFP</option>
          </select>

          <button
            className={`btn ${aiAuto ? 'btn-active-emerald' : ''}`}
            onClick={() => {
              const next = !aiAuto;
              setAiAuto(next);
              pushAlarm('info', next ? 'Kendali Auto-Optimizer AI diaktifkan.' : 'Dialihkan ke kendali manual operator.');
            }}
          >
            <Cpu size={15} />
            {aiAuto ? 'AI Auto: ON' : 'AI Auto: OFF'}
          </button>

          <button className="btn" onClick={() => setRunning((r) => !r)}>
            {running ? <Pause size={15} /> : <Play size={15} />}
            {running ? 'Jeda Simulasi' : 'Lanjut'}
          </button>

          <span className={statusPillClass}>
            {metrics.interlockTriggered ? <ShieldAlert size={14} /> : <ShieldCheck size={14} />}
            {metrics.status}
          </span>
        </div>
      </header>

      {/* SUB-NAVIGATION TABS */}
      <nav className="nav-bar">
        <div className="tab-group">
          <button
            className={`tab-btn ${activeTab === 'scada' ? 'active' : ''}`}
            onClick={() => setActiveTab('scada')}
          >
            <Cpu size={15} />
            SCADA &amp; Digital Twin
          </button>
          <button
            className={`tab-btn ${activeTab === 'kinetics' ? 'active' : ''}`}
            onClick={() => setActiveTab('kinetics')}
          >
            <FlaskConical size={15} />
            Lab Kinetika Fick &amp; AI
          </button>
          <button
            className={`tab-btn ${activeTab === 'compliance' ? 'active' : ''}`}
            onClick={() => setActiveTab('compliance')}
          >
            <Factory size={15} />
            PP 22/2021 &amp; Ekonomi Sirkular
          </button>
        </div>

        <div className="telemetry-meta mono">
          <span className="meta-chip">
            <span className={`dot ${running ? 'dot-green live-beacon' : 'dot-amber'}`} />
            {running ? 'LIVE TELEMETRY' : 'SIMULASI DIJEDA'}
          </span>
          <span className="meta-chip">Siklus #{batchCount} • t = {elapsedMin} m</span>
          <span className="meta-chip" style={{ color: '#34d399' }}>−39% GWP</span>
        </div>
      </nav>

      {/* ACTIVE SAFETY ANNUNCIATOR BANNER */}
      {metrics.status !== 'OPTIMAL' && (
        <div className={`annunciator ${metrics.interlockTriggered ? 'annunciator-crit' : 'annunciator-warn'}`}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertTriangle size={18} color={metrics.interlockTriggered ? '#fb7185' : '#fbbf24'} />
            <div>
              <strong>
                {metrics.interlockTriggered
                  ? 'SAFETY INTERLOCK TRIP (PP No. 22/2021): '
                  : 'PERINGATAN OPERASI REAKTOR: '}
              </strong>
              <span>
                {metrics.interlockTriggered
                  ? `pH keluaran (${metrics.effluentPh}) / EC (${metrics.effluentEc} mS/cm) keluar batas aman — katup XV-201 TERTUTUP dan dialihkan ke Tangki Retensi.`
                  : tempC > 92
                  ? `Suhu jaket (${tempC.toFixed(1)} °C) melampaui ambang degradasi DES 92 °C.`
                  : `Kejenuhan pelarut DES mencapai ${metrics.saturationPct}% (dC/dx melambat) — bersiap untuk siklus regenerasi.`}
              </span>
            </div>
          </div>
          <button className="btn btn-sm btn-active-emerald" onClick={() => triggerScenario('NORMAL')}>
            Pulihkan Operasi Normal
          </button>
        </div>
      )}

      {/* KPI GRID */}
      <section className="kpi-grid">
        {kpiCards.map((card) => (
          <div className="kpi-card" style={{ '--accent': card.color }} key={card.label}>
            <div className="kpi-label">
              <span>{card.label}</span>
              {card.icon}
            </div>
            <div className="kpi-value mono" style={{ color: card.color }}>
              {card.value}{' '}
              {card.unit && <span style={{ fontSize: '0.78rem', fontWeight: 500 }}>{card.unit}</span>}
            </div>
            <div className="kpi-sub">{card.sub}</div>
            <div className="kpi-meter">
              <div
                className="kpi-meter-fill"
                style={{ width: `${Math.max(4, Math.min(100, card.pct))}%`, background: card.color }}
              />
            </div>
          </div>
        ))}
      </section>

      {/* ACTIVE VIEW CONTENT */}
      {activeTab === 'scada' && (
        <>
          <section className="main-grid">
            <div className="panel">
              <div className="panel-header">
                <div className="panel-title">
                  <Cpu size={17} color="#38bdf8" />
                  <span>Digital Twin P&amp;ID Reaktor Hidrometalurgi (ISA-5.1)</span>
                </div>
                <span className="panel-badge mono">Klik unit P&amp;ID untuk inspeksi sensor</span>
              </div>
              <DigitalTwinPID
                tempC={tempC}
                waterWtPct={waterWtPct}
                pulpDensityGL={pulpDensityGL}
                metrics={metrics}
                chemistry={chemistry}
                aiAuto={aiAuto}
                running={running}
                batchCount={batchCount}
              />
            </div>

            <div className="panel">
              <div className="panel-header">
                <div className="panel-title">
                  <Sliders size={17} color="#fbbf24" />
                  <span>Parameter Operasi &amp; Uji Anomali</span>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="btn btn-sm" onClick={() => applyPreset('OPTIMAL')}>
                    <Sparkles size={12} color="#34d399" /> Optimal AI
                  </button>
                  <button className="btn btn-sm" onClick={() => applyPreset('HIGH_MOBILITY')}>
                    Difusi Cepat
                  </button>
                </div>
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <span>Suhu Jaket Pemanas</span>
                  <strong className="mono" style={{ color: tempC > 92 ? '#fb7185' : '#fbbf24' }}>
                    {tempC.toFixed(1)} °C
                  </strong>
                </div>
                <input
                  className="scada-range"
                  type="range"
                  min="40"
                  max="98"
                  step="0.5"
                  value={tempC}
                  style={rangeStyle(tempC, 40, 98, tempC > 92 ? '#f43f5e' : '#f59e0b')}
                  onChange={(e) => {
                    setAiAuto(false);
                    setTempC(Number(e.target.value));
                  }}
                />
                <div className="slider-target mono">
                  <span>40 °C</span>
                  <span style={{ color: '#34d399' }}>Optimal DES: 70–90 °C</span>
                  <span>98 °C</span>
                </div>
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <span>Fraksi Air pada DES ChCl–Sitrat</span>
                  <strong className="mono" style={{ color: '#38bdf8' }}>{waterWtPct} wt%</strong>
                </div>
                <input
                  className="scada-range"
                  type="range"
                  min="15"
                  max="60"
                  step="1"
                  value={waterWtPct}
                  style={rangeStyle(waterWtPct, 15, 60, '#38bdf8')}
                  onChange={(e) => setWaterWtPct(Number(e.target.value))}
                />
                <div className="slider-target mono">
                  <span>15 wt% (kental)</span>
                  <span style={{ color: '#38bdf8' }}>Target: 35–50 wt%</span>
                  <span>60 wt%</span>
                </div>
              </div>

              <div className="slider-row">
                <div className="slider-head">
                  <span>Densitas Pulp Black Mass</span>
                  <strong className="mono" style={{ color: '#c4b5fd' }}>{pulpDensityGL} g/L</strong>
                </div>
                <input
                  className="scada-range"
                  type="range"
                  min="50"
                  max="160"
                  step="5"
                  value={pulpDensityGL}
                  style={rangeStyle(pulpDensityGL, 50, 160, '#a78bfa')}
                  onChange={(e) => setPulpDensityGL(Number(e.target.value))}
                />
                <div className="slider-target mono">
                  <span>50 g/L</span>
                  <span>Target: 90–120 g/L</span>
                  <span>160 g/L</span>
                </div>
              </div>

              <div style={{ marginTop: 12, marginBottom: 8, fontSize: '0.71rem', color: '#94a3b8', fontWeight: 700, letterSpacing: '0.04em' }}>
                SIMULASI PENGUJIAN ANOMALI &amp; AUDIT:
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                <button
                  className={`btn btn-sm ${anomalyMode === 'NORMAL' ? 'btn-active-emerald' : ''}`}
                  onClick={() => triggerScenario('NORMAL')}
                >
                  Normal
                </button>
                <button
                  className={`btn btn-sm ${anomalyMode === 'SATURATION' ? 'btn-warning' : ''}`}
                  onClick={() => triggerScenario('SATURATION')}
                >
                  Pelarut Jenuh
                </button>
                <button
                  className={`btn btn-sm ${anomalyMode === 'THERMAL_DRIFT' ? 'btn-warning' : ''}`}
                  onClick={() => triggerScenario('THERMAL_DRIFT')}
                >
                  Thermal Drift (&gt;94 °C)
                </button>
                <button
                  className={`btn btn-sm btn-danger`}
                  onClick={() => triggerScenario('EFFLUENT_SPIKE')}
                >
                  Trip Interlock PP 22/2021
                </button>
                <button className="btn btn-sm" onClick={handleReset}>
                  <RotateCcw size={13} /> Reset
                </button>
                <button className="btn btn-sm btn-primary" onClick={handleExportCsv}>
                  <Download size={13} /> Ekspor CSV
                </button>
              </div>

              <div className="sensor-grid" style={{ marginTop: 12 }}>
                <div className="sensor-box">
                  <div className="sensor-name">
                    <span>AIT-101 pH Reaktor</span>
                    <span className="mono" style={{ color: '#64748b' }}>INLINE</span>
                  </div>
                  <div className="sensor-val mono" style={{ color: '#38bdf8' }}>{metrics.reactorPh}</div>
                </div>
                <div className="sensor-box">
                  <div className="sensor-name">
                    <span>AIT-101 EC Reaktor</span>
                    <span className="mono" style={{ color: '#64748b' }}>PTFE</span>
                  </div>
                  <div className="sensor-val mono" style={{ color: '#a78bfa' }}>{metrics.reactorEc} mS/cm</div>
                </div>
                <div className="sensor-box">
                  <div className="sensor-name">
                    <span>AIT-101 ORP Reaktor</span>
                    <span className="mono" style={{ color: '#64748b' }}>REDOX</span>
                  </div>
                  <div className="sensor-val mono" style={{ color: '#fbbf24' }}>{metrics.reactorOrp} mV</div>
                </div>
                <div className="sensor-box">
                  <div className="sensor-name">
                    <span>FIT-201 Aliran Keluar</span>
                    <span className="mono" style={{ color: '#64748b' }}>LOOP</span>
                  </div>
                  <div className="sensor-val mono" style={{ color: metrics.interlockTriggered ? '#fb7185' : '#34d399' }}>
                    {metrics.effluentFlow} L/jam
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="two-col">
            <div className="panel">
              <div className="panel-header">
                <div className="panel-title">
                  <Activity size={16} color="#38bdf8" />
                  <span>Kurva Kinetika Hukum Fick &amp; Prediksi Titik Jenuh AI</span>
                </div>
                <span className="panel-badge mono">Hover untuk inspeksi titik</span>
              </div>
              <FickCurveChart history={history} cSat={metrics.cSat} />
            </div>

            <div className="panel">
              <div className="panel-header">
                <div className="panel-title">
                  <Gauge size={16} color="#a78bfa" />
                  <span>Tren Sensor Inline Waktu Nyata (Song et al., 2025)</span>
                </div>
                <span className="panel-badge mono">{history.length} sampel aktif</span>
              </div>
              <SensorTrendChart history={history} />
            </div>
          </section>

          <section className="two-col">
            <div className="panel">
              <div className="panel-header">
                <div className="panel-title">
                  <CheckCircle2 size={16} color="#10b981" />
                  <span>Status Bus Instrumentasi Lapangan (PTFE-Protected)</span>
                </div>
                <span className="panel-badge mono">Modbus/OPC-UA Ready</span>
              </div>
              <div className="bus-grid">
                {[
                  { id: 'TIT-101', desc: 'Sensor Suhu DES', ok: tempC <= 92 },
                  { id: 'AIT-101A', desc: 'pH Probe (Borosilikat)', ok: true },
                  { id: 'AIT-101B', desc: 'EC Probe (PTFE)', ok: true },
                  { id: 'AIT-101C', desc: 'ORP Redox Sensor', ok: true },
                  { id: 'AIT-202', desc: 'Monitor Effluent PP 22/21', ok: !metrics.interlockTriggered },
                  { id: 'XV-201', desc: 'Katup Solenoid Fail-Safe', ok: !metrics.interlockTriggered },
                ].map((item) => (
                  <div className="bus-item" key={item.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong className="mono">{item.id}</strong>
                      <span className={`dot ${item.ok ? 'dot-green' : 'dot-red'}`} />
                    </div>
                    <div style={{ color: '#94a3b8', marginTop: 4 }}>{item.desc}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="panel">
              <div className="panel-header">
                <div className="panel-title">
                  <AlertTriangle size={16} color="#fbbf24" />
                  <span>Alarm &amp; Event Historian (ISA-18.2)</span>
                </div>
                <div style={{ display: 'flex', gap: 5 }}>
                  {[
                    { key: 'ALL', label: 'Semua' },
                    { key: 'WARN', label: 'Peringatan' },
                    { key: 'CRIT', label: 'Kritis' },
                  ].map((f) => (
                    <button
                      key={f.key}
                      className={`btn btn-sm ${alarmFilter === f.key ? 'btn-primary' : ''}`}
                      onClick={() => setAlarmFilter(f.key)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="alarm-list">
                {filteredAlarms.length === 0 ? (
                  <div className="alarm-item" style={{ color: '#64748b' }}>
                    Tidak ada log alarm untuk filter ini.
                  </div>
                ) : (
                  filteredAlarms.map((a, idx) => (
                    <div
                      key={idx}
                      className={`alarm-item ${a.level === 'warn' ? 'warn' : a.level === 'crit' ? 'crit' : ''}`}
                    >
                      <span className="mono" style={{ color: '#94a3b8', marginRight: 8 }}>
                        [{a.time}]
                      </span>
                      <span>{a.msg}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </>
      )}

      {activeTab === 'kinetics' && (
        <KineticsLabView
          tempC={tempC}
          waterWtPct={waterWtPct}
          pulpDensityGL={pulpDensityGL}
          elapsedMin={elapsedMin}
          chemistry={chemistry}
          metrics={metrics}
        />
      )}

      {activeTab === 'compliance' && (
        <ComplianceEconomicsView
          metrics={metrics}
          chemistry={chemistry}
          tempC={tempC}
          triggerScenario={triggerScenario}
        />
      )}
    </div>
  );
}
