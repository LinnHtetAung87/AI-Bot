const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const OpenAI = require('openai');

dotenv.config();
const app = express();

// Middleware
// Security headers on every response. CSP is frame-ancestors only: the
// bundled frontend uses inline scripts/styles, so a full CSP would break it.
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "SAMEORIGIN",
    "Content-Security-Policy": "frame-ancestors 'self'",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(self), payment=(), usb=()",
  });
  if (req.secure || req.headers["x-forwarded-proto"] === "https") {
    res.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  next();
});

app.use(cors());
app.use(express.json());

// MCP server (read-only tools)
app.use('/api/mcp', require('./mcp'));

// Weather proxy: OpenWeatherMap key stays server-side (OPENWEATHER_API_KEY
// env var) and is never sent to the browser. Graceful 503 if unset.
const weatherCache = new Map(); // "lat,lon" (2dp) -> {at, data}
app.get('/api/weather', async (req, res) => {
  const lat = Number(req.query.lat);
  const lon = Number(req.query.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return res.status(400).json({ error: 'Valid lat and lon query parameters are required' });
  }
  const apiKey = process.env.OPENWEATHER_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: 'Weather service not configured' });
  }
  const cacheKey = lat.toFixed(2) + ',' + lon.toFixed(2);
  const cached = weatherCache.get(cacheKey);
  if (cached && Date.now() - cached.at < 10 * 60 * 1000) return res.json(cached.data);
  try {
    const url = 'https://api.openweathermap.org/data/2.5/weather?lat=' + lat +
      '&lon=' + lon + '&units=metric&appid=' + encodeURIComponent(apiKey);
    const upstream = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!upstream.ok) {
      console.error('Weather upstream error:', upstream.status);
      return res.status(502).json({ error: 'Weather service unavailable' });
    }
    const data = await upstream.json();
    const out = {
      temp: data.main?.temp ?? null,
      icon: data.weather?.[0]?.icon ?? '',
      pressure: data.main?.pressure ?? null,
      humidity: data.main?.humidity ?? null,
      description: data.weather?.[0]?.description ?? '',
      city: data.name ?? '',
      country: data.sys?.country ?? '',
    };
    weatherCache.set(cacheKey, { at: Date.now(), data: out });
    return res.json(out);
  } catch (error) {
    console.error('Weather fetch failed:', error.message);
    return res.status(502).json({ error: 'Weather service unavailable' });
  }
});


// Initialize OpenAI
const openai = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENAI_API_KEY,
});

// Free-only OpenRouter model chain (verified zero-priced via
// https://openrouter.ai/api/v1/models on 2026-12-20). Tried in order;
// a retired/rate-limited model falls through to the next, ending with
// OpenRouter's free-models router. Never add a paid model here.
const FREE_MODELS = [
  "google/gemma-4-31b-it:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "z-ai/glm-5.3:free",
  "openrouter/free",
];

// Chat endpoint
app.post('/api/chat', async (req, res) => {
  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    let aiResponse = null;
    let lastError = null;
    for (const model of FREE_MODELS) {
      try {
        const completion = await openai.chat.completions.create({
          model,
          messages: [
            { role: "system", content: "You are a helpful and friendly AI assistant. Provide clear, concise, and accurate responses." },
            { role: "user", content: message }
          ],
          temperature: 0.7,
          max_tokens: 500,
        });
        const content = completion.choices?.[0]?.message?.content;
        if (content) { aiResponse = content; break; }
        lastError = new Error('Empty response from model ' + model);
      } catch (error) {
        lastError = error;
        console.error('Model failed, trying next free model:', model, error.message);
      }
    }
    if (!aiResponse) throw lastError || new Error('No free model returned a response');
    console.log("AI Response:", aiResponse);
    res.json({ message: aiResponse });

  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({
      error: 'An error occurred while processing your request',
      details: error.message
    });
  }
});

// Serve static files (after API routes so /api/* is never shadowed)
app.use(express.static(path.join(__dirname, 'build')));
app.get('/*', (req, res) => {
  res.sendFile(path.join(__dirname, 'build', 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Something broke!',
    details: err.message
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
