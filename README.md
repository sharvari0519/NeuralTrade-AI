# ⚡ NeuralTrade AI — Stock Prediction & Analysis Platform

NeuralTrade AI is a premium, client-side financial visualization and predictive analytics dashboard. It features interactive stock charting, real-time technical indicator overlays, and local machine-learning predictions powered by **TensorFlow.js**.

---

## ✨ Features

- **📊 Advanced Interactive Charting**: Customized HTML5 Canvas chart renderer featuring candlestick patterns, volumes, dynamic tooltips, and grid scaling.
- **⚡ AI Prediction Engine**: Real-time signal generator (BUY/SELL/HOLD) with confidence levels, price targets, and simulated options flow.
- **🧠 Local Neural Analysis**: Employs **TensorFlow.js** to run predictive models directly in the browser.
- **📈 Technical Indicators**:
  - Exponential Moving Averages (EMA 9, EMA 21)
  - Bollinger Bands (BB)
  - Volume Weighted Average Price (VWAP)
  - Support & Resistance (S/R) levels
- **🔍 Market Analytics Panel**:
  - Custom India Fear & Greed gauge/meter
  - Key trading metrics (RSI, ATR, Beta, P/E Ratio, 52-week High/Low)
  - Real-time pattern recognition list (e.g., Double Bottoms, Bullish Engulfing)
- **📱 Responsive Layout**: Modern, high-performance dark-themed dashboard styled with pure CSS.

---

## 🛠️ Technology Stack

- **Core Structure**: HTML5 (Semantic Structure)
- **Styling & UI**: Vanilla CSS (Modern CSS variables, grid, flexbox, and animations)
- **Engine & Charts**: Custom JavaScript + HTML5 Canvas
- **Machine Learning**: TensorFlow.js (In-browser deep learning / numeric computation)

---

## 🚀 Getting Started

Since NeuralTrade AI is a zero-dependency client-side application, you can run it directly without installing complex backend servers.

### Method 1: Double-Click (Simple)
Simply open `index.html` in any modern web browser.

### Method 2: Local Development Server (Recommended)
Running through a local web server ensures all assets load seamlessly and permits standard debugging.

1. **Using Python**:
   ```bash
   python -m http.server 8000
   ```
   *Then navigate to `http://localhost:8000` in your browser.*

2. **Using Node.js (`http-server` / `live-server`)**:
   ```bash
   npx http-server
   ```
   *Then navigate to the URL printed in the terminal.*

---

## 📁 File Structure

```
├── index.html       # Main application layout and script bindings
├── styles.css       # Premium dark-theme interface styles
├── app.js           # Main controller orchestrating charts and indicators
├── chart.js         # Canvas-based candlestick and indicators renderer
├── ai.js            # TensorFlow.js integration and AI forecasting engine
├── data.js          # Mock/Simulated market feed and stock metrics
└── indicators.js    # Technical analysis calculations (EMA, RSI, BB, etc.)
```

---

## 🛡️ License

This project is licensed under the MIT License - see the LICENSE file for details.
