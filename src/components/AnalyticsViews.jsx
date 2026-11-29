import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  CheckCircle2,
  Cpu,
  Factory,
  FlaskConical,
  Leaf,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { SpatialDiffusionChart, ThermalSweepChart } from './FickCharts';
import {
  computeBoundaryLayerProfile,
  computeThermalSweep,
  FEEDSTOCK_PROFILES,
  PP22_LIMITS,
} from '../utils/fickModel';

export function KineticsLabView({
  tempC,
  waterWtPct,
  pulpDensityGL,
  elapsedMin,
  chemistry,
  metrics,
}) {
  const boundaryProfile = useMemo(
    () => computeBoundaryLayerProfile(metrics.cSat, metrics.dissolvedConc),
    [metrics.cSat, metrics.dissolvedConc]
  );

  const sweepData = useMemo(
    () => computeThermalSweep({ waterWtPct, pulpDensityGL, elapsedMin, chemistry }),
    [waterWtPct, pulpDensityGL, elapsedMin, chemistry]
  );

  const metalBars = [
    { symbol: 'Li', name: 'Lithium (Li₂CO₃)', pct: metrics.liRecovery, color: '#38bdf8' },
    ...(chemistry !== 'LFP'
      ? [
          { symbol: 'Co', name: 'Kobalt (CoSO₄)', pct: metrics.coRecovery, color: '#a78bfa' },
          { symbol: 'Mn', name: 'Mangan (MnSO₄)', pct: metrics.mnRecovery, color: '#fbbf24' },
          { symbol: 'Ni', name: 'Nikel (NiSO₄)', pct: metrics.niRecovery, color: '#34d399' },
        ]
      : []),
  ];

  const comparisonRows = [
    {
      param: 'Pemulihan Lithium (Li)',
      pyro: 'Hilang / Slag (~0–30%)',
      manualHydro: '62–72% (fluktuatif)',
      lithio: `${metrics.liRecovery}% (terkontrol AI)`,
    },
    {
      param: 'Suhu & Energi Operasi',
      pyro: '> 1.000 °C (sangat tinggi)',
      manualHydro: '80–95 °C (tanpa kendali)',
      lithio: `${tempC.toFixed(1)} °C (DES mild thermal)`,
    },
    {
      param: 'Medium Pelarut',
      pyro: 'Tanpa pelarut (emisi gas)',
      manualHydro: 'Asam mineral korosif (H₂SO₄)',
      lithio: `DES ChCl–Sitrat + ${waterWtPct}% Air`,
    },
    {
      param: 'Kontrol Titik Jenuh (dC/dx)',
      pyro: 'Tidak berlaku',
      manualHydro: 'Manual / estimasi operator',
      lithio: `Prediksi ML (R² = 94,9%) + Pump Swap`,
    },
    {
      param: 'Jejak Karbon vs Primer',
      pyro: 'Tinggi (+emisi SOₓ/CO₂)',
      manualHydro: 'Sedang (limbah asam cair)',
      lithio: '−39% GWP (Closed-Loop DES)',
    },
  ];

  return (
    <div>
      <section className="two-col">
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">
              <FlaskConical size={17} color="#34d399" />
              <span>Profil Gradien Konsentrasi Lapisan Batas (Hukum Fick I)</span>
            </div>
            <span className="panel-badge mono">J = −D · (dC/dx)</span>
          </div>
          <SpatialDiffusionChart
            profile={boundaryProfile}
            cSat={metrics.cSat}
            dissolvedConc={metrics.dissolvedConc}
            concGradient={metrics.concGradient}
            fickFlux={metrics.fickFlux}
          />
          <div style={{ marginTop: 10, fontSize: '0.76rem', color: '#94a3b8', lineHeight: 1.5 }}>
            Model lapisan difusi residu (<span className="mono">Ea_Li = 4,03 kJ/mol</span>) menunjukkan kemiringan{' '}
            <span className="mono" style={{ color: '#34d399' }}>
              dC/dx = {metrics.concGradient} g/L·mm
            </span>{' '}
            yang menggerakkan fluks{' '}
            <span className="mono" style={{ color: '#38bdf8' }}>
              J = {metrics.fickFlux} mmol/m²·s
            </span>
            . Ketika DES jenuh, kemiringan ini mendatar sehingga AI memicu injeksi pelarut segar.
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">
              <Activity size={17} color="#fb7185" />
              <span>Kurva Termal Arrhenius: Viskositas DES vs Pemulihan Li</span>
            </div>
            <span className="panel-badge mono">Optimal: 75–88 °C</span>
          </div>
          <ThermalSweepChart sweepData={sweepData} currentTempC={tempC} />
          <div style={{ marginTop: 10, fontSize: '0.76rem', color: '#94a3b8', lineHeight: 1.5 }}>
            Penambahan air ({waterWtPct} wt%) memutus jaringan ikatan hidrogen berlebih pada DES Kolin Klorida–Asam Sitrat,
            menurunkan viskositas menjadi{' '}
            <span className="mono" style={{ color: '#fbbf24' }}>
              {metrics.viscosityMpas} mPa·s
            </span>{' '}
            dan menaikkan koefisien difusi <span className="mono">D = {metrics.diffCoeff}×10⁻¹⁰ m²/s</span>.
          </div>
        </div>
      </section>

      <section className="two-col">
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">
              <Cpu size={17} color="#38bdf8" />
              <span>Efisiensi Pemulihan Logam Kritis ({FEEDSTOCK_PROFILES[chemistry].label})</span>
            </div>
            <span className="panel-badge mono">Surrogate XGBoost R² = 94,9%</span>
          </div>
          {metalBars.map((m) => (
            <div className="progress-row" key={m.symbol}>
              <div className="progress-head">
                <span style={{ fontWeight: 600 }}>{m.name}</span>
                <span className="mono" style={{ color: m.color, fontWeight: 700 }}>
                  {m.pct}%
                </span>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{
                    width: `${Math.min(100, m.pct)}%`,
                    background: `linear-gradient(90deg, ${m.color}88, ${m.color})`,
                  }}
                />
              </div>
            </div>
          ))}
          {chemistry === 'LFP' && (
            <div className="alarm-item" style={{ marginTop: 10 }}>
              Umpan <strong>LFP (LiFePO₄)</strong> terdeteksi bebas Kobalt &amp; Nikel — AI memfokuskan pelindian selektif
              Lithium agar pelarut tetap bersih dari pelarutan besi berlebih.
            </div>
          )}
        </div>

        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">
              <Award size={17} color="#fbbf24" />
              <span>Komparasi Teknologi Daur Ulang Baterai EV</span>
            </div>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="scada-table">
              <thead>
                <tr>
                  <th>Parameter</th>
                  <th>Pirometalurgi</th>
                  <th>Hidro Konvensional</th>
                  <th style={{ color: '#34d399' }}>LITHIO-AI (Aktif)</th>
                </tr>
              </thead>
              <tbody>
                {comparisonRows.map((r) => (
                  <tr key={r.param}>
                    <td style={{ fontWeight: 600, color: '#e2e8f0' }}>{r.param}</td>
                    <td style={{ color: '#94a3b8' }}>{r.pyro}</td>
                    <td style={{ color: '#cbd5e1' }}>{r.manualHydro}</td>
                    <td className="mono" style={{ color: '#34d399', fontWeight: 600 }}>
                      {r.lithio}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}

export function ComplianceEconomicsView({ metrics, chemistry, tempC, triggerScenario }) {
  const [annualCapacityTons, setAnnualCapacityTons] = useState(500);

  const complianceChecks = [
    {
      name: 'pH Effluent Terolah (AIT-202)',
      value: `${metrics.effluentPh}`,
      limit: `${PP22_LIMITS.phMin.toFixed(1)} – ${PP22_LIMITS.phMax.toFixed(1)}`,
      ok: metrics.effluentPh >= PP22_LIMITS.phMin && metrics.effluentPh <= PP22_LIMITS.phMax,
    },
    {
      name: 'Konduktivitas Listrik / TDS Proxy (AIT-202)',
      value: `${metrics.effluentEc} mS/cm`,
      limit: `≤ ${PP22_LIMITS.ecMaxMsCm} mS/cm`,
      ok: metrics.effluentEc <= PP22_LIMITS.ecMaxMsCm,
    },
    {
      name: 'Konsentrasi Kobalt Terlarut Keluaran',
      value: `${metrics.effluentCoMgL} mg/L`,
      limit: `≤ ${PP22_LIMITS.coMaxMgL} mg/L`,
      ok: metrics.effluentCoMgL <= PP22_LIMITS.coMaxMgL,
    },
    {
      name: 'Konsentrasi Nikel Terlarut Keluaran',
      value: `${metrics.effluentNiMgL} mg/L`,
      limit: `≤ ${PP22_LIMITS.niMaxMgL} mg/L`,
      ok: metrics.effluentNiMgL <= PP22_LIMITS.niMaxMgL,
    },
    {
      name: 'Uji Lindi Residu Padat (TCLP Co)',
      value: `${metrics.tclpCoMgL} mg/L`,
      limit: `≤ ${PP22_LIMITS.tclpCoMaxMgL.toFixed(1)} mg/L`,
      ok: metrics.tclpCoMgL <= PP22_LIMITS.tclpCoMaxMgL,
    },
  ];

  const annualLiCarbTons = ((metrics.recoveredLiCarbKg * annualCapacityTons) / 1000).toFixed(1);
  const annualMetalsTons = ((metrics.recoveredTransitionKg * annualCapacityTons) / 1000).toFixed(1);
  const annualAggregateTons = ((metrics.ceramicAggregateKg * annualCapacityTons) / 1000).toFixed(0);
  const annualCo2Tons = ((metrics.co2SavedKgPerTon * annualCapacityTons) / 1000).toFixed(0);

  return (
    <div>
      <section className="two-col">
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">
              {metrics.interlockTriggered ? (
                <ShieldAlert size={17} color="#f43f5e" />
              ) : (
                <ShieldCheck size={17} color="#10b981" />
              )}
              <span>Matriks Kepatuhan PP No. 22/2021 &amp; Interlock Zero-Spill</span>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className="btn btn-sm btn-danger" onClick={() => triggerScenario('EFFLUENT_SPIKE')}>
                Uji Trip Interlock
              </button>
              <button className="btn btn-sm btn-active-emerald" onClick={() => triggerScenario('NORMAL')}>
                Pulihkan Aman
              </button>
            </div>
          </div>

          <table className="scada-table">
            <thead>
              <tr>
                <th>Parameter Sensor</th>
                <th>Terbaca</th>
                <th>Ambang Aman</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {complianceChecks.map((row) => (
                <tr key={row.name}>
                  <td style={{ fontWeight: 500 }}>{row.name}</td>
                  <td className="mono" style={{ color: row.ok ? '#f1f5f9' : '#fda4af', fontWeight: 700 }}>
                    {row.value}
                  </td>
                  <td className="mono" style={{ color: '#94a3b8' }}>
                    {row.limit}
                  </td>
                  <td>
                    <span className={`pill ${row.ok ? 'pill-emerald' : 'pill-rose'}`} style={{ padding: '3px 9px', fontSize: '0.68rem' }}>
                      {row.ok ? 'KOMPLIAN' : 'TRIP'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div
            className={`alarm-item ${metrics.interlockTriggered ? 'crit' : ''}`}
            style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 9 }}
          >
            <CheckCircle2 size={16} color={metrics.interlockTriggered ? '#fb7185' : '#34d399'} style={{ flexShrink: 0 }} />
            <span>
              {metrics.interlockTriggered
                ? 'Katup XV-201 TERKUNCI TERTUTUP! Seluruh larutan dialihkan ke Tangki Retensi TK-901 untuk netralisasi ulang.'
                : 'Sistem fail-safe siaga (<0,2 detik). Residu padat lolos uji TCLP dan aman dijadikan bahan agregat keramik.'}
            </span>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">
              <Factory size={17} color="#38bdf8" />
              <span>Simulasi Ekonomi Sirkular &amp; Valorisasi Zero-Waste</span>
            </div>
            <span className="panel-badge mono">Umpan: {chemistry}</span>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14, alignItems: 'center' }}>
            <span style={{ fontSize: '0.76rem', color: '#94a3b8', fontWeight: 600 }}>Skala Pabrik (Black Mass / thn):</span>
            {[100, 500, 2000].map((cap) => (
              <button
                key={cap}
                className={`btn btn-sm ${annualCapacityTons === cap ? 'btn-primary' : ''}`}
                onClick={() => setAnnualCapacityTons(cap)}
              >
                {cap.toLocaleString('id-ID')} ton/thn
              </button>
            ))}
          </div>

          <div className="sensor-grid">
            <div className="sensor-box">
              <div className="sensor-name">
                <span>Produksi Li₂CO₃ Baterai-Grade</span>
                <Leaf size={13} color="#38bdf8" />
              </div>
              <div className="sensor-val mono" style={{ color: '#38bdf8' }}>
                {annualLiCarbTons} ton/thn
              </div>
              <div className="kpi-sub">{metrics.recoveredLiCarbKg} kg / ton umpan</div>
            </div>

            <div className="sensor-box">
              <div className="sensor-name">
                <span>Logam Transisi (Co / Ni / Mn)</span>
                <Leaf size={13} color="#34d399" />
              </div>
              <div className="sensor-val mono" style={{ color: '#34d399' }}>
                {annualMetalsTons} ton/thn
              </div>
              <div className="kpi-sub">{metrics.recoveredTransitionKg} kg / ton umpan</div>
            </div>

            <div className="sensor-box">
              <div className="sensor-name">
                <span>Agregat Keramik Non-Struktural</span>
                <Factory size={13} color="#a78bfa" />
              </div>
              <div className="sensor-val mono" style={{ color: '#c4b5fd' }}>
                {annualAggregateTons} ton/thn
              </div>
              <div className="kpi-sub">Pemanfaatan residu bebas TCLP</div>
            </div>

            <div className="sensor-box">
              <div className="sensor-name">
                <span>Reduksi Emisi (−39% GWP)</span>
                <ShieldCheck size={13} color="#fbbf24" />
              </div>
              <div className="sensor-val mono" style={{ color: '#fbbf24' }}>
                {annualCo2Tons} tCO₂e
              </div>
              <div className="kpi-sub">Retensi regenerasi DES: {metrics.desReusePct}%</div>
            </div>
          </div>

          <div className="alarm-item" style={{ marginTop: 12 }}>
            Berbasis parameter operasi saat ini (T = <span className="mono">{tempC.toFixed(1)} °C</span>, viskositas{' '}
            <span className="mono">η = {metrics.viscosityMpas} mPa·s</span>, recovery Li{' '}
            <span className="mono">{metrics.liRecovery}%</span>), pendekatan <em>Urban Mining</em> ini mendukung
            kemandirian rantai pasok baterai nasional (SDG 7, 12, 13) menuju Indonesia Emas 2045.
          </div>
        </div>
      </section>
    </div>
  );
}
