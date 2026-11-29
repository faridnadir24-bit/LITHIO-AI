import React from 'react';

export function FickCurveChart({ history, cSat }) {
  const w = 440;
  const h = 185;
  const padL = 40;
  const padR = 16;
  const padT = 18;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const data = history.length > 0 ? history : [{ conc: 0, flux: 0 }];
  const maxC = Math.max(cSat * 1.1, 25);
  const maxJ = Math.max(...data.map((d) => d.flux), 18);

  const toX = (i) => padL + (i / Math.max(1, data.length - 1)) * plotW;
  const toYC = (c) => padT + plotH - (Math.min(c, maxC) / maxC) * plotH;
  const toYJ = (j) => padT + plotH - (Math.min(j, maxJ) / maxJ) * plotH;

  const concPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toYC(d.conc).toFixed(1)}`)
    .join(' ');
  const fluxPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toYJ(d.flux).toFixed(1)}`)
    .join(' ');
  const satY = toYC(cSat).toFixed(1);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', background: '#08111f', borderRadius: 10 }}>
      <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#334155" />
      <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="#334155" />

      {/* Saturation ceiling line */}
      <line x1={padL} y1={satY} x2={padL + plotW} y2={satY} stroke="#f59e0b" strokeDasharray="4 3" strokeWidth="1.3" />
      <text x={padL + 6} y={Number(satY) - 4} fill="#fbbf24" fontSize="9" fontFamily="JetBrains Mono">
        Titik Jenuh AI (C_sat = {cSat} g/L)
      </text>

      {data.length > 1 && (
        <>
          <path d={concPath} fill="none" stroke="#38bdf8" strokeWidth="2.4" />
          <path d={fluxPath} fill="none" stroke="#10b981" strokeWidth="2.0" strokeDasharray="3 2" />
        </>
      )}

      {/* Legend */}
      <rect x={padL + 175} y={padT + plotH + 6} width="10" height="3" fill="#38bdf8" />
      <text x={padL + 190} y={padT + plotH + 10} fill="#cbd5e1" fontSize="8.5">Konsentrasi Terlarut (g/L)</text>
      <rect x={padL + 305} y={padT + plotH + 6} width="10" height="3" fill="#10b981" />
      <text x={padL + 320} y={padT + plotH + 10} fill="#cbd5e1" fontSize="8.5">Fluks Fick (J)</text>

      <text x={padL - 6} y={padT + 8} textAnchor="end" fill="#94a3b8" fontSize="8.5" fontFamily="JetBrains Mono">
        {maxC.toFixed(0)}
      </text>
      <text x={padL - 6} y={padT + plotH} textAnchor="end" fill="#94a3b8" fontSize="8.5" fontFamily="JetBrains Mono">
        0
      </text>
    </svg>
  );
}

export function SensorTrendChart({ history }) {
  const w = 440;
  const h = 185;
  const padL = 40;
  const padR = 16;
  const padT = 18;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const data = history.length > 0 ? history : [{ ec: 20, temp: 80, ph: 2.3 }];
  const toX = (i) => padL + (i / Math.max(1, data.length - 1)) * plotW;
  const toYEc = (v) => padT + plotH - (Math.min(v, 60) / 60) * plotH;
  const toYTemp = (v) => padT + plotH - (Math.min(v, 100) / 100) * plotH;

  const ecPath = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toYEc(d.ec).toFixed(1)}`).join(' ');
  const tempPath = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toYTemp(d.temp).toFixed(1)}`).join(' ');

  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', background: '#08111f', borderRadius: 10 }}>
      <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#334155" />
      <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="#334155" />

      {[0.25, 0.5, 0.75].map((f) => (
        <line
          key={f}
          x1={padL}
          y1={padT + plotH * f}
          x2={padL + plotW}
          y2={padT + plotH * f}
          stroke="#1e293b"
          strokeDasharray="3 3"
        />
      ))}

      {data.length > 1 && (
        <>
          <path d={ecPath} fill="none" stroke="#a78bfa" strokeWidth="2.3" />
          <path d={tempPath} fill="none" stroke="#f59e0b" strokeWidth="2.0" />
        </>
      )}

      <rect x={padL + 165} y={padT + plotH + 6} width="10" height="3" fill="#a78bfa" />
      <text x={padL + 180} y={padT + plotH + 10} fill="#cbd5e1" fontSize="8.5">EC Reaktor (mS/cm)</text>
      <rect x={padL + 290} y={padT + plotH + 6} width="10" height="3" fill="#f59e0b" />
      <text x={padL + 305} y={padT + plotH + 10} fill="#cbd5e1" fontSize="8.5">Suhu Reaktor (°C)</text>

      <text x={padL - 6} y={padT + 8} textAnchor="end" fill="#94a3b8" fontSize="8.5" fontFamily="JetBrains Mono">
        Max
      </text>
      <text x={padL - 6} y={padT + plotH} textAnchor="end" fill="#94a3b8" fontSize="8.5" fontFamily="JetBrains Mono">
        0
      </text>
    </svg>
  );
}
