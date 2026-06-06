// ════════════════════════════════════════════════
// SEEDED RANDOM — reproducible simulated data
// ════════════════════════════════════════════════
function seedRand(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 4294967296;
  };
}

// ════════════════════════════════════════════════
// CANDLE GENERATION — historical + AI-predicted
// ════════════════════════════════════════════════
function generateCandles(stock, tf) {
  const rand = seedRand(stock.t.charCodeAt(0) * 100 + stock.t.charCodeAt(1) * 10 + tf.length);
  const counts = { '1D': 78, '5D': 160, '1M': 30, '3M': 90, '6M': 180, '1Y': 260 };
  const n      = counts[tf] || 130;
  const histN  = Math.floor(n * 0.85); // 85% History, 15% Forecast

  let price  = stock.p * (0.85 + rand() * 0.3);
  const vol  = stock.beta * 0.012 + rand() * 0.008;
  const trend = (rand() - 0.48) * 0.001;

  const data     = [];
  const now      = new Date();
  const msPerBar = { 
    '1D': 5 * 60000,           // 5 min
    '5D': 45 * 60000,          // 45 min
    '1M': 24 * 3600000,        // 1 day
    '3M': 24 * 3600000, 
    '6M': 24 * 3600000, 
    '1Y': 24 * 3600000 
  }[tf] || 86400000;

  for (let i = 0; i < n; i++) {
    const isHist = i < histN;
    const o      = price;
    const move   = (rand() - 0.48 + trend) * vol * price;
    const c      = Math.max(price + move, price * 0.5);
    const h      = Math.max(o, c) + rand() * vol * price * 0.5;
    const l      = Math.min(o, c) - rand() * vol * price * 0.5;
    const v      = Math.floor((rand() * 3 + 0.5) * 1e6);
    const t      = new Date(now.getTime() - (n - 1 - i) * msPerBar);
    data.push({ o, h, l, c, v, t, isPred: !isHist });
    price = c;
  }
  return data;
}

// ════════════════════════════════════════════════
// TECHNICAL INDICATORS
// ════════════════════════════════════════════════

/** Exponential Moving Average */
function calcEMA(data, period) {
  const k   = 2 / (period + 1);
  const res = [];
  let ema   = data[0];
  for (let i = 0; i < data.length; i++) {
    ema = i === 0 ? data[0] : data[i] * k + ema * (1 - k);
    res.push(ema);
  }
  return res;
}

/** Bollinger Bands  — returns array of {mid, up, dn} */
function calcBB(closes, period = 20, mult = 2) {
  return closes.map((_, i) => {
    if (i < period - 1) return { mid: closes[i], up: closes[i], dn: closes[i] };
    const sl  = closes.slice(i - period + 1, i + 1);
    const m   = sl.reduce((a, b) => a + b, 0) / period;
    const std = Math.sqrt(sl.reduce((a, b) => a + (b - m) ** 2, 0) / period);
    return { mid: m, up: m + mult * std, dn: m - mult * std };
  });
}

/** Relative Strength Index */
function calcRSI(closes, period = 14) {
  const res = Array(period).fill(50);
  for (let i = period; i < closes.length; i++) {
    const sl = closes.slice(i - period, i + 1);
    let gains = 0, losses = 0;
    for (let j = 1; j < sl.length; j++) {
      const d = sl[j] - sl[j - 1];
      d > 0 ? (gains += d) : (losses += -d);
    }
    const rs = gains / (losses || 0.001);
    res.push(100 - 100 / (1 + rs));
  }
  return res;
}

/** MACD — returns {macd, signal, hist} */
function calcMACD(closes) {
  const ema12  = calcEMA(closes, 12);
  const ema26  = calcEMA(closes, 26);
  const macd   = closes.map((_, i) => ema12[i] - ema26[i]);
  const signal = calcEMA(macd, 9);
  const hist   = macd.map((m, i) => m - signal[i]);
  return { macd, signal, hist };
}

/** VWAP — Volume Weighted Average Price */
function calcVWAP(data) {
  let cumVP = 0, cumV = 0;
  return data.map(d => {
    const tp = (d.h + d.l + d.c) / 3;
    cumVP += tp * d.v;
    cumV  += d.v;
    return cumVP / cumV;
  });
}

/** Average True Range */
function calcATR(data, period = 14) {
  const trs = data.map((d, i) => {
    if (i === 0) return d.h - d.l;
    return Math.max(d.h - d.l, Math.abs(d.h - data[i - 1].c), Math.abs(d.l - data[i - 1].c));
  });
  return trs.slice(-period).reduce((a, b) => a + b, 0) / period;
}