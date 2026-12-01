import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BatteryCharging,
  Bot,
  CheckCircle2,
  Cpu,
  Download,
  Droplets,
  Factory,
  Flame,
  FlaskConical,
  Gauge,
  Palette,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import DigitalTwinPID from './components/DigitalTwinPID';
import { FickCurveChart, MiniSparkline, SensorTrendChart } from './components/FickCharts';
import { ComplianceEconomicsView, KineticsLabView } from './components/AnalyticsViews';
import { ForecastView } from './components/ForecastView';
import {
  computeLithioMetrics,
  FEEDSTOCK_PROFILES,
  fmtId,
  generateInitialHistory,
} from './utils/fickModel';
import { getTheme, THEMES } from './utils/themes';

function nowTimeStr() {
  return new Date().toLocaleTimeString('id-ID', { hour12: false });
}

function getStoredTheme() {
  try {
    const saved = localStorage.getItem('lithio_theme');
    return saved && THEMES[saved] ? saved : 'obsidian';
  } catch {
    return 'obsidian';
  }
}

export default function App() {
  const [themeId, setThemeId] = useState(getStoredTheme);
  const theme = useMemo(() => getTheme(themeId), [themeId]);

  const [activeTab, setActiveTab] = useState('scada');
  const [chemistry, setChemistry] = useState('NMC');
  const [tempC, setTempC] = useState(82.0);
  const [waterWtPct, setWaterWtPct] = useState(45);
  const [pulpDensityGL, setPulpDensityGL] = useState(100);
  const [elapsedMin, setElapsedMin] = useState(168);
  const [phaseTick, setPhaseTick] = useState(16);
  const [batchCount, setBatchCount] = useState(1);
  const [speedMultiplier, setSpeedMultiplier] = useState(2);
  const [aiAuto, setAiAuto] = useState(true);
  const [running, setRunning] = useState(true);
  const [anomalyMode, setAnomalyMode] = useState('NORMAL');
  const [alarmFilter, setAlarmFilter] = useState('ALL');
  const [justInjected, setJustInjected] = useState(false);

  const pendingInjectionRef = useRef(false);
  const injectTimerRef = useRef(null);
  const elapsedRef = useRef(elapsedMin);
  const totalMinRef = useRef(168);
  const phaseRef = useRef(phaseTick);

  useEffect(() => {
    elapsedRef.current = elapsedMin;
  }, [elapsedMin]);

  useEffect(() => {
    phaseRef.current = phaseTick;
  }, [phaseTick]);

  useEffect(() => {
    return () => {
      if (injectTimerRef.current) clearTimeout(injectTimerRef.current);
    };
  }, []);

  // Persist theme & synchronize CSS custom properties on root
  useEffect(() => {
    const root = document.documentElement;
    Object.entries(theme.vars).forEach(([key, val]) => {
      root.style.setProperty(key, val);
    });
    document.body.style.backgroundColor = theme.vars['--bg-canvas'];
    try {
      localStorage.setItem('lithio_theme', themeId);
    } catch {
      // Ignore private browsing storage error
    }
  }, [theme, themeId]);

  const [history, setHistory] = useState(() =>
    generateInitialHistory({ tempC: 82, waterWtPct: 45, pulpDensityGL: 100, chemistry: 'NMC' })
  );
  const [alarms, setAlarms] = useState([
    {
      time: nowTimeStr(),
      level: 'info',
      msg: 'Model simulasi aktif: asumsi transfer bioleaching (R² = 0,949) & Hukum Fick Pertama.',
    },
    {
      time: nowTimeStr(),
      level: 'info',
      msg: 'DES Asam Sitrat–Kolin Klorida (2:1) + 45% berat air siap melindi umpan NMC-811.',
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
        phaseTick,
      }),
    [tempC, waterWtPct, pulpDensityGL, elapsedMin, chemistry, anomalyMode, phaseTick]
  );

  const pushAlarm = useCallback((level, msg) => {
    setAlarms((prev) => [{ time: nowTimeStr(), level, msg }, ...prev.slice(0, 19)]);
  }, []);

  const triggerDesSwap = useCallback(
    (sourceLabel = 'Manual Operator') => {
      pendingInjectionRef.current = true;
      totalMinRef.current += 10;
      elapsedRef.current = 28;
      setJustInjected(true);
      setElapsedMin(28);
      setBatchCount((b) => b + 1);
      pushAlarm(
        'info',
        `${sourceLabel}: DES segar diinjeksikan melalui Pompa P-101 → gradien dC/dx kembali optimal & fluks J meningkat.`
      );
      if (injectTimerRef.current) clearTimeout(injectTimerRef.current);
      injectTimerRef.current = setTimeout(() => setJustInjected(false), 1800);
    },
    [pushAlarm]
  );

  useEffect(() => {
    if (!running) return undefined;
    const intervalMs = speedMultiplier === 5 ? 420 : speedMultiplier === 2 ? 850 : 1450;

    const timer = setInterval(() => {
      const nextPhase = phaseRef.current + 1;
      phaseRef.current = nextPhase;
      setPhaseTick(nextPhase);
      totalMinRef.current += 10;

      const prevElapsed = elapsedRef.current;
      let nextElapsed = prevElapsed >= 420 ? 32 : prevElapsed + 10;

      if (prevElapsed >= 390 && aiAuto && anomalyMode === 'NORMAL') {
        nextElapsed = 28;
        pendingInjectionRef.current = true;
        setJustInjected(true);
        setBatchCount((b) => b + 1);
        pushAlarm(
          'info',
          'Auto-Purge AI: DES mencapai zona jenuh → pelarut disirkulasi ke presipitasi & siklus baru dimulai.'
        );
        if (injectTimerRef.current) clearTimeout(injectTimerRef.current);
        injectTimerRef.current = setTimeout(() => setJustInjected(false), 1600);
      }

      elapsedRef.current = nextElapsed;
      setElapsedMin(nextElapsed);

      if (aiAuto && anomalyMode === 'NORMAL') {
        const targetPid = 82.0 + Math.sin(nextPhase * 0.55) * 0.85;
        setTempC((t) => Number((t + (targetPid - t) * 0.45).toFixed(1)));
      }
    }, intervalMs);

    return () => clearInterval(timer);
  }, [running, speedMultiplier, aiAuto, anomalyMode, pushAlarm]);

  useEffect(() => {
    const isInjected = pendingInjectionRef.current;
    pendingInjectionRef.current = false;

    setHistory((prev) => [
      ...prev.slice(-33),
      {
        t: elapsedMin,
        tTotal: totalMinRef.current,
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
        cycleInjected: isInjected,
      },
    ]);
  }, [
    phaseTick,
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
      if (elapsedRef.current >= 360) {
        elapsedRef.current = 140;
        setElapsedMin(140);
      }
      pushAlarm('info', 'Mode operasi NORMAL dipulihkan. Katup XV-201 kembali TERBUKA aman.');
    } else if (mode === 'SATURATION') {
      elapsedRef.current = 380;
      setElapsedMin(380);
      pushAlarm('warn', 'Peringatan simulasi: gradien dC/dx mendekati nol (jenuh ≥93%). Memicu skenario injeksi DES segar.');
    } else if (mode === 'THERMAL_DRIFT') {
      setAiAuto(false);
      setTempC(95);
      pushAlarm('warn', 'Simulasi Anomali Suhu (>92 °C): potensi degradasi pelarut DES & penguapan air.');
    } else if (mode === 'EFFLUENT_SPIKE') {
      pushAlarm('crit', 'SIMULASI INTERLOCK TRIP PP 22/2021! Indikator pH/EC keluar batas aman → Katup XV-201 TERTUTUP.');
    }
  };

  const applyPreset = (preset) => {
    setAnomalyMode('NORMAL');
    if (preset === 'OPTIMAL') {
      setAiAuto(true);
      setTempC(82);
      setWaterWtPct(45);
      setPulpDensityGL(100);
      pushAlarm('info', 'Skenario Optimal diterapkan (82,0 °C, 45% berat air, pulp 100 g/L).');
    } else if (preset === 'HIGH_MOBILITY') {
      setAiAuto(false);
      setTempC(88);
      setWaterWtPct(50);
      setPulpDensityGL(125);
      pushAlarm('info', 'Skenario Mobilitas Difusi Tinggi aktif (88,0 °C, 50% berat air, 125 g/L).');
    }
  };

  const handleReset = () => {
    setAnomalyMode('NORMAL');
    setTempC(82);
    setWaterWtPct(45);
    setPulpDensityGL(100);
    elapsedRef.current = 168;
    totalMinRef.current = 168;
    setElapsedMin(168);
    setBatchCount(1);
    setAiAuto(true);
    setHistory(generateInitialHistory({ tempC: 82, waterWtPct: 45, pulpDensityGL: 100, chemistry }));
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

  const rangeStyle = (val, min, max, colorVar) => ({
    '--pct': `${((val - min) / (max - min)) * 100}%`,
    '--range-color': colorVar,
  });

  const filteredAlarms = alarms.filter((a) => {
    if (alarmFilter === 'ALL') return true;
    if (alarmFilter === 'CRIT') return a.level === 'crit';
    if (alarmFilter === 'WARN') return a.level === 'warn';
    return true;
  });

  const aiInsightText = metrics.interlockTriggered
    ? `Simulasi Trip: Katup XV-201 menutup jalur keluar (pH ${fmtId(metrics.effluentPh, 2)} / EC ${fmtId(metrics.effluentEc, 2)} mS/cm) dan mengalihkan arus ke TK-901.`
    : metrics.saturationPct >= 88
    ? `Simulasi kejenuhan mencapai ${fmtId(metrics.saturationPct, 1)}% (fluks J turun ke ${fmtId(metrics.fickFlux, 2)} mmol/m²·s) — skenario injeksi DES segar.`
    : tempC > 92
    ? `Suhu simulasi (${fmtId(tempC, 1)} °C) melampaui batas optimal 90 °C; turunkan suhu atau aktifkan Mode Simulasi Auto.`
    : `Model Fick I (asumsi D = ${fmtId(metrics.diffCoeff, 2)}×10⁻¹⁰ m²/s) & kendali PID simulasi stabil | regenerasi DES terestimasi dalam ${Math.floor(
        metrics.timeToSaturationMin / 60
      )}j ${metrics.timeToSaturationMin % 60}m.`;

  const recentFlux = history.slice(-14).map((h) => h.flux);
  const recentConc = history.slice(-14).map((h) => h.conc);
  const recentLi = history.slice(-14).map((h) => h.liRecovery);
  const recentSat = history.slice(-14).map((h) => h.saturationPct);

  const kpiCards = [
    {
      label: 'Fluks Fick J (Simulasi)',
      value: `${fmtId(metrics.fickFlux, 2)}`,
      unit: 'mmol/m²·s',
      sub: `J = −D(dC/dx) | dC/dx = ${fmtId(metrics.concGradient1e6, 2)}×10⁶ mol/m⁴`,
      color: 'var(--accent-secondary)',
      pct: Math.min(100, (metrics.fickFlux / metrics.maxFluxScale) * 100),
      spark: recentFlux,
      icon: <Activity size={15} color="var(--accent-secondary)" />,
    },
    {
      label: 'Viskositas & Asumsi D DES',
      value: `${fmtId(metrics.viscosityMpas, 2)}`,
      unit: 'mPa·s',
      sub: `Asumsi D = ${fmtId(metrics.diffCoeff, 2)}×10⁻¹⁰ m²/s @ ${fmtId(tempC, 1)} °C`,
      color: tempC > 92 ? 'var(--accent-danger)' : 'var(--accent-warning)',
      pct: Math.max(12, 100 - metrics.viscosityMpas * 1.4),
      spark: recentConc,
      icon: <Flame size={15} color="var(--accent-warning)" />,
    },
    {
      label: 'Skenario Pelindian (Ilustratif)',
      value: `Li ${fmtId(metrics.liRecovery, 1)}%`,
      unit: '',
      sub:
        chemistry === 'LFP'
          ? 'Skenario LFP (bebas Co/Ni/Mn; perlu uji lanjut)'
          : `Co ${fmtId(metrics.coRecovery, 1)}% | Mn ${fmtId(metrics.mnRecovery, 1)}% | Ni ${fmtId(metrics.niRecovery, 1)}%`,
      color: 'var(--accent-success)',
      pct: metrics.liRecovery,
      spark: recentLi,
      icon: <Zap size={15} color="var(--accent-success)" />,
    },
    {
      label: 'Simulasi Kejenuhan DES',
      value: `${fmtId(metrics.saturationPct, 1)}%`,
      unit: '',
      sub: `Estimasi jenuh dalam ${Math.floor(metrics.timeToSaturationMin / 60)}j ${metrics.timeToSaturationMin % 60}m`,
      color: metrics.saturationPct >= 88 ? 'var(--accent-warning)' : 'var(--accent-violet)',
      pct: metrics.saturationPct,
      spark: recentSat,
      icon: <Gauge size={15} color="var(--accent-violet)" />,
    },
    {
      label: 'Simulasi Interlock PP 22/2021',
      value: metrics.interlockTriggered ? 'TERTUTUP' : 'TERBUKA',
      unit: '',
      sub: `pH Out: ${fmtId(metrics.effluentPh, 2)} | EC Out: ${fmtId(metrics.effluentEc, 2)} mS/cm`,
      color: metrics.interlockTriggered ? 'var(--accent-danger)' : 'var(--accent-success)',
      pct: 100,
      spark: null,
      icon: metrics.interlockTriggered ? (
        <AlertTriangle size={15} color="var(--accent-danger)" />
      ) : (
        <CheckCircle2 size={15} color="var(--accent-success)" />
      ),
    },
  ];

  return (
    <div className="theme-backdrop" style={theme.vars}>
      <div className="scada-shell">
        {/* TOP BAR */}
        <header className="topbar">
          <div className="brand-wrap">
            <div className="brand-badge">
              <BatteryCharging size={22} color="var(--accent-primary)" />
            </div>
            <div>
              <h1 className="brand-title display-font">
                <span>LITHIO-AI</span>
                <span className="brand-chip">SIMULASI KONSEPTUAL SCADA</span>
              </h1>
              <div className="brand-sub">
                Simulasi DES (2:1 Asam Sitrat–ChCl) • Model Fick I (Asumsi D) • Transfer R² = 0,949 • Non-Fisik
              </div>
            </div>
          </div>

          <div className="topbar-actions">
            <div className="theme-switcher" role="group" aria-label="Pilih Tema Warna">
              <Palette size={14} color="var(--text-muted)" style={{ margin: '0 4px 0 6px' }} aria-hidden="true" />
              {Object.values(THEMES).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={themeId === t.id}
                  className={`theme-btn ${themeId === t.id ? 'active' : ''}`}
                  onClick={() => setThemeId(t.id)}
                  title={`Tema ${t.label}`}
                >
                  <span className="theme-swatch" style={{ background: t.swatch }} />
                  <span>{t.shortLabel}</span>
                </button>
              ))}
            </div>

            <select
              className="select-input"
              aria-label="Pilih Umpan Black Mass"
              value={chemistry}
              onChange={(e) => {
                const nextChem = e.target.value;
                setChemistry(nextChem);
                setHistory(generateInitialHistory({ tempC, waterWtPct, pulpDensityGL, chemistry: nextChem }));
                pushAlarm('info', `Profil umpan diubah ke ${FEEDSTOCK_PROFILES[nextChem].label}.`);
              }}
            >
              <option value="NMC">Umpan: NMC-811 Black Mass</option>
              <option value="LFP">Umpan: LFP Cathode (Adaptasi)</option>
              <option value="MIXED">Umpan: Mixed NMC + LFP</option>
            </select>

            <button
              type="button"
              aria-pressed={aiAuto}
              className={`btn ${aiAuto ? 'btn-active-emerald' : ''}`}
              onClick={() => {
                const next = !aiAuto;
                setAiAuto(next);
                pushAlarm('info', next ? 'Mode Simulasi Auto diaktifkan.' : 'Dialihkan ke skenario setpoint manual.');
              }}
            >
              <Cpu size={15} />
              {aiAuto ? 'Mode Simulasi: Auto' : 'Mode Simulasi: Manual'}
            </button>

            <button type="button" aria-pressed={!running} className="btn" onClick={() => setRunning((r) => !r)}>
              {running ? <Pause size={15} /> : <Play size={15} />}
              {running ? 'Jeda' : 'Lanjut'}
            </button>

            <span className={statusPillClass}>
              {metrics.interlockTriggered ? <ShieldAlert size={14} /> : <ShieldCheck size={14} />}
              {metrics.status}
            </span>
          </div>
        </header>

        {/* SUB-NAVIGATION TABS & LIVE SPEED */}
        <nav className="nav-bar" aria-label="Navigasi Antarmuka Simulasi">
          <div className="tab-group" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'scada'}
              className={`tab-btn ${activeTab === 'scada' ? 'active' : ''}`}
              onClick={() => setActiveTab('scada')}
            >
              <Cpu size={15} />
              Simulasi SCADA &amp; P&amp;ID
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'kinetics'}
              className={`tab-btn ${activeTab === 'kinetics' ? 'active' : ''}`}
              onClick={() => setActiveTab('kinetics')}
            >
              <FlaskConical size={15} />
              Lab Kinetika Fick &amp; Transfer AI
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'compliance'}
              className={`tab-btn ${activeTab === 'compliance' ? 'active' : ''}`}
              onClick={() => setActiveTab('compliance')}
            >
              <Factory size={15} />
              PP 22/2021 &amp; Proyeksi Sirkular
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'forecast'}
              className={`tab-btn ${activeTab === 'forecast' ? 'active' : ''}`}
              onClick={() => setActiveTab('forecast')}
            >
              <TrendingUp size={15} />
              Forecast &amp; Proyeksi 2045
            </button>
          </div>

          <div className="telemetry-meta mono">
            <div className="speed-group" role="group" aria-label="Kecepatan simulasi grafik">
              {[1, 2, 5].map((sp) => (
                <button
                  key={sp}
                  type="button"
                  aria-pressed={speedMultiplier === sp}
                  className={`speed-btn ${speedMultiplier === sp ? 'active' : ''}`}
                  onClick={() => setSpeedMultiplier(sp)}
                >
                  {sp}×
                </button>
              ))}
            </div>
            <span className="meta-chip">
              <span className={`dot ${running ? 'dot-green live-beacon' : 'dot-amber'}`} />
              {running ? 'SIMULASI AKTIF' : 'JEDA'}
            </span>
            <span className="meta-chip">Siklus #{batchCount} • t = {elapsedMin} m</span>
            <span className="meta-chip" style={{ color: 'var(--accent-success)', fontWeight: 700 }}>
              Acuan LCA NMC: −39% GWP
            </span>
          </div>
        </nav>

        <main>
          {/* ASISTEN SIMULASI / SAFETY ANNUNCIATOR */}
          {metrics.status !== 'OPTIMAL' ? (
            <div className={`annunciator ${metrics.interlockTriggered ? 'annunciator-crit' : 'annunciator-warn'}`}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <AlertTriangle
                  size={18}
                  color={metrics.interlockTriggered ? 'var(--accent-danger)' : 'var(--accent-warning)'}
                />
                <div>
                  <strong>
                    {metrics.interlockTriggered
                      ? 'SIMULASI INTERLOCK TRIP (PP No. 22/2021): '
                      : 'PERINGATAN SKENARIO REAKTOR: '}
                  </strong>
                  <span>{aiInsightText}</span>
                </div>
              </div>
              <button className="btn btn-sm btn-active-emerald" onClick={() => triggerScenario('NORMAL')}>
                Pulihkan Skenario Normal
              </button>
            </div>
          ) : (
            <div className="ai-ribbon">
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <Bot size={17} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
                <div>
                  <strong style={{ color: 'var(--accent-primary)' }}>Asisten Simulasi Proses: </strong>
                  <span style={{ color: 'var(--text-secondary)' }}>{aiInsightText}</span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 7 }}>
                <button className="btn btn-sm btn-primary" onClick={() => triggerDesSwap('Injeksi Manual')}>
                  <Droplets size={13} /> Simulasi Injeksi DES
                </button>
              </div>
            </div>
          )}

          {/* KPI GRID WITH LIVE SPARKLINES */}
          <section className="kpi-grid" aria-label="Indikator Kinerja Utama">
            {kpiCards.map((card) => (
              <div className="kpi-card" style={{ '--accent': card.color }} key={card.label}>
                <div className="kpi-label">
                  <span>{card.label}</span>
                  {card.icon}
                </div>
                <div className="kpi-mid">
                  <div className="kpi-value mono" style={{ color: card.color }}>
                    {card.value}{' '}
                    {card.unit && <span style={{ fontSize: '0.76rem', fontWeight: 500 }}>{card.unit}</span>}
                  </div>
                  {card.spark && <MiniSparkline values={card.spark} color={card.color} />}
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
                    <h2 className="panel-title">
                      <Cpu size={17} color="var(--accent-primary)" />
                      <span>P&amp;ID Konseptual Reaktor (Adopsi ISA-5.1 • Simulasi)</span>
                    </h2>
                    <span className="panel-badge mono">Klik unit P&amp;ID untuk inspeksi</span>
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
                    justInjected={justInjected}
                    theme={theme}
                  />
                </div>

                <div className="panel">
                  <div className="panel-header">
                    <h2 className="panel-title">
                      <Sliders size={17} color="var(--accent-warning)" />
                      <span>Parameter Operasi &amp; Uji Anomali</span>
                    </h2>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-sm" onClick={() => applyPreset('OPTIMAL')}>
                        <Sparkles size={12} color="var(--accent-success)" /> Skenario Optimal
                      </button>
                      <button className="btn btn-sm" onClick={() => applyPreset('HIGH_MOBILITY')}>
                        Difusi Cepat
                      </button>
                    </div>
                  </div>

                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="slider-temp">Suhu Jaket Pemanas</label>
                      <strong
                        className="mono"
                        style={{ color: tempC > 92 ? 'var(--accent-danger)' : 'var(--accent-warning)' }}
                      >
                        {fmtId(tempC, 1)} °C
                      </strong>
                    </div>
                    <input
                      id="slider-temp"
                      className="scada-range"
                      type="range"
                      min="40"
                      max="98"
                      step="0.5"
                      value={tempC}
                      style={rangeStyle(tempC, 40, 98, tempC > 92 ? 'var(--accent-danger)' : 'var(--accent-warning)')}
                      onChange={(e) => {
                        setAiAuto(false);
                        setTempC(Number(e.target.value));
                      }}
                    />
                    <div className="slider-target mono">
                      <span>40 °C</span>
                      <span style={{ color: 'var(--accent-success)', fontWeight: 600 }}>Optimal DES: 70–90 °C</span>
                      <span>98 °C</span>
                    </div>
                  </div>

                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="slider-water">Fraksi Air pada DES Asam Sitrat–ChCl (2:1)</label>
                      <strong className="mono" style={{ color: 'var(--accent-secondary)' }}>
                        {waterWtPct}% berat
                      </strong>
                    </div>
                    <input
                      id="slider-water"
                      className="scada-range"
                      type="range"
                      min="15"
                      max="60"
                      step="1"
                      value={waterWtPct}
                      style={rangeStyle(waterWtPct, 15, 60, 'var(--accent-secondary)')}
                      onChange={(e) => setWaterWtPct(Number(e.target.value))}
                    />
                    <div className="slider-target mono">
                      <span>15% (kental)</span>
                      <span style={{ color: 'var(--accent-secondary)', fontWeight: 600 }}>Target: 35–50% berat</span>
                      <span>60% berat</span>
                    </div>
                  </div>

                  <div className="slider-row">
                    <div className="slider-head">
                      <label htmlFor="slider-pulp">Densitas Pulp Black Mass</label>
                      <strong className="mono" style={{ color: 'var(--accent-violet)' }}>
                        {pulpDensityGL} g/L
                      </strong>
                    </div>
                    <input
                      id="slider-pulp"
                      className="scada-range"
                      type="range"
                      min="50"
                      max="160"
                      step="5"
                      value={pulpDensityGL}
                      style={rangeStyle(pulpDensityGL, 50, 160, 'var(--accent-violet)')}
                      onChange={(e) => setPulpDensityGL(Number(e.target.value))}
                    />
                    <div className="slider-target mono">
                      <span>50 g/L</span>
                      <span>Target: 90–120 g/L</span>
                      <span>160 g/L</span>
                    </div>
                  </div>

                  <div
                    style={{
                      marginTop: 12,
                      marginBottom: 8,
                      fontSize: '0.75rem',
                      color: 'var(--text-muted)',
                      fontWeight: 700,
                      letterSpacing: '0.04em',
                    }}
                  >
                    SIMULASI SKENARIO ANOMALI &amp; AUDIT:
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    <button
                      aria-pressed={anomalyMode === 'NORMAL'}
                      className={`btn btn-sm ${anomalyMode === 'NORMAL' ? 'btn-active-emerald' : ''}`}
                      onClick={() => triggerScenario('NORMAL')}
                    >
                      Normal
                    </button>
                    <button
                      aria-pressed={anomalyMode === 'SATURATION'}
                      className={`btn btn-sm ${anomalyMode === 'SATURATION' ? 'btn-warning' : ''}`}
                      onClick={() => triggerScenario('SATURATION')}
                    >
                      Pelarut Jenuh
                    </button>
                    <button
                      aria-pressed={anomalyMode === 'THERMAL_DRIFT'}
                      className={`btn btn-sm ${anomalyMode === 'THERMAL_DRIFT' ? 'btn-warning' : ''}`}
                      onClick={() => triggerScenario('THERMAL_DRIFT')}
                    >
                      Thermal Drift (&gt;94 °C)
                    </button>
                    <button className="btn btn-sm btn-danger" onClick={() => triggerScenario('EFFLUENT_SPIKE')}>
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
                        <span>AIT-101 pH (Simulasi)</span>
                        <span className="mono">INLINE</span>
                      </div>
                      <div className="sensor-val mono" style={{ color: 'var(--accent-secondary)' }}>
                        {fmtId(metrics.reactorPh, 2)}
                      </div>
                    </div>
                    <div className="sensor-box">
                      <div className="sensor-name">
                        <span>AIT-101 EC (Simulasi)</span>
                        <span className="mono">PTFE</span>
                      </div>
                      <div className="sensor-val mono" style={{ color: 'var(--accent-violet)' }}>
                        {fmtId(metrics.reactorEc, 1)} mS/cm
                      </div>
                    </div>
                    <div className="sensor-box">
                      <div className="sensor-name">
                        <span>AIT-101 ORP (Simulasi)</span>
                        <span className="mono">REDOX</span>
                      </div>
                      <div className="sensor-val mono" style={{ color: 'var(--accent-warning)' }}>
                        {metrics.reactorOrp} mV
                      </div>
                    </div>
                    <div className="sensor-box">
                      <div className="sensor-name">
                        <span>FIT-201 Aliran (Simulasi)</span>
                        <span className="mono">LOOP</span>
                      </div>
                      <div
                        className="sensor-val mono"
                        style={{ color: metrics.interlockTriggered ? 'var(--accent-danger)' : 'var(--accent-success)' }}
                      >
                        {fmtId(metrics.effluentFlow, 1)} L/jam
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              <section className="two-col">
                <div className="panel">
                  <div className="panel-header">
                    <h2 className="panel-title">
                      <Activity size={16} color="var(--accent-secondary)" />
                      <span>Simulasi Kurva Fick I &amp; Kejenuhan</span>
                    </h2>
                    <span className="panel-badge mono">Oscilloscope • {history.length} titik</span>
                  </div>
                  <FickCurveChart
                    history={history}
                    cSat={metrics.cSat}
                    maxFluxScale={metrics.maxFluxScale}
                    theme={theme}
                  />
                </div>

                <div className="panel">
                  <div className="panel-header">
                    <h2 className="panel-title">
                      <Gauge size={16} color="var(--accent-violet)" />
                      <span>Simulasi Tren Sensor (Song et al., 2025)</span>
                    </h2>
                    <span className="panel-badge mono">Skala PID 40–100 °C</span>
                  </div>
                  <SensorTrendChart history={history} theme={theme} />
                </div>
              </section>

              <section className="two-col">
                <div className="panel">
                  <div className="panel-header">
                    <h2 className="panel-title">
                      <CheckCircle2 size={16} color="var(--accent-success)" />
                      <span>Visualisasi Status Instrumentasi (Konseptual)</span>
                    </h2>
                    <span className="panel-badge mono">Simulasi Antarmuka Komunikasi</span>
                  </div>
                  <div className="bus-grid">
                    {[
                      { id: 'TIT-101', desc: 'Sensor Suhu DES (Simulasi)', ok: tempC <= 92 },
                      { id: 'AIT-101A', desc: 'pH Probe Borosilikat (Konsep)', ok: true },
                      { id: 'AIT-101B', desc: 'EC Probe PTFE (Konsep)', ok: true },
                      { id: 'AIT-101C', desc: 'ORP Redox Sensor (Konsep)', ok: true },
                      { id: 'NT-201', desc: 'Unit Netralisasi & AIT-202', ok: !metrics.interlockTriggered },
                      { id: 'XV-201', desc: 'Katup Interlock Pascanetralisasi', ok: !metrics.interlockTriggered },
                    ].map((item) => (
                      <div className="bus-item" key={item.id}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong className="mono">{item.id}</strong>
                          <span className={`dot ${item.ok ? 'dot-green' : 'dot-red'}`} />
                        </div>
                        <div style={{ color: 'var(--text-muted)', marginTop: 4 }}>{item.desc}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="panel">
                  <div className="panel-header">
                    <h2 className="panel-title">
                      <AlertTriangle size={16} color="var(--accent-warning)" />
                      <span>Log Simulasi &amp; Peringatan (Adopsi ISA-18.2)</span>
                    </h2>
                    <div style={{ display: 'flex', gap: 5 }}>
                      {[
                        { key: 'ALL', label: 'Semua' },
                        { key: 'WARN', label: 'Peringatan' },
                        { key: 'CRIT', label: 'Kritis' },
                      ].map((f) => (
                        <button
                          key={f.key}
                          aria-pressed={alarmFilter === f.key}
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
                      <div className="alarm-item" style={{ color: 'var(--text-muted)' }}>
                        Tidak ada log alarm untuk filter ini.
                      </div>
                    ) : (
                      filteredAlarms.map((a, idx) => (
                        <div
                          key={idx}
                          className={`alarm-item ${a.level === 'warn' ? 'warn' : a.level === 'crit' ? 'crit' : ''}`}
                        >
                          <span className="mono" style={{ color: 'var(--text-muted)', marginRight: 8 }}>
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
              theme={theme}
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

          {activeTab === 'forecast' && (
            <ForecastView
              tempC={tempC}
              waterWtPct={waterWtPct}
              pulpDensityGL={pulpDensityGL}
              elapsedMin={elapsedMin}
              chemistry={chemistry}
              metrics={metrics}
              theme={theme}
            />
          )}
        </main>

        <footer className="scada-footer mono">
          <span>LITHIO-AI • Antarmuka Simulasi Web Konseptual (Bukan Perangkat Fisik)</span>
          <span>Tema: {theme.label} (WCAG AA) • Seluruh Angka Bersifat Simulasi/Literatur</span>
        </footer>
      </div>
    </div>
  );
}
