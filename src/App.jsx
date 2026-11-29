import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BatteryCharging,
  CheckCircle2,
  Cpu,
  Download,
  Flame,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Zap,
} from 'lucide-react';
import DigitalTwinPID from './components/DigitalTwinPID';
import { FickCurveChart, SensorTrendChart } from './components/FickCharts';
import { computeLithioMetrics, FEEDSTOCK_PROFILES } from './utils/fickModel';

function nowTimeStr() {
  return new Date().toLocaleTimeString('id-ID', { hour12: false });
}

export default function App() {
  const [chemistry, setChemistry] = useState('NMC');
  const [tempC, setTempC] = useState(80);
  const [waterWtPct, setWaterWtPct] = useState(45);
  const [pulpDensityGL, setPulpDensityGL] = useState(100);
  const [elapsedMin, setElapsedMin] = useState(110);
  const [aiAuto, setAiAuto] = useState(true);
  const [running, setRunning] = useState(true);
  const [anomalyMode, setAnomalyMode] = useState('NORMAL');
  const [history, setHistory] = useState([]);
  const [alarms, setAlarms] = useState([
    {
      time: nowTimeStr(),
      level: 'info',
      msg: 'Inference Engine aktif: model stacking XGBoost (R² = 94,9%) & Hukum Difusi Fick online.',
    },
    {
      time: nowTimeStr(),
      level: 'info',
      msg: 'DES Kolin Klorida–Asam Sitrat (2:1) + 45% air siap melindi black mass.',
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

  // Simulation tick loop
  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => {
      setElapsedMin((prev) => {
        const next = prev >= 420 ? 30 : prev + 8;
        return next;
      });
      if (aiAuto && anomalyMode === 'NORMAL') {
        setTempC((t) => (Math.abs(t - 82) > 1 ? Number((t + (82 - t) * 0.25).toFixed(1)) : 82));
      }
    }, 1500);
    return () => clearInterval(timer);
  }, [running, aiAuto, anomalyMode]);

  // Append telemetry points
  useEffect(() => {
    setHistory((prev) => [
      ...prev.slice(-28),
      {
        t: elapsedMin,
        conc: metrics.dissolvedConc,
        flux: metrics.fickFlux,
        ec: metrics.reactorEc,
        temp: tempC,
        ph: metrics.reactorPh,
      },
    ]);
  }, [elapsedMin, metrics.dissolvedConc, metrics.fickFlux, metrics.reactorEc, metrics.reactorPh, tempC]);

  const pushAlarm = (level, msg) => {
    setAlarms((prev) => [{ time: nowTimeStr(), level, msg }, ...prev.slice(0, 14)]);
  };

  const triggerScenario = (mode) => {
    setAnomalyMode(mode);
    if (mode === 'NORMAL') {
      setTempC(82);
      setWaterWtPct(45);
      pushAlarm('info', 'Mode operasi NORMAL dipulihkan. Katup XV-201 kembali TERBUKA aman.');
    } else if (mode === 'SATURATION') {
      setElapsedMin(380);
      pushAlarm('warn', 'Peringatan AI: gradien dC/dx mendekati nol (jenuh >93%). Siapkan injeksi DES segar!');
    } else if (mode === 'THERMAL_DRIFT') {
      setAiAuto(false);
      setTempC(95);
      pushAlarm('warn', 'Anomali Suhu (>92 °C): risiko degradasi pelarut DES & penguapan air terdeteksi.');
    } else if (mode === 'EFFLUENT_SPIKE') {
      pushAlarm('crit', 'INTERLOCK TRIP PP 22/2021! pH/EC buangan keluar batas aman → Katup XV-201 TERTUTUP otomatis.');
    }
  };

  const handleReset = () => {
    setAnomalyMode('NORMAL');
    setTempC(80);
    setWaterWtPct(45);
    setPulpDensityGL(100);
    setElapsedMin(40);
    setAiAuto(true);
    setHistory([]);
    pushAlarm('info', 'Siklus reaktor di-reset: umpan black mass baru & DES segar dimuat.');
  };

  const handleExportCsv = () => {
    const header = 'waktu_menit,suhu_C,kadar_air_pct,viskositas_mPas,koef_difusi_e10,fluks_Fick,kejenuhan_pct,recovery_Li_pct,status_interlock\n';
    const rows = history
      .map(
        (h) =>
          `${h.t},${h.temp},${waterWtPct},${metrics.viscosityMpas},${metrics.diffCoeff},${h.flux},${metrics.saturationPct},${metrics.liRecovery},${metrics.interlockTriggered ? 'TRIP' : 'AMAN'}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lithio_ai_audit_${chemistry.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushAlarm('info', `Audit telemetri (${history.length} titik sampel) diekspor ke CSV.`);
  };

  const statusPillClass =
    metrics.status === 'INTERLOCK TRIP'
      ? 'pill pill-rose'
      : metrics.status === 'PERINGATAN'
      ? 'pill pill-amber'
      : 'pill pill-emerald';

  return (
    <div className="scada-shell">
      {/* TOP BAR */}
      <header className="topbar">
        <div>
          <div className="brand-title">
            <BatteryCharging size={22} color="#38bdf8" />
            <span>LITHIO-AI // DIGITAL TWIN &amp; SCADA CONTROL</span>
          </div>
          <div className="brand-sub">
            Closed-Loop DES Hydrometallurgy • Hukum Difusi Fick • Prediksi XGBoost (R² = 94,9%) • PP No. 22/2021
          </div>
        </div>

        <div className="topbar-actions">
          <select
            className="select-input"
            value={chemistry}
            onChange={(e) => {
              setChemistry(e.target.value);
              pushAlarm('info', `Profil umpan diubah ke ${FEEDSTOCK_PROFILES[e.target.value].label}.`);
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
            {running ? 'Jeda Simulasi' : 'Lanjut Simulasi'}
          </button>

          <span className={statusPillClass}>
            {metrics.interlockTriggered ? <ShieldAlert size={14} /> : <ShieldCheck size={14} />}
            {metrics.status}
          </span>
        </div>
      </header>

      {/* KPI GRID */}
      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">
            <span>Fluks Difusi Fick (J)</span>
            <Activity size={15} color="#38bdf8" />
          </div>
          <div className="kpi-value mono" style={{ color: '#38bdf8' }}>
            {metrics.fickFlux} <span style={{ fontSize: '0.8rem', fontWeight: 500 }}>mmol/m²·s</span>
          </div>
          <div className="kpi-sub">
            J = −D(dC/dx) | dC/dx = {metrics.concGradient} g/L·mm
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>Viskositas DES &amp; Difusi (D)</span>
            <Flame size={15} color="#f59e0b" />
          </div>
          <div className="kpi-value mono" style={{ color: '#fbbf24' }}>
            {metrics.viscosityMpas} <span style={{ fontSize: '0.8rem', fontWeight: 500 }}>mPa·s</span>
          </div>
          <div className="kpi-sub">
            D = {metrics.diffCoeff}×10⁻¹⁰ m²/s pada {tempC.toFixed(0)} °C
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>Prediksi Pemulihan Logam (AI)</span>
            <Zap size={15} color="#10b981" />
          </div>
          <div className="kpi-value mono" style={{ color: '#34d399' }}>
            Li {metrics.liRecovery}%
          </div>
          <div className="kpi-sub">
            {chemistry === 'LFP'
              ? 'Pemulihan selektif LFP (bebas Co/Ni)'
              : `Co ${metrics.coRecovery}% | Mn ${metrics.mnRecovery}% | Ni ${metrics.niRecovery}%`}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>Kejenuhan Pelarut DES</span>
            <Gauge size={15} color="#a78bfa" />
          </div>
          <div className="kpi-value mono" style={{ color: metrics.saturationPct >= 88 ? '#fbbf24' : '#c4b5fd' }}>
            {metrics.saturationPct}%
          </div>
          <div className="kpi-sub">
            Estimasi jenuh dalam {Math.floor(metrics.timeToSaturationMin / 60)}j {metrics.timeToSaturationMin % 60}m
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>Interlock PP No. 22/2021</span>
            {metrics.interlockTriggered ? <AlertTriangle size={15} color="#f43f5e" /> : <CheckCircle2 size={15} color="#10b981" />}
          </div>
          <div className="kpi-value mono" style={{ color: metrics.interlockTriggered ? '#fb7185' : '#34d399' }}>
            {metrics.interlockTriggered ? 'TERTUTUP' : 'TERBUKA'}
          </div>
          <div className="kpi-sub">
            pH Out: {metrics.effluentPh} | EC Out: {metrics.effluentEc} mS/cm
          </div>
        </div>
      </section>

      {/* MAIN GRID: DIGITAL TWIN P&ID + OPERATING CONTROLS */}
      <section className="main-grid">
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">
              <Cpu size={17} color="#38bdf8" />
              <span>Digital Twin P&amp;ID Reaktor Hidrometalurgi (ISA-5.1)</span>
            </div>
            <span className="mono" style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
              Waktu Siklus: {elapsedMin} menit | −39% GWP vs Primer
            </span>
          </div>
          <DigitalTwinPID
            tempC={tempC}
            waterWtPct={waterWtPct}
            metrics={metrics}
            chemistry={chemistry}
            aiAuto={aiAuto}
          />
        </div>

        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">
              <Sliders size={17} color="#fbbf24" />
              <span>Parameter Operasi &amp; Uji Anomali</span>
            </div>
          </div>

          <div className="slider-row">
            <div className="slider-head">
              <span>Suhu Jaket Pemanas (Optimal DES: 70–90 °C)</span>
              <strong className="mono" style={{ color: tempC > 92 ? '#fb7185' : '#fbbf24' }}>
                {tempC.toFixed(1)} °C
              </strong>
            </div>
            <input
              type="range"
              min="40"
              max="98"
              step="0.5"
              value={tempC}
              onChange={(e) => {
                setAiAuto(false);
                setTempC(Number(e.target.value));
              }}
            />
          </div>

          <div className="slider-row">
            <div className="slider-head">
              <span>Fraksi Air pada DES Kolin Klorida–Sitrat (35–50%)</span>
              <strong className="mono" style={{ color: '#38bdf8' }}>{waterWtPct} wt%</strong>
            </div>
            <input
              type="range"
              min="15"
              max="60"
              step="1"
              value={waterWtPct}
              onChange={(e) => setWaterWtPct(Number(e.target.value))}
            />
          </div>

          <div className="slider-row">
            <div className="slider-head">
              <span>Densitas Pulp Black Mass</span>
              <strong className="mono" style={{ color: '#c4b5fd' }}>{pulpDensityGL} g/L</strong>
            </div>
            <input
              type="range"
              min="50"
              max="160"
              step="5"
              value={pulpDensityGL}
              onChange={(e) => setPulpDensityGL(Number(e.target.value))}
            />
          </div>

          <div style={{ marginTop: 14, marginBottom: 10, fontSize: '0.75rem', color: '#94a3b8', fontWeight: 700 }}>
            SIMULASI PENGUJIAN ANOMALI &amp; AUDIT:
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
            <button className="btn btn-active-emerald" onClick={() => triggerScenario('NORMAL')}>
              Normal
            </button>
            <button className="btn btn-warning" onClick={() => triggerScenario('SATURATION')}>
              Pelarut Jenuh
            </button>
            <button className="btn btn-warning" onClick={() => triggerScenario('THERMAL_DRIFT')}>
              Thermal Drift (&gt;94 °C)
            </button>
            <button className="btn btn-danger" onClick={() => triggerScenario('EFFLUENT_SPIKE')}>
              Trip Interlock PP 22/2021
            </button>
            <button className="btn" onClick={handleReset}>
              <RotateCcw size={14} /> Reset
            </button>
            <button className="btn btn-primary" onClick={handleExportCsv}>
              <Download size={14} /> Unduh Audit CSV
            </button>
          </div>

          <div className="sensor-grid" style={{ marginTop: 14 }}>
            <div className="sensor-box">
              <div className="sensor-name">AIT-101 pH Reaktor</div>
              <div className="sensor-val mono" style={{ color: '#38bdf8' }}>{metrics.reactorPh}</div>
            </div>
            <div className="sensor-box">
              <div className="sensor-name">AIT-101 EC Reaktor</div>
              <div className="sensor-val mono" style={{ color: '#a78bfa' }}>{metrics.reactorEc} mS/cm</div>
            </div>
            <div className="sensor-box">
              <div className="sensor-name">AIT-101 ORP Reaktor</div>
              <div className="sensor-val mono" style={{ color: '#fbbf24' }}>{metrics.reactorOrp} mV</div>
            </div>
            <div className="sensor-box">
              <div className="sensor-name">FIT-201 Aliran Keluar</div>
              <div className="sensor-val mono" style={{ color: metrics.interlockTriggered ? '#fb7185' : '#34d399' }}>
                {metrics.effluentFlow} L/jam
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CHARTS SECTION */}
      <section className="two-col">
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">
              <Activity size={16} color="#38bdf8" />
              <span>Kurva Kinetika Hukum Fick &amp; Prediksi Titik Jenuh AI</span>
            </div>
          </div>
          <FickCurveChart history={history} cSat={metrics.cSat} />
        </div>

        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">
              <Gauge size={16} color="#a78bfa" />
              <span>Tren Sensor Inline Waktu Nyata (Song et al., 2025)</span>
            </div>
          </div>
          <SensorTrendChart history={history} />
        </div>
      </section>

      {/* BOTTOM SECTION: FIELD BUS + ALARM HISTORIAN */}
      <section className="two-col">
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">
              <CheckCircle2 size={16} color="#10b981" />
              <span>Status Bus Instrumentasi Lapangan (PTFE-Protected)</span>
            </div>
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
          </div>
          <div className="alarm-list">
            {alarms.map((a, idx) => (
              <div key={idx} className={`alarm-item ${a.level === 'warn' ? 'warn' : a.level === 'crit' ? 'crit' : ''}`}>
                <span className="mono" style={{ color: '#94a3b8', marginRight: 8 }}>
                  [{a.time}]
                </span>
                <span>{a.msg}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
