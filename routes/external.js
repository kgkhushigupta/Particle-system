// ============================================================
//  routes/external.js
//  Task 7: External API integration + advanced features
//  Uses OpenWeatherMap to map weather → particle color/template
// ============================================================

const express = require('express');
const router  = express.Router();
const cacheMiddleware = require('../middleware/cache');

const WEATHER_API_KEY = process.env.WEATHER_API_KEY || 'demo';   // set in .env

// ── Weather → Particle Mapping ────────────────────────────────
function weatherToParticle(weather) {
  const main  = (weather.weather?.[0]?.main || '').toLowerCase();
  const temp  = weather.main?.temp || 20;
  const wind  = weather.wind?.speed || 0;

  // Map weather conditions to particle settings
  const map = {
    clear:        { template: 'galaxy',  colorMode: 'rainbow', speed: 1.2 + wind * 0.05, color: '#ffdd00' },
    clouds:       { template: 'sphere',  colorMode: 'mono',    speed: 0.8,               color: '#aaaacc' },
    rain:         { template: 'web',     colorMode: 'ice',     speed: 1.5,               color: '#4488ff' },
    drizzle:      { template: 'web',     colorMode: 'ice',     speed: 0.9,               color: '#88aaff' },
    thunderstorm: { template: 'saturn',  colorMode: 'fire',    speed: 3.0 + wind * 0.1,  color: '#ff4400' },
    snow:         { template: 'dna',     colorMode: 'ice',     speed: 0.5,               color: '#cceeff' },
    mist:         { template: 'people',  colorMode: 'mono',    speed: 0.4,               color: '#99aaaa' },
    default:      { template: 'sphere',  colorMode: 'rainbow', speed: 1.0,               color: '#00ffcc' },
  };

  const setting = map[main] || map.default;

  // Temperature also affects particle count
  const count = Math.max(1000, Math.min(15000, Math.round(temp * 200 + 5000)));

  return { ...setting, count, weather: { condition: main, temp: Math.round(temp), wind: Math.round(wind) } };
}

// ── GET /external/weather/:city — Fetch weather + map to particles
// Task 7: Integrate external API
router.get('/weather/:city', cacheMiddleware(300), async (req, res) => {
  try {
    const city = encodeURIComponent(req.params.city);
    const url  = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${WEATHER_API_KEY}&units=metric`;

    // Task 7: Error handling for external API calls
    let weatherData;
    if (WEATHER_API_KEY === 'demo') {
      // Demo mode — return mock data
      weatherData = {
        weather: [{ main: 'Clear', description: 'clear sky' }],
        main:    { temp: 28, humidity: 60 },
        wind:    { speed: 3.5 },
        name:    req.params.city,
      };
    } else {
      const response = await fetch(url);
      if (!response.ok) {
        const status = response.status;
        if (status === 404) return res.status(404).json({ success: false, error: `City "${req.params.city}" not found.` });
        if (status === 401) return res.status(500).json({ success: false, error: 'Invalid Weather API key.' });
        throw new Error(`Weather API error: ${status}`);
      }
      weatherData = await response.json();
    }

    const particleSettings = weatherToParticle(weatherData);

    res.json({
      success:  true,
      city:     weatherData.name || req.params.city,
      weather:  weatherData,
      particles: particleSettings,
      message: `Weather in ${weatherData.name}: ${weatherData.weather[0]?.description} → ${particleSettings.template} particles`,
    });

  } catch (err) {
    // Task 7: Advanced error handling
    if (err.cause?.code === 'ENOTFOUND') {
      return res.status(503).json({ success: false, error: 'Cannot reach weather service. Check internet connection.' });
    }
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── GET /external/status — Check external service health ─────
router.get('/status', async (req, res) => {
  const services = {};
  try {
    const testUrl = `https://api.openweathermap.org/data/2.5/weather?q=London&appid=${WEATHER_API_KEY}&units=metric`;
    if (WEATHER_API_KEY === 'demo') {
      services.weather = { status: 'demo', message: 'Using mock data. Set WEATHER_API_KEY in .env' };
    } else {
      const r = await fetch(testUrl);
      services.weather = { status: r.ok ? 'online' : 'error', code: r.status };
    }
  } catch {
    services.weather = { status: 'offline' };
  }
  res.json({ success: true, services });
});

module.exports = router;
