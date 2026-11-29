/**
 * LITHIO-AI Physics & Predictive Telemetry Model
 * Grounded in:
 * - Fick's First Law: J = -D * (dC/dx)
 * - Residue layer diffusion control: Ea_Li = 4.03 kJ/mol, Ea_Co = 7.80 kJ/mol (Zhao et al., 2024)
 * - ChCl-Citric Acid DES viscosity drop via water addition & mild heating (Musovic et al., 2025; Sitorus et al., 2025)
 * - PP No. 22/2021 effluent safety interlock thresholds & TCLP solid residue gate
 */

export const FEEDSTOCK_PROFILES = {
  NMC: {
    label: 'NMC-811 Black Mass',
    description: 'Katoda nikel-mangan-kobalt (hilirisasi baterai EV Indonesia)',
    liMax: 77.5,
    coMax: 79.9,
    mnMax: 80.0,
    niMax: 66.2,
    cSatBase: 28.5,
    maxFluxScale: 165,
    kgLiPerTon: 68,
    kgCoPerTon: 112,
    kgNiPerTon: 435,
    kgMnPerTon: 78,
  },
  LFP: {
    label: 'LFP Cathode Powder',
    description: 'Katoda Lithium Iron Phosphate (dominan EV penumpang massal)',
    liMax: 86.4,
    coMax: 0.0,
    mnMax: 0.0,
    niMax: 0.0,
    cSatBase: 19.8,
    maxFluxScale: 120,
    kgLiPerTon: 44,
    kgCoPerTon: 0,
    kgNiPerTon: 0,
    kgMnPerTon: 0,
  },
  MIXED: {
    label: 'Mixed NMC + LFP Stream',
    description: 'Umpan campuran black mass industri daur ulang nasional',
    liMax: 81.2,
    coMax: 76.5,
    mnMax: 77.0,
    niMax: 64.0,
    cSatBase: 24.4,
    maxFluxScale: 145,
    kgLiPerTon: 56,
    kgCoPerTon: 62,
    kgNiPerTon: 235,
    kgMnPerTon: 44,
  },
};

export const PP22_LIMITS = {
  phMin: 6.0,
  phMax: 9.0,
  ecMaxMsCm: 1.5,
  coMaxMgL: 0.4,
  niMaxMgL: 0.5,
  tclpLiMaxMgL: 5.0,
  tclpCoMaxMgL: 1.0,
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

  // Deterministic micro-oscillation representing inline impeller turbulence & OES telemetry sampling
  const sensorWave = Math.sin(phaseTick * 0.72);
  const secondaryWave = Math.cos(phaseTick * 0.47);

  // Effective DES dynamic viscosity (mPa·s)
  const waterFactor = Math.exp(-0.072 * waterWtPct);
  const thermalViscosityFactor = Math.exp((26500 / R) * (1 / tempK - 1 / 313.15));
  const viscosityMpas = Math.max(1.8, 420 * waterFactor * thermalViscosityFactor);

  // Arrhenius diffusion coefficient D (x 10^-10 m^2/s), anchored at Ea_Li = 4030 J/mol
  const eaLi = 4030;
  const arrheniusFactor = Math.exp((-eaLi / R) * (1 / tempK - 1 / 363.15));
  const mobilityFactor = Math.min(2.2, Math.pow(8.5 / Math.max(1.8, viscosityMpas), 0.55));
  const diffCoeff = Number((4.85 * arrheniusFactor * mobilityFactor + sensorWave * 0.04).toFixed(2));

  // Saturation & concentration gradient modeling across boundary thickness delta = 0.12 mm
  const cSat = profile.cSatBase * (0.85 + 0.003 * waterWtPct);
  const effectiveK = 0.0044 * (diffCoeff / 4.5) * (pulpDensityGL / 100);
  let progressFrac = 1 - Math.exp(-effectiveK * elapsedMin);

  if (anomalyMode === 'SATURATION') {
    progressFrac = Math.min(0.97, Math.max(progressFrac, 0.93));
  }

  const dissolvedConc = Number(Math.max(0.4, cSat * progressFrac + sensorWave * 0.14).toFixed(2));
  const concGradient = Number(Math.max(0.15, (cSat - dissolvedConc) / 0.12).toFixed(2));

  // Fick Flux J = D * dC/dx (mmol/m²·s)
  const fickFlux = Number(Math.max(0.5, diffCoeff * concGradient * 0.085 + secondaryWave * 0.65).toFixed(2));

  // Saturation capacity %
  const saturationPct = Number(Math.min(99.5, progressFrac * 100).toFixed(1));
  const remainingFrac = Math.max(0.01, 1 - progressFrac);
  const timeToSaturationMin = Math.max(
    0,
    Math.round(-Math.log(0.05 / Math.max(0.051, remainingFrac)) / Math.max(0.0008, effectiveK))
  );

  // Target metal extraction efficiency (XGBoost surrogate response)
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

  // Inline reactor & effluent sensor readings (Song et al., 2025)
  const reactorPh = Number((2.1 + 0.55 * progressFrac + secondaryWave * 0.03).toFixed(2));
  const reactorEc = Number((18.5 + 31.2 * progressFrac + sensorWave * 0.45).toFixed(1));
  const reactorOrp = Number((385 - 65 * progressFrac + (tempC - 75) * 0.8 + sensorWave * 2.5).toFixed(0));
  const flowIn = Number((125.0 + secondaryWave * 0.6).toFixed(1));

  // Treated effluent post-precipitation & neutralization (PP No. 22/2021 interlock)
  let effluentPh = Number((7.14 + (waterWtPct - 45) * 0.01 + secondaryWave * 0.03).toFixed(2));
  let effluentEc = Number((0.64 + saturationPct * 0.0025 + Math.abs(sensorWave) * 0.02).toFixed(2));
  let effluentCoMgL = 0.11;
  let effluentNiMgL = 0.16;
  let effluentFlow = Number((121.4 + secondaryWave * 0.5).toFixed(1));

  if (anomalyMode === 'EFFLUENT_SPIKE') {
    effluentPh = 4.65;
    effluentEc = 3.42;
    effluentCoMgL = 2.85;
    effluentNiMgL = 3.6;
    effluentFlow = 0.0;
  } else if (anomalyMode === 'THERMAL_DRIFT') {
    effluentPh = 6.35;
    effluentEc = 1.12;
    effluentCoMgL = 0.27;
    effluentNiMgL = 0.34;
  }

  const interlockTriggered =
    effluentPh < PP22_LIMITS.phMin ||
    effluentPh > PP22_LIMITS.phMax ||
    effluentEc > PP22_LIMITS.ecMaxMsCm ||
    effluentCoMgL > PP22_LIMITS.coMaxMgL ||
    effluentNiMgL > PP22_LIMITS.niMaxMgL ||
    anomalyMode === 'EFFLUENT_SPIKE';

  const status = interlockTriggered
    ? 'INTERLOCK TRIP'
    : tempC > 92 || saturationPct >= 88
    ? 'PERINGATAN'
    : 'OPTIMAL';

  // Circular economy & carbon footprint estimates (per 1.000 kg black mass throughput)
  const desReusePct = tempC > 92 ? 78.4 : Number((93.5 - Math.max(0, tempC - 82) * 0.4).toFixed(1));
  const recoveredLiCarbKg = Number((profile.kgLiPerTon * (liRecovery / 100) * 5.32).toFixed(1));
  const recoveredTransitionKg = Number(
    (
      profile.kgCoPerTon * (coRecovery / 100) +
      profile.kgNiPerTon * (niRecovery / 100) +
      profile.kgMnPerTon * (mnRecovery / 100)
    ).toFixed(1)
  );
  const ceramicAggregateKg = Number((1000 - (recoveredLiCarbKg / 5.32 + recoveredTransitionKg) * 0.72).toFixed(0));
  const co2SavedKgPerTon = Number((3900 * (liRecovery / 85) * (desReusePct / 92)).toFixed(0));
  const tclpCoMgL = anomalyMode === 'SATURATION' ? 0.62 : 0.24;

  return {
    viscosityMpas: Number(viscosityMpas.toFixed(2)),
    diffCoeff,
    dissolvedConc,
    cSat: Number(cSat.toFixed(1)),
    maxFluxScale: profile.maxFluxScale,
    concGradient,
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
    effluentCoMgL,
    effluentNiMgL,
    effluentFlow,
    interlockTriggered,
    status,
    xgboostR2: 94.9,
    desReusePct,
    recoveredLiCarbKg,
    recoveredTransitionKg,
    ceramicAggregateKg,
    co2SavedKgPerTon,
    tclpCoMgL,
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

/**
 * Generates an initial rolling batch history (16 samples spanning Cycle #1)
 * with realistic PID thermal ripple & inline mixing variation so curves render rich immediately.
 */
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
