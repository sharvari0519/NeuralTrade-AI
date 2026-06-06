// ════════════════════════════════════════════════
// CANVAS SETUP
// ════════════════════════════════════════════════
const canvas = document.getElementById('mainCanvas');
const ctx    = canvas.getContext('2d');
let crossX   = null, crossY = null, hoverIdx = null;

function resizeCanvas() {
  const wrap   = document.getElementById('canvWrap');
  canvas.width  = wrap.clientWidth  * devicePixelRatio;
  canvas.height = wrap.clientHeight * devicePixelRatio;
  canvas.style.width  = wrap.clientWidth  + 'px';
  canvas.style.height = wrap.clientHeight + 'px';
  drawChart();
}

// ════════════════════════════════════════════════
// MAIN CHART RENDERER
// ════════════════════════════════════════════════
function drawChart() {
  const W   = canvas.width, H = canvas.height;
  const dpr = devicePixelRatio;
  const pad = { t: 20 * dpr, r: 80 * dpr, b: 30 * dpr, l: 8 * dpr };
  const cW  = W - pad.l - pad.r;
  const cH  = H - pad.t - pad.b;

  ctx.clearRect(0, 0, W, H);
  if (!candles.length) return;

  const closes = candles.map(c => c.c);
  const bb     = calcBB(closes);
  const ema9   = calcEMA(closes, 9);
  const ema21  = calcEMA(closes, 21);
  const vwap   = calcVWAP(candles);

  // Price range (include BB for scale)
  let mn = Infinity, mx = -Infinity;
  candles.forEach((c, i) => {
    mn = Math.min(mn, c.l, bb[i].dn);
    mx = Math.max(mx, c.h, bb[i].up);
  });
  const pad_p = (mx - mn) * 0.05;
  mn -= pad_p; mx += pad_p;

  const priceToY = p  => pad.t + (1 - (p - mn) / (mx - mn)) * cH;
  const candleW  = Math.max(2 * dpr, cW / candles.length * 0.65);
  const barGap   = cW / candles.length;
  const xOf      = i  => pad.l + (i + 0.5) * barGap;

  // ── Background grid ──
  ctx.strokeStyle = 'rgba(0,212,255,0.05)';
  ctx.lineWidth   = dpr;
  for (let i = 0; i <= 6; i++) {
    const y = pad.t + i * (cH / 6);
    ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + cW, y); ctx.stroke();
    const price = mn + (1 - i / 6) * (mx - mn);
    ctx.fillStyle  = 'rgba(136,153,187,0.7)';
    ctx.font       = `${9 * dpr}px JetBrains Mono`;
    ctx.textAlign  = 'left';
    ctx.fillText('₹' + price.toFixed(2), pad.l + cW + 4 * dpr, y + 3 * dpr);
  }
  for (let i = 0; i <= 8; i++) {
    const x = pad.l + i * (cW / 8);
    ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, pad.t + cH); ctx.stroke();
  }

  // ── Bollinger Bands ──
  if (indicators.bb) {
    // Upper band
    ctx.beginPath();
    candles.forEach((c, i) => { const x = xOf(i), y = priceToY(bb[i].up); i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); });
    ctx.strokeStyle = 'rgba(167,139,250,0.7)'; ctx.lineWidth = dpr; ctx.stroke();

    // Mid band (dashed)
    ctx.beginPath();
    candles.forEach((c, i) => { const x = xOf(i), y = priceToY(bb[i].mid); i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); });
    ctx.strokeStyle = 'rgba(167,139,250,0.35)'; ctx.setLineDash([4 * dpr, 4 * dpr]); ctx.stroke(); ctx.setLineDash([]);

    // Lower band
    ctx.beginPath();
    candles.forEach((c, i) => { const x = xOf(i), y = priceToY(bb[i].dn); i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); });
    ctx.strokeStyle = 'rgba(167,139,250,0.7)'; ctx.lineWidth = dpr; ctx.stroke();

    // BB fill area
    ctx.beginPath();
    candles.forEach((c, i) => { const x = xOf(i), y = priceToY(bb[i].up); i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); });
    candles.slice().reverse().forEach((c, i) => {
      const ri = candles.length - 1 - i;
      ctx.lineTo(xOf(ri), priceToY(bb[ri].dn));
    });
    ctx.closePath();
    ctx.fillStyle = 'rgba(124,58,237,0.04)'; ctx.fill();
  }

  // ── EMA lines ──
  if (indicators.ema) {
    [[ema9, 'rgba(245,158,11,0.8)'], [ema21, 'rgba(59,130,246,0.8)']].forEach(([ema, col]) => {
      ctx.beginPath();
      candles.forEach((c, i) => { const x = xOf(i), y = priceToY(ema[i]); i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); });
      ctx.strokeStyle = col; ctx.lineWidth = 1.5 * dpr; ctx.stroke();
    });
  }

  // ── VWAP ──
  if (indicators.vwap) {
    ctx.beginPath();
    candles.forEach((c, i) => { const x = xOf(i), y = priceToY(vwap[i]); i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); });
    ctx.strokeStyle = 'rgba(0,229,255,0.8)'; ctx.lineWidth = 1.5 * dpr;
    ctx.setLineDash([6 * dpr, 3 * dpr]); ctx.stroke(); ctx.setLineDash([]);
  }

  // ── Support / Resistance ──
  if (indicators.sr) {
    const highs = candles.map(c => c.h).sort((a, b) => b - a);
    const lows  = candles.map(c => c.l).sort((a, b) => a - b);
    const res   = highs[Math.floor(highs.length * 0.1)];
    const sup   = lows[Math.floor(lows.length  * 0.1)];
    [res, sup].forEach((lvl, j) => {
      const y = priceToY(lvl);
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + cW, y);
      ctx.strokeStyle = j === 0 ? 'rgba(255,56,96,0.5)' : 'rgba(0,230,118,0.5)';
      ctx.lineWidth   = dpr; ctx.setLineDash([8 * dpr, 4 * dpr]); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle   = j === 0 ? 'rgba(255,56,96,0.8)' : 'rgba(0,230,118,0.8)';
      ctx.font        = `${8 * dpr}px JetBrains Mono`;
      ctx.fillText((j === 0 ? 'RES ' : 'SUP ') + '₹' + lvl.toFixed(2), pad.l + cW + 4 * dpr, y - 2 * dpr);
    });
  }

  // ── Candles ──
  candles.forEach((c, i) => {
    if (c.isPred && !indicators.pred) return; // SKIP if predicted and toggle is off

    const x  = xOf(i);
    const oY = priceToY(c.o), cY = priceToY(c.c);
    const hY = priceToY(c.h), lY = priceToY(c.l);
    const bull = c.c >= c.o;

    if (c.isPred && indicators.pred) {
      // — Predicted candles: translucent, glowing, dashed border —
      const predFill   = bull ? 'rgba(0,255,157,0.45)'  : 'rgba(255,100,130,0.45)';
      const predStroke = bull ? 'rgba(0,255,200,0.9)'   : 'rgba(255,80,110,0.9)';

      ctx.shadowColor = bull ? 'rgba(0,255,157,0.8)' : 'rgba(255,80,110,0.8)';
      ctx.shadowBlur  = 12 * dpr;

      ctx.beginPath(); ctx.moveTo(x, hY); ctx.lineTo(x, lY);
      ctx.strokeStyle = predStroke; ctx.lineWidth = dpr; ctx.stroke();

      const bTop = Math.min(oY, cY), bH = Math.max(Math.abs(cY - oY), 2 * dpr);
      ctx.setLineDash([3 * dpr, 2 * dpr]);
      ctx.strokeStyle = predStroke; ctx.lineWidth = 1.5 * dpr;
      ctx.fillStyle   = predFill;
      ctx.fillRect(x - candleW / 2, bTop, candleW, bH);
      ctx.strokeRect(x - candleW / 2, bTop, candleW, bH);
      ctx.setLineDash([]); ctx.shadowBlur = 0;

    } else {
      // — Historical candles: solid 3-D style —
      ctx.shadowBlur = 0;

      // Wick
      ctx.beginPath(); ctx.moveTo(x, hY); ctx.lineTo(x, lY);
      ctx.strokeStyle = bull ? 'rgba(0,230,118,0.7)' : 'rgba(255,56,96,0.7)';
      ctx.lineWidth   = dpr; ctx.stroke();

      const bTop  = Math.min(oY, cY), bH = Math.max(Math.abs(cY - oY), 2 * dpr);
      const sideW = Math.min(candleW * 0.35, 8 * dpr);

      // 3-D side face
      ctx.fillStyle = bull ? 'rgba(0,180,90,0.6)' : 'rgba(200,30,60,0.6)';
      ctx.beginPath();
      ctx.moveTo(x + candleW / 2, bTop + 2 * dpr);
      ctx.lineTo(x + candleW / 2 + sideW, bTop - 2 * dpr);
      ctx.lineTo(x + candleW / 2 + sideW, bTop + bH - 2 * dpr);
      ctx.lineTo(x + candleW / 2, bTop + bH);
      ctx.closePath(); ctx.fill();

      // 3-D top face
      ctx.fillStyle = bull ? 'rgba(0,255,120,0.5)' : 'rgba(255,100,120,0.5)';
      ctx.beginPath();
      ctx.moveTo(x - candleW / 2, bTop);
      ctx.lineTo(x - candleW / 2 + sideW, bTop - 4 * dpr);
      ctx.lineTo(x + candleW / 2 + sideW, bTop - 4 * dpr);
      ctx.lineTo(x + candleW / 2, bTop);
      ctx.closePath(); ctx.fill();

      // Main body gradient
      const grad = ctx.createLinearGradient(x - candleW / 2, bTop, x + candleW / 2, bTop + bH);
      if (bull) { grad.addColorStop(0, 'rgba(0,255,120,0.95)');  grad.addColorStop(1, 'rgba(0,180,80,0.85)');  }
      else       { grad.addColorStop(0, 'rgba(255,80,100,0.95)'); grad.addColorStop(1, 'rgba(200,20,50,0.85)'); }
      ctx.fillStyle = grad;
      ctx.fillRect(x - candleW / 2, bTop, candleW, bH);
    }
  });

  // ── Crosshair ──
  if (crossX !== null) {
    ctx.strokeStyle = 'rgba(0,212,255,0.4)'; ctx.lineWidth = dpr; ctx.setLineDash([4 * dpr, 4 * dpr]);
    ctx.beginPath(); ctx.moveTo(crossX, pad.t); ctx.lineTo(crossX, pad.t + cH); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(pad.l, crossY); ctx.lineTo(pad.l + cW, crossY); ctx.stroke();
    ctx.setLineDash([]);
    const pr = mn + (1 - (crossY - pad.t) / cH) * (mx - mn);
    ctx.fillStyle = 'rgba(0,212,255,0.9)';
    ctx.fillRect(pad.l + cW, crossY - 9 * dpr, 75 * dpr, 18 * dpr);
    ctx.fillStyle = '#000'; ctx.font = `bold ${9 * dpr}px JetBrains Mono`; ctx.textAlign = 'left';
    ctx.fillText('₹' + pr.toFixed(2), pad.l + cW + 4 * dpr, crossY + 3 * dpr);
  }

  // ── Time axis labels ──
  ctx.fillStyle = 'rgba(68,85,119,0.9)'; ctx.font = `${9 * dpr}px JetBrains Mono`; ctx.textAlign = 'center';
  const step = Math.ceil(candles.length / 8);
  for (let i = 0; i < candles.length; i += step) {
    const x = xOf(i), d = candles[i].t;
    const label = currentTF === '1D'
      ? `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`
      : `${d.getMonth() + 1}/${d.getDate()}`;
    ctx.fillText(label, x, pad.t + cH + 18 * dpr);
  }

  // ── Update OHLCV bar ──
  const displayIdx = (crossX !== null && typeof hoverIdx !== 'undefined' && hoverIdx !== null) ? hoverIdx : candles.length - 1;
  const target     = candles[displayIdx];
  const lastReal   = candles.filter(c => !c.isPred).slice(-1)[0] || candles[candles.length - 1];
  
  document.getElementById('ohlcv-o').textContent  = '₹' + target.o.toFixed(2);
  document.getElementById('ohlcv-h').textContent  = '₹' + target.h.toFixed(2);
  document.getElementById('ohlcv-l').textContent  = '₹' + target.l.toFixed(2);
  document.getElementById('ohlcv-c').textContent  = '₹' + target.c.toFixed(2);
  document.getElementById('ohlcv-v').textContent  = fmtVol(target.v);
  document.getElementById('ohlcv-av').textContent = fmtVol(Math.round(candles.reduce((a, c) => a + c.v, 0) / candles.length));
  
  document.getElementById('ohlcv-e9').textContent  = '₹' + ema9[displayIdx].toFixed(2);
  document.getElementById('ohlcv-e21').textContent = '₹' + ema21[displayIdx].toFixed(2);
  document.getElementById('ohlcv-bbu').textContent = '₹' + bb[displayIdx].up.toFixed(2);
  document.getElementById('ohlcv-bbl').textContent = '₹' + bb[displayIdx].dn.toFixed(2);

  // ── Update key metrics based on current view/hover ──
  const rsi    = calcRSI(closes);
  const atr    = calcATR(candles);
  const rsiVal = rsi[displayIdx] || 50;
  const mn52   = Math.min(...candles.map(c => c.l));
  const mx52   = Math.max(...candles.map(c => c.h));

  document.getElementById('s52h').textContent  = '₹' + mx52.toFixed(2);
  document.getElementById('s52l').textContent  = '₹' + mn52.toFixed(2);
  document.getElementById('sRsi').textContent  = rsiVal.toFixed(1);
  document.getElementById('sAtr').textContent  = '₹' + atr.toFixed(2);
  document.getElementById('sMcap').textContent = currentStock.mc;
  document.getElementById('sPe').textContent   = currentStock.pe ? currentStock.pe.toFixed(1) : '—';
  document.getElementById('sBeta').textContent = currentStock.beta.toFixed(2);
  document.getElementById('sDiv').textContent  = currentStock.div;

  // ── Patterns, targets, flow ──
  detectPatterns(candles.slice(0, displayIdx + 1), rsiVal, ema9, ema21, bb);
  drawTargets(target.c);
  drawFlow();
}

// ════════════════════════════════════════════════
// FEAR & GREED GAUGE
// ════════════════════════════════════════════════
function drawGauge(val) {
  const c  = document.getElementById('gaugeCanvas');
  const x  = c.getContext('2d');
  const W  = c.width, H = c.height;
  x.clearRect(0, 0, W, H);

  const cx = W / 2, cy = H - 16, r = H - 30;
  const startA = Math.PI, endA = 0;

  // Background track
  x.beginPath(); x.arc(cx, cy, r, startA, endA);
  x.strokeStyle = 'rgba(255,255,255,0.06)'; x.lineWidth = 16; x.stroke();

  // Coloured arc
  const pct  = val / 100;
  const grad = x.createLinearGradient(cx - r, cy, cx + r, cy);
  grad.addColorStop(0,    '#ff3860');
  grad.addColorStop(0.35, '#f59e0b');
  grad.addColorStop(0.65, '#22c55e');
  grad.addColorStop(1,    '#00ff9d');
  x.beginPath(); x.arc(cx, cy, r, startA, startA + (endA - startA) * pct);
  x.strokeStyle = grad; x.lineWidth = 16; x.lineCap = 'round'; x.stroke();

  // Needle
  const needleA = startA + pct * Math.PI;
  x.save(); x.translate(cx, cy); x.rotate(needleA - Math.PI / 2);
  x.beginPath(); x.moveTo(0, r - 20); x.lineTo(-4, 0); x.lineTo(4, 0); x.closePath();
  x.fillStyle = 'rgba(255,255,255,0.9)'; x.fill();
  x.restore();

  // Centre dot
  x.beginPath(); x.arc(cx, cy, 6, 0, Math.PI * 2);
  x.fillStyle = 'rgba(255,255,255,0.8)'; x.fill();

  // Axis labels
  x.fillStyle = 'rgba(68,85,119,0.8)'; x.font = 'bold 9px JetBrains Mono'; x.textAlign = 'center';
  ['FEAR', 'NEUTRAL', 'GREED'].forEach((lbl, j) => { x.fillText(lbl, cx - r + j * r, cy + 12); });

  // DOM update
  const labels = ['EXTREME FEAR', 'FEAR', 'NEUTRAL', 'GREED', 'EXTREME GREED'];
  const colors = ['#ff3860', '#f97316', '#f59e0b', '#22c55e', '#00ff9d'];
  const idx    = val < 20 ? 0 : val < 40 ? 1 : val < 60 ? 2 : val < 80 ? 3 : 4;
  document.getElementById('gaugeNum').textContent   = val;
  document.getElementById('gaugeNum').style.color   = colors[idx];
  document.getElementById('gaugeLbl').textContent   = labels[idx];
}

// ════════════════════════════════════════════════
// PATTERN RECOGNITION
// ════════════════════════════════════════════════
function detectPatterns(data, rsi, ema9, ema21, bb) {
  const pats = [];
  const n    = data.length, last = data[n - 1];
  const closes = data.map(d => d.c);

  if (ema9[n - 1] > ema21[n - 1] && ema9[n - 3] < ema21[n - 3])
    pats.push({ name: 'Golden Cross',   type: 'bull',    conf: 88, desc: 'EMA9 crossed above EMA21' });

  if (ema9[n - 1] < ema21[n - 1] && ema9[n - 3] > ema21[n - 3])
    pats.push({ name: 'Death Cross',    type: 'bear',    conf: 85, desc: 'EMA9 crossed below EMA21' });

  if (rsi < 32) pats.push({ name: 'Oversold (RSI)',  type: 'bull',    conf: 72, desc: `RSI at ${rsi.toFixed(0)} — bounce likely` });
  if (rsi > 70) pats.push({ name: 'Overbought (RSI)',type: 'bear',    conf: 74, desc: `RSI at ${rsi.toFixed(0)} — pullback likely` });

  const bbl     = bb[n - 1];
  const bbWidth = (bbl.up - bbl.dn) / bbl.mid;
  if (bbWidth < 0.04) pats.push({ name: 'BB Squeeze', type: 'neutral', conf: 80, desc: 'Volatility contraction — breakout imminent' });

  const slope = closes[n - 1] - closes[n - 15];
  pats.push(slope > 0
    ? { name: 'Uptrend',   type: 'bull', conf: 76, desc: 'Price making higher highs' }
    : { name: 'Downtrend', type: 'bear', conf: 71, desc: 'Price making lower lows'  });

  const body = Math.abs(last.c - last.o), range = last.h - last.l;
  if (body / range < 0.15)
    pats.push({ name: 'Doji',   type: 'neutral', conf: 65, desc: 'Indecision candle at key level' });
  else if (body / range < 0.25 && last.c > last.o && (last.h - last.c) < body * 0.3)
    pats.push({ name: 'Hammer', type: 'bull',    conf: 78, desc: 'Bullish reversal signal' });

  document.getElementById('patsDiv').innerHTML = pats.slice(0, 5).map(p => {
    const col = p.type === 'bull' ? 'var(--bull)' : p.type === 'bear' ? 'var(--bear)' : '#f59e0b';
    const bg  = p.type === 'bull' ? 'rgba(0,230,118,.12)' : p.type === 'bear' ? 'rgba(255,56,96,.12)' : 'rgba(245,158,11,.12)';
    return `<div class="pat-item" style="border-color:${col}">
      <div>
        <div style="font-size:11px;font-weight:600;color:${col}">${p.name}</div>
        <div style="font-size:9px;color:var(--text3);margin-top:2px">${p.desc}</div>
      </div>
      <div class="pat-conf" style="background:${bg};color:${col}">${p.conf}%</div>
    </div>`;
  }).join('');
}

// ════════════════════════════════════════════════
// PRICE TARGETS
// ════════════════════════════════════════════════
function drawTargets(price) {
  const tgts = [
    { lbl: 'Bear Target', val: price * 0.92, col: 'var(--bear)',              pct: -8 },
    { lbl: 'Support',     val: price * 0.96, col: 'rgba(255,140,60,1)',        pct: -4 },
    { lbl: 'Current',     val: price,         col: 'var(--text)',              pct:  0 },
    { lbl: 'Resistance',  val: price * 1.05, col: 'rgba(100,200,255,1)',       pct:  5 },
    { lbl: 'Bull Target', val: price * 1.14, col: 'var(--bull)',               pct: 14 },
  ];
  document.getElementById('targetsDiv').innerHTML = tgts.map(t => `
    <div class="tgt-row">
      <div style="font-size:10px;color:${t.col};width:76px">${t.lbl}</div>
      <div class="tgt-bar-wrap">
        <div class="tgt-bar" style="width:${50 + t.pct * 2}%;background:${t.col};opacity:.7"></div>
      </div>
      <div style="font-size:11px;font-weight:600;color:${t.col};white-space:nowrap">₹${t.val.toFixed(2)}</div>
    </div>
  `).join('');
}

// ════════════════════════════════════════════════
// OPTIONS FLOW (SIMULATED)
// ════════════════════════════════════════════════
function drawFlow() {
  const price = currentStock.p;
  const items = [
    { type: 'call', strike: (price * 1.05).toFixed(0), exp: '2W', prem: '₹2.4Cr', sent: 'Bullish' },
    { type: 'put',  strike: (price * 0.95).toFixed(0), exp: '1W', prem: '₹1.8Cr', sent: 'Bearish' },
    { type: 'call', strike: (price * 1.10).toFixed(0), exp: '1M', prem: '₹3.1Cr', sent: 'Bullish' },
    { type: 'put',  strike: (price * 0.90).toFixed(0), exp: '3M', prem: '₹0.9Cr', sent: 'Bearish' },
  ];
  document.getElementById('flowDiv').innerHTML = items.map(it => `
    <div class="flow-row ${it.type}">
      <div>
        <div style="font-weight:600;color:${it.type === 'call' ? 'var(--bull)' : 'var(--bear)'}">${it.type.toUpperCase()} ₹${it.strike}</div>
        <div style="color:var(--text3);margin-top:2px">Exp: ${it.exp}</div>
      </div>
      <div style="text-align:right">
        <div style="font-weight:600">${it.prem}</div>
        <div style="color:${it.type === 'call' ? 'var(--bull)' : 'var(--bear)'};margin-top:2px">${it.sent}</div>
      </div>
    </div>
  `).join('');
}

// ════════════════════════════════════════════════
// CROSSHAIR & TOOLTIP
// ════════════════════════════════════════════════
canvas.addEventListener('mousemove', e => {
  const rect = canvas.getBoundingClientRect();
  const dpr  = devicePixelRatio;
  crossX = (e.clientX - rect.left) * dpr;
  crossY = (e.clientY - rect.top)  * dpr;

  const pad    = { t: 20 * dpr, r: 80 * dpr, b: 30 * dpr, l: 8 * dpr };
  const W      = canvas.width, H = canvas.height;
  const cW     = W - pad.l - pad.r;
  const barGap = cW / candles.length;
  const idx    = Math.floor((crossX - pad.l) / barGap);
  const tt     = document.getElementById('tooltip');

  if (idx >= 0 && idx < candles.length) {
    hoverIdx = idx;
    const c = candles[idx], d = c.t;
    document.getElementById('tt-date').textContent = `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
    document.getElementById('tt-o').textContent = '₹' + c.o.toFixed(2);
    document.getElementById('tt-h').textContent = '₹' + c.h.toFixed(2);
    document.getElementById('tt-l').textContent = '₹' + c.l.toFixed(2);
    document.getElementById('tt-c').textContent = '₹' + c.c.toFixed(2);
    document.getElementById('tt-v').textContent = fmtVol(c.v);
    const predRow = document.getElementById('tt-pred-row');
    if (c.isPred) { predRow.style.display = 'flex'; document.getElementById('tt-pred').textContent = 'PREDICTED'; }
    else predRow.style.display = 'none';

    const left = e.clientX > rect.width * 0.6 ? e.clientX - rect.left - 175 : e.clientX - rect.left + 15;
    tt.style.left = left + 'px'; tt.style.top = (e.clientY - rect.top + 10) + 'px';
    tt.style.display = 'block';
  } else {
    tt.style.display = 'none';
  }
  drawChart();
});

canvas.addEventListener('mouseleave', () => {
  crossX = null; crossY = null;
  document.getElementById('tooltip').style.display = 'none';
  drawChart();
});