// ════════════════════════════════════════════════
// APPLICATION STATE
// ════════════════════════════════════════════════
let currentStock = STOCKS[0];
let currentTF    = '1D';
let candles      = [];
let indicators   = { bb: true, ema: true, vwap: false, sr: false, pred: true };
let currentTab   = 'ALL';
let fgIndex      = 72;

// ════════════════════════════════════════════════
// STOCK LOADING & RENDERING
// ════════════════════════════════════════════════
const tabMap = { ALL: null, TECH: 'Technology', FIN: 'Finance', HLTH: 'Healthcare' };

function loadStock() {
  candles       = generateCandles(currentStock, currentTF);
  const last    = candles.filter(c => !c.isPred).slice(-1)[0];
  const prev    = candles.filter(c => !c.isPred).slice(-2, -1)[0];
  const chgPct  = ((last.c - prev.c) / prev.c * 100);
  const up      = chgPct >= 0;

  document.getElementById('symLabel').textContent    = currentStock.t;
  document.getElementById('priceLabel').textContent  = '₹' + last.c.toFixed(2);
  document.getElementById('chgBadge').textContent    = (up ? '▲' : ' ▼') + Math.abs(chgPct).toFixed(2) + '%';
  document.getElementById('chgBadge').className      = 'ch-badge ' + (up ? 'up' : 'dn');
  document.getElementById('sectorTag').textContent   = currentStock.s;

  // Deterministic signal for each stock × timeframe
  const rand    = seedRand(currentStock.t.charCodeAt(0) * 997 + currentTF.length);
  const signals = ['BUY', 'HOLD', 'SELL'];
  const sig     = signals[Math.floor(rand() * 3)];
  const conf    = Math.floor(rand() * 25 + 72);
  const sigBox  = document.getElementById('sigBox');
  sigBox.className = 'signal-box ' + sig;
  document.getElementById('sigIcon').textContent = sig === 'BUY' ? '▲' : sig === 'SELL' ? '▼' : '■';
  document.getElementById('sigText').textContent = sig;
  document.getElementById('sigConf').textContent = conf + '%';

  // Fear & Greed index varies per stock
  fgIndex = Math.floor(rand() * 60 + 20);
  drawGauge(fgIndex);

  // Refresh watchlist & chart
  renderList(STOCKS.filter(s => !tabMap[currentTab] || s.s === tabMap[currentTab]));
  drawChart();
}

// ════════════════════════════════════════════════
// WATCHLIST
// ════════════════════════════════════════════════
function renderList(stocks) {
  const div  = document.getElementById('stockList');
  const rand = seedRand(Date.now() % 9999);
  div.innerHTML = stocks.map(s => {
    const chg = (rand() - 0.48) * 4;
    const up  = chg >= 0;
    return `<div class="s-item${s.t === currentStock.t ? ' active' : ''}" onclick="selectStock('${s.t}')">
      <div class="s-left">
        <div class="tk">${s.t}</div>
        <div class="nm">${s.n}</div>
      </div>
      <div class="s-right">
        <div class="pr">₹${s.p.toFixed(2)}</div>
        <div class="ch ${up ? 'up' : 'dn'}">${up ? '▲' : '▼'}${Math.abs(chg).toFixed(2)}%</div>
      </div>
    </div>`;
  }).join('');
}

function selectStock(ticker) {
  currentStock = STOCKS.find(s => s.t === ticker) || STOCKS[0];
  loadStock();
}

function filterStocks(q) {
  q = q.toLowerCase();
  const filtered = STOCKS.filter(s => {
    const tabMatch = !tabMap[currentTab] || s.s === tabMap[currentTab];
    const qMatch   = !q || s.t.toLowerCase().includes(q) || s.n.toLowerCase().includes(q);
    return tabMatch && qMatch;
  });
  renderList(filtered);
}

function setTab(tab, el) {
  currentTab = tab;
  document.querySelectorAll('.sl-tab').forEach(e => e.classList.remove('active'));
  el.classList.add('active');
  filterStocks(document.getElementById('searchIn').value);
}

// ════════════════════════════════════════════════
// UI CONTROLS
// ════════════════════════════════════════════════
function setTF(tf, el) {
  currentTF = tf;
  document.querySelectorAll('.tf-btn').forEach(e => e.classList.remove('active'));
  el.classList.add('active');
  loadStock();
}

function toggleInd(id, el) {
  indicators[id] = !indicators[id];
  el.classList.toggle('active');
  drawChart();
}

// ════════════════════════════════════════════════
// TICKER TAPE
// ════════════════════════════════════════════════
function buildTicker() {
  const tape = document.getElementById('tape');
  const rand = seedRand(42);
  const items = STOCKS.slice(0, 30).map(s => {
    const chg = (rand() - 0.47) * 5;
    const up  = chg >= 0;
    return `<div class="tape-item">
      <span class="t">${s.t}</span>
      <span class="p">₹${s.p.toFixed(2)}</span>
      <span class="c ${up ? 'up' : 'dn'}">${up ? '+' : ''}${chg.toFixed(2)}%</span>
    </div>`;
  }).join('');
  tape.innerHTML = items + items; // doubled for seamless loop
}

// ════════════════════════════════════════════════
// LIVE CLOCK (IST)
// ════════════════════════════════════════════════
function updateClock() {
  const now = new Date();
  const h   = String(now.getHours()).padStart(2, '0');
  const m   = String(now.getMinutes()).padStart(2, '0');
  const s   = String(now.getSeconds()).padStart(2, '0');
  document.getElementById('clock').textContent = `${h}:${m}:${s} IST`;
}

// ════════════════════════════════════════════════
// UTILITY
// ════════════════════════════════════════════════
function fmtVol(v) {
  if (v >= 1e9) return (v / 1e9).toFixed(1) + 'B';
  if (v >= 1e6) return (v / 1e6).toFixed(1) + 'M';
  if (v >= 1e3) return (v / 1e3).toFixed(1) + 'K';
  return v.toString();
}

// ════════════════════════════════════════════════
// LIVE TICK ENGINE — Simulated Real-Time Movement
// ════════════════════════════════════════════════
let tickInterval = null;

function startLiveTicks() {
  if (tickInterval) clearInterval(tickInterval);
  
  tickInterval = setInterval(() => {
    if (!candles.length) return;
    
    // Get the last NON-predicted candle
    const lastIdx = candles.findIndex(c => c.isPred) - 1;
    const idx = lastIdx >= 0 ? lastIdx : candles.length - 1;
    const c = candles[idx];
    
    // Simulate a small market move based on stock beta
    const volatility = (currentStock.beta * 0.0005);
    const move = (Math.random() - 0.49) * volatility * c.c;
    
    c.c += move;
    if (c.c > c.h) c.h = c.c;
    if (c.c < c.l) c.l = c.c;
    
    // Update Header Price
    const priceLabel = document.getElementById('priceLabel');
    if (priceLabel) {
      const oldPrice = parseFloat(priceLabel.textContent.replace('₹', '').replace(',', ''));
      priceLabel.textContent = '₹' + c.c.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      priceLabel.style.color = c.c >= oldPrice ? 'var(--bull)' : 'var(--bear)';
      setTimeout(() => priceLabel.style.color = 'var(--text)', 400);
    }

    // Refresh chart & OHLCV bar
    drawChart();
  }, 1000);
}

// ════════════════════════════════════════════════
// INIT
// ════════════════════════════════════════════════
window.addEventListener('load', () => {
  buildTicker();
  renderList(STOCKS);
  loadStock();
  resizeCanvas();
  drawGauge(fgIndex);
  updateClock();
  setInterval(updateClock, 1000);
  startLiveTicks(); // Start the heart-beat
});

window.addEventListener('resize', resizeCanvas);