// ════════════════════════════════════════════════
// NEURAL ENGINE — Powered by TensorFlow.js
// Hybrid AI: Deep Learning + Rule-based Analysis
// ════════════════════════════════════════════════

/**
 * Normalizes an array of numbers to [0, 1] range.
 */
function normalize(arr) {
  const min = Math.min(...arr);
  const max = Math.max(...arr);
  return {
    data: arr.map(x => (x - min) / (max - min || 1)),
    min,
    max
  };
}

/**
 * Denormalizes a value from [0, 1] range to original.
 */
function denormalize(val, min, max) {
  return val * (max - min) + min;
}

/**
 * Trains a simple Neural Network to predict the next price.
 */
async function trainModel(history) {
  const { data, min, max } = normalize(history);

  // Prepare training data (X: past 5 days, Y: current day)
  const windowSize = 5;
  const xs = [];
  const ys = [];

  for (let i = 0; i < data.length - windowSize; i++) {
    xs.push(data.slice(i, i + windowSize));
    ys.push(data[i + windowSize]);
  }

  const tfXs = tf.tensor2d(xs);
  const tfYs = tf.tensor2d(ys, [ys.length, 1]);

  const model = tf.sequential();
  model.add(tf.layers.dense({ units: 12, inputShape: [windowSize], activation: 'relu' }));
  model.add(tf.layers.dense({ units: 8, activation: 'relu' }));
  model.add(tf.layers.dense({ units: 1 }));

  model.compile({ optimizer: tf.train.adam(0.01), loss: 'meanSquaredError' });

  await model.fit(tfXs, tfYs, {
    epochs: 40,
    verbose: 0
  });

  return { model, lastWindow: data.slice(-windowSize), min, max };
}

async function runAI() {
  const btn = document.getElementById('predBtn');
  btn.disabled = true;
  btn.textContent = '🧠 TRAINING MODEL...';
  document.getElementById('aiThink').style.display = 'flex';
  document.getElementById('aiOut').textContent = '';

  // 1. Gather historical data (non-predicted candles)
  const histCandles = candles.filter(c => !c.isPred);
  const closes = histCandles.map(c => c.c);

  // 2. Train the model on the fly
  const { model, lastWindow, min, max } = await trainModel(closes);

  btn.textContent = '📈 GENERATING FORECAST...';

  // 3. Predict future steps
  const futureCount = candles.length - histCandles.length;
  let currentWindow = [...lastWindow];
  const predictions = [];

  for (let i = 0; i < futureCount; i++) {
    const input = tf.tensor2d([currentWindow]);
    const predTensor = model.predict(input);
    const predVal = (await predTensor.data())[0];

    predictions.push(denormalize(predVal, min, max));

    // Slide window
    currentWindow.shift();
    currentWindow.push(predVal);

    input.dispose();
    predTensor.dispose();
  }

  // 4. Update the global candles array with ML predictions
  let predIdx = 0;
  for (let i = 0; i < candles.length; i++) {
    if (candles[i].isPred) {
      const p = predictions[predIdx++];
      const volatility = (Math.random() - 0.5) * 0.01 * p; // Add slight visual noise
      candles[i].o = candles[i - 1].c;
      candles[i].c = p;
      candles[i].h = Math.max(candles[i].o, candles[i].c) + Math.abs(volatility);
      candles[i].l = Math.min(candles[i].o, candles[i].c) - Math.abs(volatility);
    }
  }

  // 5. Traditional signal analysis for explainability
  const rsiArr = calcRSI(closes);
  const { macd, signal, hist } = calcMACD(closes);
  const bb = calcBB(closes);
  const atr = calcATR(histCandles);
  const ema9 = calcEMA(closes, 9);
  const ema21 = calcEMA(closes, 21);
  const vwap = calcVWAP(histCandles);
  const last = histCandles[histCandles.length - 1];
  const n = closes.length;

  const rsiVal = rsiArr[n - 1];
  const macdVal = macd[n - 1];
  const sigVal = signal[n - 1];
  const histVal = hist[n - 1];
  const bbU = bb[n - 1].up;
  const bbL = bb[n - 1].dn;
  const ema9v = ema9[n - 1];
  const ema21v = ema21[n - 1];
  const vwapV = vwap[n - 1];
  const price = last.c;
  const predEnd = predictions[predictions.length - 1];
  const mlTrend = ((predEnd - price) / price * 100);

  let score = 0;
  const reasons = [];

  // ML Insight
  reasons.push(`Neural Network forecasts a ${mlTrend > 0 ? 'bullish' : 'bearish'} move of ${Math.abs(mlTrend).toFixed(2)}% over the next period.`);
  if (mlTrend > 2) score += 3;
  else if (mlTrend > 0.5) score += 1;
  else if (mlTrend < -2) score -= 3;
  else if (mlTrend < -0.5) score -= 1;

  // RSI
  if (rsiVal < 30) { score += 2; reasons.push(`RSI at ${rsiVal.toFixed(1)} — heavily oversold, bounce likely`); }
  else if (rsiVal > 70) { score -= 2; reasons.push(`RSI at ${rsiVal.toFixed(1)} — overbought, risk of pullback`); }

  // EMA Cross
  if (ema9v > ema21v) { score += 1; reasons.push(`Short-term momentum (EMA9) is above long-term (EMA21)`); }
  else { score -= 1; reasons.push(`Short-term momentum (EMA9) is below long-term (EMA21)`); }

  // Signal logic
  let signal_label = score >= 3 ? 'BUY' : score <= -3 ? 'SELL' : 'HOLD';
  let confidence = Math.min(98, 65 + Math.abs(score) * 5);

  const text = `
⚡ ML PREDICTION: ${mlTrend > 0 ? 'BULLISH' : 'BEARISH'} (${mlTrend.toFixed(2)}%)
🎯 SIGNAL: ${signal_label}  |  CONFIDENCE: ${confidence}%
──────────────────────────────────

📊 TREND: ${mlTrend > 2 ? 'Strong Breakout' : mlTrend < -2 ? 'Support Failure' : 'Consolidation'}
🎯 TARGET: ₹${denormalize(predictions[predictions.length - 1], min, max).toFixed(2)}

📈 KEY SIGNALS:
${reasons.slice(0, 3).map((r, i) => `• ${r}`).join('\n')}

──────────────────────────────────
⚠ Risk: High Volatility. Use SL.
`.trim();

  // 6. Update UI
  document.getElementById('aiThink').style.display = 'none';
  typewrite(document.getElementById('aiOut'), text, 6);

  const sigBox = document.getElementById('sigBox');
  sigBox.className = 'signal-box ' + signal_label;
  document.getElementById('sigIcon').textContent = signal_label === 'BUY' ? '▲' : signal_label === 'SELL' ? '▼' : '■';
  document.getElementById('sigText').textContent = signal_label;
  document.getElementById('sigConf').textContent = confidence + '%';

  drawChart(); // Redraw chart to show the new ML predictions
  btn.disabled = false;
  btn.textContent = '⚡ ANALYZE & PREDICT';
}

function typewrite(el, text, speed) {
  let i = 0;
  el.textContent = '';
  const iv = setInterval(() => {
    el.textContent += text[i++];
    el.scrollTop = el.scrollHeight;
    if (i >= text.length) clearInterval(iv);
  }, speed);
}