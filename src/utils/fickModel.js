/**
 * LITHIO-AI Conceptual Simulation & Telemetry Model
 * Model konseptual (belum terhubung perangkat fisik / sensor laboratorium):
 * - Fick's First Law: J = -D * (dC/dx) dengan basis ekuivalen Li+ (M_Li = 6,941 g/mol)
 *   sehingga D [10^-10 m^2/s] * dC/dx [10^6 mol/m^4] = J * 10^-3 mol/(m^2·s) = J [mmol/(m^2·s)].
 * - Parameter D (koefisien difusi efektif) masih berupa ASUMSI SIMULASI yang memerlukan validasi DES.
 * - Acuan literatur: Ea_Li = 4,03 kJ/mol, Ea_Co = 7,80 kJ/mol (Zhao et al., 2024; sistem elektrokimia H2SO4),
 *   DES Asam Sitrat-Kolin Klorida 2:1 (Sitorus et al., 2025; Musovic et al., 2025).
 * - Ambang TCLP-B Lampiran XI PP No. 22/2021 memakai parameter Nikel (Ni <= 3,5 mg/L);
 *   Kobalt (Co) tidak tercantum sebagai parameter wajib TCLP-A/B Lampiran XI.
 */

export const LI_MOLAR_MASS = 6.941; // g/mol

export function fmtId(value, decimals) {
  const str = decimals !== undefined ? Number(value).toFixed(decimals) : String(value);
  return str.replace('.', ',');
}

export const FEEDSTOCK_PROFILES = {
  NMC: {
    label: 'NMC-811 Black Mass',
    description: 'Katoda nikel-mangan-kobalt (umpan prioritas LITHIO-AI)',
    liMax: 77.5,
    coMax: 79.9,
    mnMax: 80.0,
    niMax: 66.2,
    cSatBase: 28.5,
    maxFluxScale: 16,
    kgLiPerTon: 68,
    kgCoPerTon: 112,
    kgNiPerTon: 435,
    kgMnPerTon: 78,
  },
  LFP: {
    label: 'LFP Cathode Powder (Adaptasi)',
    description: 'Katoda Lithium Iron Phosphate (memerlukan optimasi terpisah; bebas Co/Ni/Mn)',
    liMax: 86.4,
    coMax: 0.0,
    mnMax: 0.0,
    niMax: 0.0,
    cSatBase: 19.8,
    maxFluxScale: 12,
    kgLiPerTon: 44,
    kgCoPerTon: 0,
    kgNiPerTon: 0,
    kgMnPerTon: 0,
  },
  MIXED: {
    label: 'Mixed NMC + LFP (Skenario Uji)',
    description: 'Simulasi umpan campuran black mass (membutuhkan pemisahan lanjutan)',
    liMax: 81.2,
    coMax: 76.5,
    mnMax: 77.0,
    niMax: 64.0,
    cSatBase: 24.4,
    maxFluxScale: 14,
    kgLiPerTon: 56,
    kgCoPerTon: 62,
    kgNiPerTon: 235,
    kgMnPerTon: 44,
  },
};

export const PP22_LIMITS = {
  phMin: 6.0,
  phMax: 9.0,
  ecMaxMsCm: 1.5, // Ambang indikator proses internal pascanetralisasi
  niMaxMgL: 0.5, // Indikator proses Nikel terlarut
  tclpNiMaxMgL: 3.5, // Baku mutu resmi TCLP-B Nikel (Ni) pada Lampiran XI PP No. 22/2021
};

export function computeLithioMetrics({
  tempC,
  waterWtPct,
  pulpDensityGL,
  elapsedMin,
  chemistry,
  anomalyMode,
  phaseTick = 0,
}) {
  const profile = FEEDSTOCK_PROFILES[chemistry] || FEEDSTOCK_PROFILES.NMC;
  const tempK = tempC + 273.15;
  const R = 8.314;

  // Variasi deterministik ringan untuk simulasi dinamika pencampuran sintetik
  const sensorWave = Math.sin(phaseTick * 0.72);
  const secondaryWave = Math.cos(phaseTick * 0.47);

  // Viskositas dinamik efektif DES (mPa·s) berbasis tren penurunan termal & pengenceran air
  const waterFactor = Math.exp(-0.072 * waterWtPct);
  const thermalViscosityFactor = Math.exp((26500 / R) * (1 / tempK - 1 / 313.15));
  const viscosityMpas = Math.max(1.8, 420 * waterFactor * thermalViscosityFactor);

  // Asumsi koefisien difusi efektif D (x 10^-10 m^2/s) pada simulasi DES
  const eaLi = 4030;
  const arrheniusFactor = Math.exp((-eaLi / R) * (1 / tempK - 1 / 363.15));
  const mobilityFactor = Math.min(2.2, Math.pow(8.5 / Math.max(1.8, viscosityMpas), 0.55));
  const diffCoeff = Number((4.85 * arrheniusFactor * mobilityFactor + sensorWave * 0.04).toFixed(2));

  // Pemodelan kejenuhan dan gradien konsentrasi lintas lapisan batas delta = 0,12 mm
  const cSat = profile.cSatBase * (0.85 + 0.003 * waterWtPct);
  const effectiveK = 0.0044 * (diffCoeff / 4.5) * (pulpDensityGL / 100);
  let progressFrac = 1 - Math.exp(-effectiveK * elapsedMin);

  if (anomalyMode === 'SATURATION') {
    progressFrac = Math.min(0.97, Math.max(progressFrac, 0.93));
  }

  const dissolvedConc = Number(Math.max(0.4, cSat * progressFrac + sensorWave * 0.14).toFixed(2));
  const concGradient = Number(Math.max(0.15, (cSat - dissolvedConc) / 0.12).toFixed(2)); // g/(L·mm)

  // Konversi konsisten secara dimensional ke basis molar Li+ (M_Li = 6,941 g/mol):
  // 1 g/(L·mm) = (1000 / 6,941) / 0,001 mol/m^4 = 144.071 mol/m^4 = 0,144071 x 10^6 mol/m^4
  const concGradient1e6 = Number(
    Math.max(0.02, (concGradient * (1000 / LI_MOLAR_MASS) * 1000) / 1e6).toFixed(2)
  );

  // Hukum Fick Pertama tanpa faktor pengali sebarang:
  // J [mol/(m^2·s)] = (D * 10^-10 m^2/s) * (concGradient1e6 * 10^6 mol/m^4) = (D * concGradient1e6) * 10^-4 mol/(m^2·s)
  // Dalam mmol/(m^2·s) (= 10^3 mmol/mol): J [mmol/(m^2·s)] = (D * concGradient1e6) / 10
  const fickFlux = Number(Math.max(0.05, (diffCoeff * concGradient1e6) / 10).toFixed(2));

  // Persentase kejenuhan pelarut ilustratif
  const saturationPct = Number(Math.min(99.5, progressFrac * 100).toFixed(1));
  const remainingFrac = Math.max(0.01, 1 - progressFrac);
  const timeToSaturationMin = Math.max(
    0,
    Math.round(-Math.log(0.05 / Math.max(0.051, remainingFrac)) / Math.max(0.0008, effectiveK))
  );

  // Indikator skenario pelindian ilustratif (acuan literatur Sitorus et al., 2025)
  const thermalPenalty = tempC > 92 ? (tempC - 92) * 1.4 : 0;
  const tempGain = Math.min(1.03, Math.max(0.45, (tempC - 30) / 58));
  const liRecovery = Number(
    Math.max(12, Math.min(96.5, profile.liMax * progressFrac * tempGain - thermalPenalty)).toFixed(1)
  );
  const coRecovery =
    profile.coMax > 0
      ? Number(Math.max(8, Math.min(95.0, profile.coMax * progressFrac * tempGain - thermalPenalty)).toFixed(1))
      : 0;
  const mnRecovery =
    profile.mnMax > 0
      ? Number(Math.max(8, Math.min(95.0, profile.mnMax * progressFrac * tempGain - thermalPenalty)).toFixed(1))
      : 0;
  const niRecovery =
    profile.niMax > 0
      ? Number(Math.max(6, Math.min(92.0, profile.niMax * progressFrac * tempGain - thermalPenalty)).toFixed(1))
      : 0;

  // Pembacaan sintetis sensor konseptual (referensi korelasi Song et al., 2025)
  const reactorPh = Number((2.1 + 0.55 * progressFrac + secondaryWave * 0.03).toFixed(2));
  const reactorEc = Number((18.5 + 31.2 * progressFrac + sensorWave * 0.45).toFixed(1));
  const reactorOrp = Number((385 - 65 * progressFrac + (tempC - 75) * 0.8 + sensorWave * 2.5).toFixed(0));
  const flowIn = Number((125.0 + secondaryWave * 0.6).toFixed(1));

  // Simulasi keluaran setelah unit netralisasi NT-201 sebelum katup interlock XV-201
  let effluentPh = Number((7.14 + (waterWtPct - 45) * 0.01 + secondaryWave * 0.03).toFixed(2));
  let effluentEc = Number((0.64 + saturationPct * 0.0025 + Math.abs(sensorWave) * 0.02).toFixed(2));
  let effluentNiMgL = 0.16;
  let effluentFlow = Number((121.4 + secondaryWave * 0.5).toFixed(1));

  if (anomalyMode === 'EFFLUENT_SPIKE') {
    effluentPh = 4.65;
    effluentEc = 3.42;
    effluentNiMgL = 3.6;
    effluentFlow = 0.0;
  } else if (anomalyMode === 'THERMAL_DRIFT') {
    effluentPh = 6.35;
    effluentEc = 1.12;
    effluentNiMgL = 0.34;
  }

  const interlockTriggered =
    effluentPh < PP22_LIMITS.phMin ||
    effluentPh > PP22_LIMITS.phMax ||
    effluentEc > PP22_LIMITS.ecMaxMsCm ||
    effluentNiMgL > PP22_LIMITS.niMaxMgL ||
    anomalyMode === 'EFFLUENT_SPIKE';

  const status = interlockTriggered
    ? 'INTERLOCK TRIP'
    : tempC > 92 || saturationPct >= 88
    ? 'PERINGATAN'
    : 'OPTIMAL';

  // Indikator konseptual ekonomi sirkular (skenario ilustratif, membutuhkan neraca massa & uji lab)
  const desReusePct = tempC > 92 ? 78.4 : Number((93.5 - Math.max(0, tempC - 82) * 0.4).toFixed(1));
  const recoveredLiCarbKg = Number((profile.kgLiPerTon * (liRecovery / 100) * 5.32).toFixed(1));
  const recoveredTransitionKg = Number(
    (
      profile.kgCoPerTon * (coRecovery / 100) +
      profile.kgNiPerTon * (niRecovery / 100) +
      profile.kgMnPerTon * (mnRecovery / 100)
    ).toFixed(1)
  );
  const co2SavedKgPerTon = Number((3900 * (liRecovery / 85) * (desReusePct / 92)).toFixed(0));
  const tclpNiSimMgL =
    chemistry === 'LFP'
      ? 0.0
      : anomalyMode === 'SATURATION'
      ? 1.45
      : 0.42;

  return {
    viscosityMpas: Number(viscosityMpas.toFixed(2)),
    diffCoeff,
    dissolvedConc,
    cSat: Number(cSat.toFixed(1)),
    maxFluxScale: profile.maxFluxScale,
    concGradient,
    concGradient1e6,
    fickFlux,
    saturationPct,
    timeToSaturationMin,
    liRecovery,
    coRecovery,
    mnRecovery,
    niRecovery,
    reactorPh,
    reactorEc,
    reactorOrp,
    flowIn,
    effluentPh,
    effluentEc,
    effluentNiMgL,
    effluentFlow,
    interlockTriggered,
    status,
    xgboostR2: 94.9,
    desReusePct,
    recoveredLiCarbKg,
    recoveredTransitionKg,
    co2SavedKgPerTon,
    tclpNiSimMgL,
  };
}

export function computeBoundaryLayerProfile(cSat, dissolvedConc) {
  const steps = 10;
  const deltaMm = 0.12;
  const points = [];
  for (let i = 0; i <= steps; i++) {
    const frac = i / steps;
    const xMm = Number((frac * deltaMm).toFixed(3));
    const conc = Number((cSat - (cSat - dissolvedConc) * frac).toFixed(2));
    points.push({ xMm, conc });
  }
  return points;
}

export function computeThermalSweep({ waterWtPct, pulpDensityGL, elapsedMin, chemistry }) {
  const temps = [45, 55, 65, 75, 80, 82, 86, 90, 94, 98];
  return temps.map((t) => {
    const m = computeLithioMetrics({
      tempC: t,
      waterWtPct,
      pulpDensityGL,
      elapsedMin: Math.max(120, elapsedMin),
      chemistry,
      anomalyMode: 'NORMAL',
      phaseTick: 0,
    });
    return {
      tempC: t,
      viscosity: m.viscosityMpas,
      diffCoeff: m.diffCoeff,
      liRecovery: m.liRecovery,
    };
  });
}

export function generateInitialHistory({ tempC, waterWtPct, pulpDensityGL, chemistry }) {
  const times = [18, 28, 38, 48, 58, 68, 78, 88, 98, 108, 118, 128, 138, 148, 158, 168];
  return times.map((t, idx) => {
    const rippleTemp = Number((tempC + Math.sin(idx * 0.9) * 0.45).toFixed(1));
    const m = computeLithioMetrics({
      tempC: rippleTemp,
      waterWtPct,
      pulpDensityGL,
      elapsedMin: t,
      chemistry,
      anomalyMode: 'NORMAL',
      phaseTick: idx,
    });
    return {
      t,
      tTotal: t,
      conc: m.dissolvedConc,
      flux: m.fickFlux,
      ec: m.reactorEc,
      temp: rippleTemp,
      ph: m.reactorPh,
      viscosity: m.viscosityMpas,
      diffCoeff: m.diffCoeff,
      saturationPct: m.saturationPct,
      liRecovery: m.liRecovery,
      coRecovery: m.coRecovery,
      interlock: m.interlockTriggered ? 'TRIP' : 'AMAN',
      cycleInjected: false,
    };
  });
}

/**
 * Forecast jangka pendek dinamika kejenuhan pelarut DES & fluks Fick I.
 * Catatan: menggunakan parameter asumsi simulasi (D, laju k) dan bukan data sensor fisik.
 */
export function computeProcessForecast({
  tempC,
  waterWtPct,
  pulpDensityGL,
  elapsedMin,
  chemistry,
  horizonMin = 180,
  swapThresholdPct = 90,
}) {
  const stepMin = 15;
  const steps = Math.max(4, Math.round(horizonMin / stepMin));
  const points = [];
  let swapOffsetMin = null;

  for (let i = 0; i <= steps; i++) {
    const offsetMin = i * stepMin;
    const tTarget = elapsedMin + offsetMin;
    const m = computeLithioMetrics({
      tempC,
      waterWtPct,
      pulpDensityGL,
      elapsedMin: tTarget,
      chemistry,
      anomalyMode: 'NORMAL',
      phaseTick: 0,
    });
    if (swapOffsetMin === null && m.saturationPct >= swapThresholdPct) {
      swapOffsetMin = offsetMin;
    }
    points.push({
      offsetMin,
      tTarget,
      saturationPct: m.saturationPct,
      dissolvedConc: m.dissolvedConc,
      cSat: m.cSat,
      fickFlux: m.fickFlux,
      liRecovery: m.liRecovery,
      coRecovery: m.coRecovery,
      niRecovery: m.niRecovery,
    });
  }

  const endPt = points[points.length - 1];
  return {
    points,
    swapOffsetMin,
    endSaturationPct: endPt ? endPt.saturationPct : 0,
    endFlux: endPt ? endPt.fickFlux : 0,
    endLiRecovery: endPt ? endPt.liRecovery : 0,
  };
}

/**
 * Forecast ilustratif ekosistem limbah baterai EV & serapan sirkular (2026–2045).
 * Berbasis jangkar literatur: penjualan BEV 2025 = 103.931 unit (Kompas.com, 2026),
 * jeda struktural 10–15 tahun menuju pertengahan 2030-an (IEA, 2026),
 * serta tolok ukur GWP -39% hidrometalurgi NMC (Stegemann & Gutsch, 2025).
 */
export function computeNationalForecast({
  scenario = 'moderat',
  bevGrowthPct = 35,
  domesticCapturePct = 45,
  chemistry = 'NMC',
}) {
  const profile = FEEDSTOCK_PROFILES[chemistry] || FEEDSTOCK_PROFILES.NMC;
  const scenarioFactor = scenario === 'akselerasi' ? 1.25 : scenario === 'konservatif' ? 0.78 : 1.0;
  const growthRate = bevGrowthPct / 100;
  const years = [];

  for (let yr = 2026; yr <= 2045; yr++) {
    const dt = yr - 2026;
    // Kurva logistik gelombang end-of-life EV yang mulai menanjak pertengahan 2030-an (jeda 10–15 tahun)
    const logisticWave = 1 / (1 + Math.exp(-0.42 * (yr - 2036.5)));
    const scrapBaseline = yr <= 2028 ? 0.08 + dt * 0.025 : 0.14;
    const bevScale = Math.pow(1 + growthRate * 0.22, Math.min(dt, 14));
    const eolWasteTons = Math.round(
      (650 * scrapBaseline + 4200 * logisticWave * bevScale) * scenarioFactor
    );

    // Kesiapan kapasitas domestik mengikuti 3 fase peta jalan (2026–2028 lab, 2029–2035 pilot, 2036–2045 skala nasional)
    let phase = '2026–2028: Uji Lab DES & AI';
    let readinessFrac = 0.04 + dt * 0.02;
    if (yr >= 2029 && yr <= 2035) {
      phase = '2029–2035: Uji Pilot Scrap Manufaktur';
      readinessFrac = 0.12 + ((yr - 2029) / 6) * (domesticCapturePct / 100) * 0.48;
    } else if (yr >= 2036) {
      phase = '2036–2045: Skala Nasional Indonesia Emas';
      readinessFrac =
        (domesticCapturePct / 100) * (0.52 + ((yr - 2036) / 9) * 0.48);
    }

    const capturedTons = Math.round(eolWasteTons * Math.min(0.85, readinessFrac));
    const liCarbTons = Number(((capturedTons * profile.kgLiPerTon * (profile.liMax / 100) * 5.32) / 1000).toFixed(1));
    const co2SavedTons = Math.round(capturedTons * 3.9 * (chemistry === 'LFP' ? 0.65 : 1.0));

    years.push({
      year: yr,
      phase,
      eolWasteTons,
      capturedTons,
      capturePct: Number(((capturedTons / Math.max(1, eolWasteTons)) * 100).toFixed(1)),
      liCarbTons,
      co2SavedTons,
    });
  }

  return years;
}
