import { createServer, IncomingMessage, ServerResponse } from 'node:http';
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';

const PORT = Number(process.env.PORT ?? 7860);
const CLIENT_DIR = resolve(process.cwd(), 'dist', 'client');
const ZAI_API_BASE = (process.env.ZAI_API_BASE ?? 'https://api.z.ai/api/paas/v4').replace(/\/+$/, '');
const ZAI_API_KEY = process.env.ZAI_API_KEY ?? '';
const ZAI_MODEL = process.env.ZAI_MODEL ?? 'glm-4.7-flash';

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.map': 'application/json',
  '.woff2': 'font/woff2',
};

const FALLBACK_HINTS: Record<number, string[]> = {
  1: [
    'Everything starts with the motherboard — CPU, RAM and SSD all connect to it.',
    'Seat the CPU into the motherboard socket before installing RAM.',
    'After storage and power comes the network: router first, then cable, then Wi-Fi.',
    'The router needs power before any device can join its Wi-Fi.',
    'Use an RJ-45 Ethernet cable for the first wired link — Wi-Fi setup is last.',
    'Wi-Fi setup means choosing the SSID name and a WPA2/WPA3 password.',
  ],
  2: [
    'Mount the rack rails before sliding the server chassis in.',
    'Patch the server to the switch before configuring Windows.',
    'Create the Windows admin account before setting up any shares.',
    'Shared folders on Windows use the SMB protocol.',
    'Windows shares printers over the network as \\\\SERVER\\PrinterName.',
    'From the client PC: connect the share, save a file, then print a test page.',
  ],
  3: [
    'Register the domain name before touching DNS.',
    'The DNS A record points your domain to the web server IP.',
    'Nginx serves the frontend files — keep them in the web root.',
    'The database stores the data; connect it after the web server runs.',
    'Open firewall ports 80 and 443 so the world can reach the site.',
    'Restart the web service, then open the site in a browser to verify.',
  ],
};

function json(res: ServerResponse, code: number, data: unknown): void {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

// ---- AI quiz: offline question pool ----
const QUIZ_FALLBACK: Record<string, { question: string; choices: string[]; answer: number; explain: string }[]> = {
  hardware: [
    { question: 'Which part does the CPU plug into?', choices: ['The motherboard CPU socket', 'A RAM slot', 'The PSU', 'The router'], answer: 0, explain: 'The CPU seats into the socket on the motherboard.' },
    { question: 'Which component loses all data when power is cut?', choices: ['SSD', 'RAM', 'Router', 'PSU'], answer: 1, explain: 'RAM is volatile memory — it resets on power-off.' },
    { question: 'Which storage is typically fastest?', choices: ['HDD', 'DVD', 'M.2 NVMe SSD', 'USB stick'], answer: 2, explain: 'NVMe SSDs use fast PCIe lanes — far quicker than HDDs.' },
    { question: 'What does PSU stand for?', choices: ['Power Supply Unit', 'Primary Storage Unit', 'Personal Server Utility', 'Port Service Uplink'], answer: 0, explain: 'The PSU converts wall power for PC components.' },
  ],
  network: [
    { question: 'Which device shares Internet and broadcasts Wi-Fi?', choices: ['Switch', 'Modem', 'Router', 'Hub'], answer: 2, explain: 'The router routes traffic and creates the Wi-Fi network.' },
    { question: 'Which cable physically links a PC to the router?', choices: ['HDMI', 'USB', 'RJ-45 Ethernet', 'VGA'], answer: 2, explain: 'RJ-45 Ethernet is the standard LAN cable.' },
    { question: 'Which port does modern SMB file sharing use?', choices: ['21', '80', '445', '3389'], answer: 2, explain: 'SMB over TCP uses port 445 (3389 is RDP).' },
    { question: 'Strongest common Wi-Fi security to pick?', choices: ['WEP', 'Open network', 'WPA2/WPA3', 'Hide the SSID only'], answer: 2, explain: 'Always choose WPA2 or WPA3 with a strong passphrase.' },
  ],
  web: [
    { question: 'A DNS "A" record maps…', choices: ['Domain name to IPv4 address', 'Domain to MAC address', 'IP to printer', 'Port to protocol'], answer: 0, explain: 'A record: yourdomain.com → server IPv4 address.' },
    { question: 'Which port serves HTTPS?', choices: ['21', '80', '443', '8080'], answer: 2, explain: '443 = HTTPS (TLS), 80 = plain HTTP.' },
    { question: 'Which file does a web server serve first by default?', choices: ['main.py', 'index.html', 'readme.md', 'style.css'], answer: 1, explain: 'index.html is the conventional default document.' },
    { question: 'Which of these is a relational database?', choices: ['MySQL', 'Redis', 'Memcached', 'A JSON file'], answer: 0, explain: 'MySQL stores structured tables with SQL.' },
  ],
  mixed: [
    { question: 'Which protocol shares folders on a Windows LAN?', choices: ['FTP', 'SMB', 'SMTP', 'SNMP'], answer: 1, explain: 'SMB (Server Message Block) is the Windows sharing protocol.' },
    { question: 'Before printing from a client PC you must first…', choices: ['Buy new ink', 'Add the shared/network printer', 'Restart the switch', 'Unplug the monitor'], answer: 1, explain: 'Add the shared printer, then print a test page.' },
    { question: 'Which command tests DNS resolution?', choices: ['nslookup', 'mspaint', 'notepad', 'explorer'], answer: 0, explain: 'nslookup (or ping) checks what IP a domain resolves to.' },
    { question: 'Best way to give a trainee limited access?', choices: ['Give them the Administrator account', 'Create a Standard user account', 'Disable UAC', 'Everyone gets admin'], answer: 1, explain: 'Least privilege: standard users for daily work.' },
  ],
};

async function glmHint(level: number, missing: string[], wrong: string[]): Promise<string> {
  if (!ZAI_API_KEY) throw new Error('ZAI_API_KEY not configured');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const r = await fetch(`${ZAI_API_BASE}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ZAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: ZAI_MODEL,
        temperature: 0.6,
        max_tokens: 200,
        thinking: { type: 'disabled' }, // hint models: skip reasoning, answer directly
        messages: [
          {
            role: 'system',
            content:
              'You are a friendly IT trainer inside a browser puzzle game. Reply with ONE hint of at most 30 words. Never reveal the full solution order.',
          },
          {
            role: 'user',
            content:
              `Level ${level} of an IT office-setup training game. ` +
              `Parts still to place: ${missing.length ? missing.join(', ') : 'none'}. ` +
              `Recently misplaced: ${wrong.length ? wrong.join(', ') : 'nothing'}. ` +
              'Give ONE hint about which part comes next and why.',
          },
        ],
      }),
      signal: controller.signal,
    });
    if (!r.ok) throw new Error(`z.ai HTTP ${r.status}`);
    const j = (await r.json()) as { choices?: { message?: { content?: string } }[] };
    const text = j.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error('empty completion');
    return text;
  } finally {
    clearTimeout(timer);
  }
}

// ---- AI quiz: GLM question generation ----
interface QuizQ { question: string; choices: string[]; answer: number; explain: string }

function parseQuizJson(text: string, count: number): QuizQ[] | null {
  const start = text.indexOf('[');
  const end = text.lastIndexOf(']');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    const arr = JSON.parse(text.slice(start, end + 1)) as unknown;
    if (!Array.isArray(arr)) return null;
    const out: QuizQ[] = [];
    for (const q of arr) {
      const c = q as Partial<QuizQ>;
      if (
        typeof c.question === 'string' && c.question.length > 3 &&
        Array.isArray(c.choices) && c.choices.length >= 2 && c.choices.length <= 6 &&
        c.choices.every((x) => typeof x === 'string') &&
        typeof c.answer === 'number' && Number.isInteger(c.answer) && c.answer >= 0 && c.answer < c.choices.length &&
        typeof c.explain === 'string'
      ) {
        out.push({ question: c.question, choices: c.choices, answer: c.answer, explain: c.explain });
      }
    }
    return out.length >= Math.min(3, count) ? out.slice(0, count) : null;
  } catch {
    return null;
  }
}

async function glmQuiz(topic: string, count: number): Promise<QuizQ[]> {
  if (!ZAI_API_KEY) throw new Error('ZAI_API_KEY not configured');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const r = await fetch(`${ZAI_API_BASE}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ZAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: ZAI_MODEL,
        temperature: 0.8,
        max_tokens: 1800,
        thinking: { type: 'disabled' },
        messages: [
          {
            role: 'system',
            content:
              'You write multiple-choice IT quiz questions for a browser training game. ' +
              'Output ONLY a raw JSON array — no markdown, no code fences, no commentary. ' +
              'Each item: {"question": string, "choices": [exactly 4 strings], "answer": <0-3 index of the correct choice>, "explain": short string}. ' +
              'Choices must be plausible; exactly one is correct; avoid repeating "All of the above".',
          },
          {
            role: 'user',
            content:
              `Generate ${count} beginner-friendly IT questions about ${topic}. ` +
              'Mix easy and medium difficulty. Keep questions under 25 words.',
          },
        ],
      }),
      signal: controller.signal,
    });
    if (!r.ok) throw new Error(`z.ai HTTP ${r.status}`);
    const j = (await r.json()) as { choices?: { message?: { content?: string } }[] };
    const text = j.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error('empty completion');
    const parsed = parseQuizJson(text, count);
    if (!parsed) throw new Error('quiz JSON failed validation');
    return parsed;
  } finally {
    clearTimeout(timer);
  }
}

function fallbackQuizPool(topic: string, count: number): QuizQ[] {
  const key = QUIZ_FALLBACK[topic] ? topic : 'mixed';
  const pool = [...QUIZ_FALLBACK[key]];
  const out: QuizQ[] = [];
  while (out.length < count && pool.length) {
    out.push(...pool.splice(0, count - out.length));
  }
  return out.slice(0, count);
}

function handleQuiz(req: IncomingMessage, res: ServerResponse): void {
  let body = '';
  req.on('data', (c: Buffer) => { body += c.toString(); });
  req.on('end', () => {
    void (async () => {
      let topic = 'mixed';
      let count = 5;
      try {
        const p = JSON.parse(body || '{}') as { topic?: string; count?: number };
        if (typeof p.topic === 'string' && p.topic.trim()) topic = p.topic.trim().toLowerCase().slice(0, 24);
        count = Math.min(10, Math.max(3, Math.round(Number(p.count) || 5)));
      } catch {
        // keep defaults
      }
      try {
        const questions = await glmQuiz(topic, count);
        json(res, 200, { questions, source: 'glm', topic });
      } catch (err) {
        const questions = fallbackQuizPool(topic, count);
        json(res, 200, { questions, source: 'fallback', topic, reason: String(err) });
      }
    })();
  });
}

function handleHint(req: IncomingMessage, res: ServerResponse): void {
  let body = '';
  req.on('data', (c: Buffer) => { body += c.toString(); });
  req.on('end', () => {
    void (async () => {
      let level = 1;
      let missing: string[] = [];
      let wrong: string[] = [];
      try {
        const p = JSON.parse(body || '{}') as { level?: number; missing?: string[]; wrong?: string[] };
        level = Number(p.level) || 1;
        missing = Array.isArray(p.missing) ? p.missing : [];
        wrong = Array.isArray(p.wrong) ? p.wrong : [];
      } catch {
        // keep defaults
      }
      try {
        const hint = await glmHint(level, missing, wrong);
        json(res, 200, { hint, source: 'glm' });
      } catch (err) {
        const pool = FALLBACK_HINTS[level] ?? FALLBACK_HINTS[1];
        const hint = pool[Math.floor(Math.random() * pool.length)];
        json(res, 200, { hint, source: 'fallback', reason: String(err) });
      }
    })();
  });
}

// ---- leaderboard persistence ----
const DATA_DIR = resolve(process.cwd(), 'data');
const SCORES_FILE = join(DATA_DIR, 'scores.json');
interface ScoreRow { name: string; totalSec: number; at: number }

function readScores(): ScoreRow[] {
  try {
    const parsed = JSON.parse(readFileSync(SCORES_FILE, 'utf8')) as ScoreRow[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function top10(rows: ScoreRow[]): ScoreRow[] {
  return rows
    .filter((r) => r && typeof r.totalSec === 'number' && typeof r.name === 'string')
    .sort((a, b) => a.totalSec - b.totalSec)
    .slice(0, 10);
}

function addScore(row: ScoreRow): ScoreRow[] {
  const all = readScores();
  all.push(row);
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(SCORES_FILE, JSON.stringify(all.slice(-500), null, 1));
  return top10(all);
}

const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);

  if (url.pathname === '/api/health') {
    json(res, 200, {
      ok: true,
      model: ZAI_MODEL,
      keyConfigured: Boolean(ZAI_API_KEY),
      apiBase: ZAI_API_BASE,
    });
    return;
  }
  if (url.pathname === '/api/scores' && req.method === 'GET') {
    json(res, 200, { scores: top10(readScores()) });
    return;
  }
  if (url.pathname === '/api/scores' && req.method === 'POST') {
    let body = '';
    req.on('data', (c: Buffer) => { body += c.toString(); });
    req.on('end', () => {
      try {
        const p = JSON.parse(body || '{}') as { name?: string; totalSec?: number; at?: number };
        const name = String(p.name ?? 'TRAINER').replace(/[^\w \-]/g, '').trim().slice(0, 12) || 'TRAINER';
        const totalSec = Math.round(Number(p.totalSec) || 0);
        if (totalSec < 0 || totalSec > 7200) throw new Error('invalid totalSec');
        const scores = addScore({ name, totalSec, at: Date.now() });
        json(res, 200, { ok: true, scores });
      } catch (err) {
        json(res, 400, { error: String(err) });
      }
    });
    return;
  }
  if (url.pathname === '/api/quiz' && req.method === 'POST') {
    handleQuiz(req, res);
    return;
  }
  if (url.pathname === '/api/hint' && req.method === 'POST') {
    handleHint(req, res);
    return;
  }

  // ---- static client ----
  const rel = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname);
  const fp = join(CLIENT_DIR, rel);
  if (!fp.startsWith(CLIENT_DIR)) {
    json(res, 403, { error: 'forbidden' });
    return;
  }
  let finalPath = fp;
  if (!existsSync(finalPath) || statSync(finalPath).isDirectory()) {
    finalPath = join(CLIENT_DIR, 'index.html');
  }
  try {
    const data = readFileSync(finalPath);
    res.writeHead(200, {
      'Content-Type': MIME[extname(finalPath).toLowerCase()] ?? 'application/octet-stream',
    });
    res.end(data);
  } catch {
    json(res, 404, { error: 'not found' });
  }
});

server.listen(PORT, () => {
  console.log(
    `IT Engineer Sim → http://localhost:${PORT}  ` +
    `(model: ${ZAI_MODEL}, key: ${ZAI_API_KEY ? 'configured' : 'MISSING — fallback hints only'})`,
  );
});

