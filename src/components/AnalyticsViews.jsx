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
  fmtId,
  PP22_LIMITS,
} from '../utils/fickModel';

export function KineticsLabView({
  tempC,
  waterWtPct,
  pulpDensityGL,
  elapsedMin,
  chemistry,
  metrics,
  theme,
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
    { symbol: 'Li', name: 'Lithium (Li₂CO₃)', pct: metrics.liRecovery, color: 'var(--accent-secondary)' },
    ...(chemistry !== 'LFP'
      ? [
          { symbol: 'Co', name: 'Kobalt (CoSO₄)', pct: metrics.coRecovery, color: 'var(--accent-violet)' },
          { symbol: 'Mn', name: 'Mangan (MnSO₄)', pct: metrics.mnRecovery, color: 'var(--accent-warning)' },
          { symbol: 'Ni', name: 'Nikel (NiSO₄)', pct: metrics.niRecovery, color: 'var(--accent-success)' },
        ]
      : []),
  ];

  const comparisonRows = [
    {
      param: 'Pemulihan Lithium (Li)',
      pyro: 'Hilang / Slag (~0–30%)',
      manualHydro: '62–72% (fluktuatif)',
      lithio: `${fmtId(metrics.liRecovery, 1)}% (skenario simulasi)`,
    },
    {
      param: 'Suhu & Energi Operasi',
      pyro: '> 1.000 °C (sangat tinggi)',
      manualHydro: '80–95 °C (tanpa kendali)',
      lithio: `${fmtId(tempC, 1)} °C (DES mild thermal)`,
    },
    {
      param: 'Medium Pelarut',
      pyro: 'Tanpa pelarut (emisi gas)',
      manualHydro: 'Asam mineral korosif (H₂SO₄)',
      lithio: `DES Asam Sitrat–ChCl (2:1) + ${waterWtPct}% Air`,
    },
    {
      param: 'Kontrol Titik Jenuh (dC/dx)',
      pyro: 'Tidak berlaku',
      manualHydro: 'Manual / estimasi operator',
      lithio: 'Transfer Bioleaching (R² = 0,949) + Swap',
    },
    {
      param: 'Jejak Karbon vs Sel Baru',
      pyro: 'Tinggi (+emisi SOₓ/CO₂)',
      manualHydro: 'Sedang (limbah asam cair)',
      lithio: '−39% GWP (Acuan LCA NMC)',
    },
  ];

  return (
    <div>
      <section className="two-col">
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">
              <FlaskConical size={17} color="var(--accent-success)" />
              <span>Profil Gradien Konsentrasi Lapisan Residu (Hukum Fick I)</span>
            </h2>
            <span className="panel-badge mono">J = −D · (dC/dx)</span>
          </div>
          <SpatialDiffusionChart
            profile={boundaryProfile}
            cSat={metrics.cSat}
            dissolvedConc={metrics.dissolvedConc}
            concGradient={metrics.concGradient1e6}
            fickFlux={metrics.fickFlux}
            theme={theme}
          />
          <div style={{ marginTop: 10, fontSize: '0.79rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
            Basis gradien molar Li⁺ menunjukkan{' '}
            <span className="mono" style={{ color: 'var(--accent-success)', fontWeight: 700 }}>
              dC/dx = {fmtId(metrics.concGradient1e6, 2)}×10⁶ mol/m⁴
            </span>{' '}
            dan fluks simulasi{' '}
            <span className="mono" style={{ color: 'var(--accent-secondary)', fontWeight: 700 }}>
              J = {fmtId(metrics.fickFlux, 2)} mmol/m²·s
            </span>
            {' '}(asumsi D simulasi; memerlukan kalibrasi lab DES).
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">
              <Activity size={17} color="var(--accent-danger)" />
              <span>Kurva Termal Viskositas DES vs Skenario Li</span>
            </h2>
            <span className="panel-badge mono">Jendela: 70–90 °C</span>
          </div>
          <ThermalSweepChart sweepData={sweepData} currentTempC={tempC} theme={theme} />
          <div style={{ marginTop: 10, fontSize: '0.79rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
            Pengenceran air ({waterWtPct}% berat) mengencerkan ikatan hidrogen DES Asam Sitrat–Kolin Klorida,
            menurunkan viskositas simulasi menjadi{' '}
            <span className="mono" style={{ color: 'var(--accent-warning)', fontWeight: 700 }}>
              {fmtId(metrics.viscosityMpas, 2)} mPa·s
            </span>{' '}
            dengan asumsi difusi <span className="mono">D = {fmtId(metrics.diffCoeff, 2)}×10⁻¹⁰ m²/s</span>.
          </div>
        </div>
      </section>

      <section className="two-col">
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">
              <Cpu size={17} color="var(--accent-primary)" />
              <span>Simulasi Pelindian Ilustratif ({FEEDSTOCK_PROFILES[chemistry].label})</span>
            </h2>
            <span className="panel-badge mono">Acuan Bioleaching R² = 0,949</span>
          </div>
          {metalBars.map((m) => (
            <div className="progress-row" key={m.symbol}>
              <div className="progress-head">
                <span style={{ fontWeight: 600 }}>{m.name}</span>
                <span className="mono" style={{ color: m.color, fontWeight: 700 }}>
                  {fmtId(m.pct, 1)}%
                </span>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{
                    width: `${Math.min(100, m.pct)}%`,
                    background: m.color,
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
            <h2 className="panel-title">
              <Award size={17} color="var(--accent-warning)" />
              <span>Komparasi Teknologi Daur Ulang Baterai EV</span>
            </h2>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="scada-table">
              <thead>
                <tr>
                  <th>Parameter</th>
                  <th>Pirometalurgi</th>
                  <th>Hidro Konvensional</th>
                  <th style={{ color: 'var(--accent-success)' }}>LITHIO-AI (Aktif)</th>
                </tr>
              </thead>
              <tbody>
                {comparisonRows.map((r) => (
                  <tr key={r.param}>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{r.param}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{r.pyro}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{r.manualHydro}</td>
                    <td className="mono" style={{ color: 'var(--accent-success)', fontWeight: 700 }}>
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
      name: '[Efluen Cair] Indikator pH Pascanetralisasi (NT-201)',
      value: `${fmtId(metrics.effluentPh, 2)}`,
      limit: `${fmtId(PP22_LIMITS.phMin, 1)} – ${fmtId(PP22_LIMITS.phMax, 1)} (Kontrol Cair)`,
      ok: metrics.effluentPh >= PP22_LIMITS.phMin && metrics.effluentPh <= PP22_LIMITS.phMax,
    },
    {
      name: '[Efluen Cair] Indikator EC Internal (AIT-202)',
      value: `${fmtId(metrics.effluentEc, 2)} mS/cm`,
      limit: `≤ ${fmtId(PP22_LIMITS.ecMaxMsCm, 1)} mS/cm (Kontrol Cair)`,
      ok: metrics.effluentEc <= PP22_LIMITS.ecMaxMsCm,
    },
    {
      name: '[Estimasi Model] Nikel Terlarut Efluen (Non-Sensor)',
      value: `${fmtId(metrics.effluentNiMgL, 2)} mg/L`,
      limit: `≤ ${fmtId(PP22_LIMITS.niMaxMgL, 1)} mg/L (Skenario Model)`,
      ok: metrics.effluentNiMgL <= PP22_LIMITS.niMaxMgL,
    },
    {
      name: '[Residu Padat] Estimasi Ni (Simulasi) — Bukan Hasil Uji TCLP',
      value: chemistry === 'LFP' ? 'Bebas Ni' : `${fmtId(metrics.tclpNiSimMgL, 2)} mg/L (Simulasi)`,
      limit: `Acuan TCLP-B Lamp. XI: ≤ ${fmtId(PP22_LIMITS.tclpNiMaxMgL, 1)} mg/L`,
      ok: metrics.tclpNiSimMgL <= PP22_LIMITS.tclpNiMaxMgL,
    },
  ];

  const annualLiCarbTons = fmtId((metrics.recoveredLiCarbKg * annualCapacityTons) / 1000, 1);
  const annualMetalsTons = fmtId((metrics.recoveredTransitionKg * annualCapacityTons) / 1000, 1);
  const annualCo2Tons = fmtId((metrics.co2SavedKgPerTon * annualCapacityTons) / 1000, 0);

  return (
    <div>
      <section className="two-col">
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">
              {metrics.interlockTriggered ? (
                <ShieldAlert size={17} color="var(--accent-danger)" />
              ) : (
                <ShieldCheck size={17} color="var(--accent-success)" />
              )}
              <span>Simulasi Indikator Proses &amp; Acuan PP No. 22/2021</span>
            </h2>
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
                <th>Parameter Simulasi</th>
                <th>Nilai Simulasi</th>
                <th>Ambang Acuan</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {complianceChecks.map((row) => (
                <tr key={row.name}>
                  <td style={{ fontWeight: 500 }}>{row.name}</td>
                  <td
                    className="mono"
                    style={{ color: row.ok ? 'var(--text-primary)' : 'var(--accent-danger)', fontWeight: 700 }}
                  >
                    {row.value}
                  </td>
                  <td className="mono" style={{ color: 'var(--text-muted)' }}>
                    {row.limit}
                  </td>
                  <td>
                    <span
                      className={`pill ${row.ok ? 'pill-emerald' : 'pill-rose'}`}
                      style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                    >
                      {row.ok ? 'DALAM BATAS' : 'TRIP'}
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
            <CheckCircle2
              size={16}
              color={metrics.interlockTriggered ? 'var(--accent-danger)' : 'var(--accent-success)'}
              style={{ flexShrink: 0 }}
            />
            <span>
              {metrics.interlockTriggered
                ? 'Skenario trip aktif: Katup XV-201 menutup jalur keluar & mengalihkan aliran ke Tangki Retensi TK-901.'
                : 'Simulasi fail-safe siaga pascanetralisasi. Kepatuhan baku mutu air limbah dan uji TCLP wajib diverifikasi di lab terakreditasi (Co tidak tercantum di TCLP-A/B Lampiran XI).'}
            </span>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">
              <Factory size={17} color="var(--accent-primary)" />
              <span>Proyeksi Skenario Sirkular (Ilustratif • Non-Eksperimental)</span>
            </h2>
            <span className="panel-badge mono">Umpan: {chemistry}</span>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14, alignItems: 'center' }}>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
              Skenario Skala Umpan (Ilustratif):
            </span>
            {[100, 500, 2000].map((cap) => (
              <button
                key={cap}
                aria-pressed={annualCapacityTons === cap}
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
                <span>Target Li₂CO₃ (Ilustratif)</span>
                <Leaf size={13} color="var(--accent-secondary)" />
              </div>
              <div className="sensor-val mono" style={{ color: 'var(--accent-secondary)' }}>
                {annualLiCarbTons} ton/thn
              </div>
              <div className="kpi-sub">{fmtId(metrics.recoveredLiCarbKg, 1)} kg / ton umpan</div>
            </div>

            <div className="sensor-box">
              <div className="sensor-name">
                <span>Fraksi Ni / Co / Mn (Ilustratif)</span>
                <Leaf size={13} color="var(--accent-success)" />
              </div>
              <div className="sensor-val mono" style={{ color: 'var(--accent-success)' }}>
                {annualMetalsTons} ton/thn
              </div>
              <div className="kpi-sub">{fmtId(metrics.recoveredTransitionKg, 1)} kg / ton umpan</div>
            </div>

            <div className="sensor-box">
              <div className="sensor-name">
                <span>Residu Stabilisasi Keramik</span>
                <Factory size={13} color="var(--accent-violet)" />
              </div>
              <div className="sensor-val mono" style={{ color: 'var(--accent-violet)', fontSize: '0.92rem' }}>
                Memerlukan Uji Lab
              </div>
              <div className="kpi-sub">Neraca massa &amp; TCLP PP 22/2021</div>
            </div>

            <div className="sensor-box">
              <div className="sensor-name">
                <span>Acuan LCA NMC (−39% GWP)</span>
                <ShieldCheck size={13} color="var(--accent-warning)" />
              </div>
              <div className="sensor-val mono" style={{ color: 'var(--accent-warning)' }}>
                {annualCo2Tons} tCO₂e
              </div>
              <div className="kpi-sub">Asumsi retensi DES: {fmtId(metrics.desReusePct, 1)}%</div>
            </div>
          </div>

          <div className="alarm-item" style={{ marginTop: 12 }}>
            Berbasis asumsi skenario (<span className="mono">T = {fmtId(tempC, 1)} °C</span>, viskositas{' '}
            <span className="mono">η = {fmtId(metrics.viscosityMpas, 2)} mPa·s</span>, simulasi Li{' '}
            <span className="mono">{fmtId(metrics.liRecovery, 1)}%</span>); angka di atas merupakan estimasi ilustratif
            sebelum verifikasi eksperimen DES dan TCLP.
          </div>
        </div>
      </section>
    </div>
  );
}
