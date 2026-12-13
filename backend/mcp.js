// Read-only MCP server (JSON-RPC tools/list + tools/call). No API keys or
// chat contents are ever returned.
const express = require('express');
const router = express.Router();
const startedAt = Date.now();

const TOOLS = [
  { name: 'get_status', description: 'Server status: uptime and Node version.', inputSchema: { type: 'object', properties: {} } },
  { name: 'get_info', description: 'About this app: name, description, tech stack.', inputSchema: { type: 'object', properties: {} } },
  { name: 'get_features', description: 'List of app features.', inputSchema: { type: 'object', properties: {} } },
];

function result(id, data) {
  return { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] } };
}
function rpcError(id, code, message) {
  return { jsonrpc: '2.0', id, error: { code, message } };
}

function callTool(name) {
  if (name === 'get_status') {
    return { app: 'AI-Bot', ok: true, uptimeSeconds: Math.round((Date.now() - startedAt) / 1000), nodeVersion: process.version };
  }
  if (name === 'get_info') {
    return {
      app: 'AI Chat Assistant',
      description: 'AI chat application powered by an LLM via OpenRouter (nvidia/llama-3.3-nemotron-super-49b-v1:free).',
      stack: ['React (Vite)', 'Tailwind CSS', 'Express', 'OpenRouter API'],
      endpoints: ['POST /api/chat', 'POST /api/mcp'],
    };
  }
  if (name === 'get_features') {
    return {
      features: ['Real-time chat interface', 'Modern responsive UI (Tailwind CSS)', 'LLM-powered replies', 'Automatic message scrolling', 'Chat bubbles with user/AI indicators', 'Loading animations'],
    };
  }
  return null;
}

router.post('/', (req, res) => {
  const { id = 1, method, params } = req.body || {};
  if (method === 'tools/list') return res.json({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
  if (method === 'tools/call') {
    const data = callTool(params && params.name);
    if (data === null) return res.json(rpcError(id, -32601, 'Unknown tool: ' + (params && params.name)));
    return res.json(result(id, data));
  }
  return res.json(rpcError(id, -32601, 'Method not found: ' + method));
});

module.exports = router;
