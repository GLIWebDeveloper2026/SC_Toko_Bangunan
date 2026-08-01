const https = require('https');

const data = JSON.stringify({
  ref: 'refs/heads/main',
  repository: {
    id: 123456789,
    name: 'AI-Agent-Orchestrator',
    full_name: 'ourscontent/AI-Agent-Orchestrator',
    owner: {
      login: 'ourscontent',
      name: 'ourscontent'
    }
  },
  commits: [
    {
      id: 'a1b2c3d4e5f678901234',
      message: 'feat(sumber-rejeki): Antigravity completed POS, E-commerce, and Admin system setup',
      timestamp: new Date().toISOString(),
      author: {
        name: 'AI Agent (Antigravity)',
        email: 'antigravity@ai-orchestrator.local'
      },
      added_lines: 1250,
      deleted_lines: 0,
      modified: ['frontend/src/app/page.tsx']
    }
  ]
});

const req = https.request('https://versatiles.vercel.app/api/webhook/github', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length
  }
}, (res) => {
  console.log('Webhook status:', res.statusCode);
});

req.on('error', (e) => {
  console.log('Webhook optional log:', e.message);
});

req.write(data);
req.end();
