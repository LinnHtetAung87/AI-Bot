// Read-only MCP server (JSON-RPC tools/list + tools/call). No API keys or
// chat contents are ever returned.
const express = require('express');
const https = require('https');
const router = express.Router();
const startedAt = Date.now();
// Mirrors server.js config (free model chain + OpenRouter base URL); key stays in env.
const MODELS = [
  'google/gemma-4-31b-it:free',
  'nvidia/nemotron-3-ultra-550b-a55b:free',
  'z-ai/glm-5.3:free',
  'openrouter/free',
];
const MODEL = MODELS[0];
const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';

const TOOLS = [
  { name: 'get_status', description: 'Server status: uptime and Node version.', inputSchema: { type: 'object', properties: {} } },
  { name: 'get_info', description: 'About this app: name, description, tech stack.', inputSchema: { type: 'object', properties: {} } },
  { name: 'get_features', description: 'List of app features.', inputSchema: { type: 'object', properties: {} } },
  { name: 'get_model_info', description: 'LLM model/provider config from server.js (no API key).', inputSchema: { type: 'object', properties: {} } },
  { name: 'ping_openrouter', description: 'Check OpenRouter models endpoint; returns only ok, status and modelCount.', inputSchema: { type: 'object', properties: {} } },
  { name: 'get_endpoints', description: 'HTTP API routes (chat, weather proxy, MCP). No keys or chat contents.', inputSchema: { type: 'object', properties: {} } },
  { name: 'get_weather_service', description: 'Weather proxy info: configured flag only (never the key), cache and response fields.', inputSchema: { type: 'object', properties: {} } },
];

function result(id, data) {
  return { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] } };
}
function rpcError(id, code, message) {
  return { jsonrpc: '2.0', id, error: { code, message } };
}

// GET /models server-side; key (if set) is sent only to OpenRouter and
// never returned. Resolves {ok, status, modelCount?} — status 0 on
// network error/timeout so callers always get a result, not a hang.
function pingOpenRouter(timeoutMs = 8000) {
  return new Promise((resolve) => {
    const headers = { Accept: 'application/json' };
    if (process.env.OPENAI_API_KEY) headers.Authorization = 'Bearer ' + process.env.OPENAI_API_KEY;
    let settled = false;
    let req;
    // Hard deadline: socket timeout alone can miss a hanging DNS lookup.
    const deadline = setTimeout(() => { if (req) req.destroy(); done({ ok: false, status: 0 }); }, timeoutMs);
    const done = (v) => { if (!settled) { settled = true; clearTimeout(deadline); resolve(v); } };
    try {
      req = https.get(OPENROUTER_BASE_URL + '/models', { headers, timeout: timeoutMs }, (resp) => {
        const chunks = []; let size = 0;
        resp.on('data', (c) => { size += c.length; if (size <= 2 * 1024 * 1024) chunks.push(c); });
        resp.on('end', () => {
          const out = { ok: resp.statusCode >= 200 && resp.statusCode < 300, status: resp.statusCode };
          try {
            const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
            if (Array.isArray(parsed.data)) out.modelCount = parsed.data.length;
          } catch (_) { /* non-JSON body: omit modelCount */ }
          done(out);
        });
        resp.on('error', () => done({ ok: false, status: resp.statusCode || 0 }));
      });
    } catch (_) { return done({ ok: false, status: 0 }); }
    req.on('timeout', () => { req.destroy(); done({ ok: false, status: 0 }); });
    req.on('error', () => done({ ok: false, status: 0 }));
  });
}

async function callTool(name) {
  if (name === 'get_status') {
    return { app: 'AI-Bot', ok: true, uptimeSeconds: Math.round((Date.now() - startedAt) / 1000), nodeVersion: process.version };
  }
  if (name === 'get_info') {
    return {
      app: 'AI Chat Assistant',
      description: 'AI chat application powered by an LLM via OpenRouter (free model chain: ' + MODELS.join(', ') + ').',
      stack: ['React (Vite)', 'Tailwind CSS', 'Express', 'OpenRouter API'],
      endpoints: ['POST /api/chat', 'GET /api/weather?lat=&lon=', 'POST /api/mcp'],
    };
  }
  if (name === 'get_features') {
    return {
      features: ['Real-time chat interface', 'Modern responsive UI (Tailwind CSS)', 'LLM-powered replies', 'Automatic message scrolling', 'Chat bubbles with user/AI indicators', 'Loading animations'],
    };
  }
  if (name === 'get_model_info') {
    return {
      model: MODEL,
      models: MODELS,
      provider: 'OpenRouter',
      baseUrl: OPENROUTER_BASE_URL,
      temperature: 0.7,
      maxTokens: 500,
      apiKeyConfigured: Boolean(process.env.OPENAI_API_KEY),
    };
  }
  if (name === 'ping_openrouter') {
    return pingOpenRouter();
  }
  if (name === 'get_endpoints') {
    return {
      app: 'AI-Bot',
      endpoints: [
        { method: 'POST', path: '/api/chat', description: 'Send {message}, get {message} LLM reply' },
        { method: 'GET', path: '/api/weather?lat=<lat>&lon=<lon>', description: 'Current weather proxy (key stays server-side); 503 when not configured' },
        { method: 'POST', path: '/api/mcp', description: 'This read-only MCP server' },
        { method: 'GET', path: '/*', description: 'React frontend (static build)' },
      ],
    };
  }
  if (name === 'get_weather_service') {
    return {
      provider: 'OpenWeatherMap current weather, metric units',
      configured: Boolean(process.env.OPENWEATHER_API_KEY),
      cache: 'In-memory, 10 minutes per ~1km lat/lon cell',
      responseFields: ['temp', 'icon', 'pressure', 'humidity', 'description', 'city', 'country'],
      note: 'API key stays server-side and is never returned; endpoint returns 503 when not configured.',
    };
  }
  return null;
}

router.post('/', async (req, res) => {
  const { id = 1, method, params } = req.body || {};
  try {
    if (method === 'tools/list') return res.json({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    if (method === 'tools/call') {
      const data = await callTool(params && params.name);
      if (data === null) return res.json(rpcError(id, -32601, 'Unknown tool: ' + (params && params.name)));
      return res.json(result(id, data));
    }
    return res.json(rpcError(id, -32601, 'Method not found: ' + method));
  } catch (e) {
    return res.json(rpcError(id, -32000, 'Tool failed'));
  }
});

module.exports = router;
