// 《第一问》服务端：POST /api/tutor（intro / reflect 两个阶段）
// 约定：Key、上游请求头和用户正文不写入日志；模型回复按纯文本校验后才转发给前端。
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BUILTIN_CASE_ID, builtinModelActivity } from '../shared/builtInCase.js';
import { SYSTEM_PROMPT, INTRO_INSTRUCTION, REFLECT_INSTRUCTION } from './prompts.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

try {
  process.loadEnvFile(path.join(ROOT, '.env'));
} catch {
  // .env 可选：没有时只影响真实模型调用，内置案例不受影响
}

const PORT = Number(process.env.PORT || 8787);
const MODEL = process.env.DEEPSEEK_MODEL || 'deepseek-flash';
const TIMEOUT_MS = Number(process.env.DEEPSEEK_TIMEOUT_MS || 15000);
const API_URL = 'https://api.deepseek.com/chat/completions';

const LIMITS = {
  interest: 200,
  focus: 200,
  material: 1200,
  observation: 400,
  draft: 400,
  question: 200,
  optionLabel: 60,
  reveal: 600,
  lesson: 300,
  title: 60,
  scene: 120,
  termName: 30,
  termText: 300,
  reaction: 300,
  followUp: 200,
  hint: 200,
  nextStep: 200
};

function fail(code, message, status = 400) {
  const e = new Error(message);
  e.code = code;
  e.status = status;
  return e;
}

function reqStr(v, name, max, required) {
  if (v == null || v === '') {
    if (required) throw fail('invalid_input', `缺少${name}`);
    return '';
  }
  if (typeof v !== 'string') throw fail('invalid_input', `${name}必须是文字`);
  const s = v.trim();
  if (required && !s) throw fail('invalid_input', `缺少${name}`);
  if (s.length > max) throw fail('invalid_input', `${name}超过 ${max} 字`);
  return s;
}

// —— 请求体校验 ————————————————————————————————————————

function parseMaterial(raw) {
  if (raw == null || raw === '') return null;
  if (typeof raw !== 'object' || typeof raw.text !== 'string') {
    throw fail('invalid_input', 'material 需为 { text }');
  }
  const text = raw.text.trim();
  if (!text) return null;
  if (text.length > LIMITS.material) {
    throw fail('invalid_input', `摘录超过 ${LIMITS.material} 字`);
  }
  return { id: 'm1', text };
}

function validateActivity(raw, material) {
  if (!raw || typeof raw !== 'object') throw fail('invalid_input', '缺少 activity');
  const source = raw.source === 'builtin' ? 'builtin' : raw.source === 'ai' ? 'ai' : null;
  if (!source) throw fail('invalid_input', '卡片来源标签无效');

  const question = reqStr(raw.question, 'activity.question', LIMITS.question, true);
  const reveal = reqStr(raw.reveal, 'activity.reveal', LIMITS.reveal, true);
  const lesson = reqStr(raw.lesson, 'activity.lesson', LIMITS.lesson, true);

  if (!Array.isArray(raw.options) || raw.options.length !== 2) {
    throw fail('invalid_input', 'activity.options 需为两项');
  }
  const ids = raw.options.map((o) => o && o.id);
  if (ids[0] !== 'A' || ids[1] !== 'B') throw fail('invalid_input', 'activity.options 的 id 需为 A、B');
  const options = raw.options.map((o) => ({
    id: o.id,
    label: reqStr(o.label, 'activity.options 标签', LIMITS.optionLabel, true)
  }));

  let materialId = null;
  if (raw.materialId != null) {
    if (typeof raw.materialId !== 'string' || !material || raw.materialId !== material.id) {
      throw fail('invalid_input', '卡片标注的材料 ID 与本次材料不符');
    }
    materialId = raw.materialId;
  }
  if (source === 'builtin' && materialId) throw fail('invalid_input', '内置案例不应引用摘录');

  return { question, options, reveal, lesson, source, materialId };
}

function buildIntroInput(body) {
  const interest = reqStr(body.interest, 'interest', LIMITS.interest, true);
  const focus = reqStr(body.focus, 'focus', LIMITS.focus, false);
  const material = parseMaterial(body.material);
  return { userData: { interest, focus: focus || undefined, material: material || undefined }, material };
}

function buildReflectInput(body) {
  const interest = reqStr(body.interest, 'interest', LIMITS.interest, true);
  const focus = reqStr(body.focus, 'focus', LIMITS.focus, false);
  const guess = body.guess;
  if (guess !== 'A' && guess !== 'B' && guess !== 'unsure') {
    throw fail('invalid_input', 'guess 需为 A、B 或 unsure');
  }
  const observation = reqStr(body.observation, 'observation', LIMITS.observation, false);
  const draft = reqStr(body.draft, 'draft', LIMITS.draft, false);
  const material = parseMaterial(body.material);

  let activity;
  if (body.caseId) {
    if (body.caseId !== BUILTIN_CASE_ID) throw fail('invalid_input', '未知示例 ID');
    activity = builtinModelActivity;
  } else {
    activity = validateActivity(body.activity, material);
  }

  return {
    userData: {
      interest,
      focus: focus || undefined,
      activity,
      guess,
      observation: observation || undefined,
      draft: draft || undefined,
      material: material || undefined
    },
    material
  };
}

// —— 模型响应校验（空白 → 截断 → JSON → 阶段与字段 → 长度 → 材料 ID）——

function parseModelJson(raw, finishReason) {
  if (finishReason === 'length') throw fail('bad_response', '模型输出被截断，可重试一次。', 502);
  if (typeof raw !== 'string' || !raw.trim()) throw fail('bad_response', '模型返回空白，可重试一次。', 502);
  try {
    return JSON.parse(raw);
  } catch {
    throw fail('bad_response', '模型返回的不是合法 JSON，可重试一次。', 502);
  }
}

function checkMaterialId(obj, material) {
  if (obj.materialId != null) {
    if (!material || obj.materialId !== material.id) {
      throw fail('bad_response', '模型引用了不存在的材料 ID，可重试一次。', 502);
    }
    return obj.materialId;
  }
  return null;
}

function validateIntroResponse(obj, material) {
  if (!obj || obj.stage !== 'intro') throw fail('bad_response', '模型返回的阶段不符，可重试一次。', 502);

  if (obj.kind === 'focus') {
    if (!Array.isArray(obj.options) || obj.options.length !== 2) {
      throw fail('bad_response', '模型返回的切口选项不足两项，可重试一次。', 502);
    }
    const options = obj.options.map((o) => ({
      id: o && (o.id === 'A' || o.id === 'B') ? o.id : null,
      label: reqStr(o && o.label, '切口标签', 30, true),
      hook: reqStr(o && o.hook, '切口说明', 80, true)
    }));
    if (options[0].id !== 'A' || options[1].id !== 'B') {
      throw fail('bad_response', '模型返回的切口选项 id 不符，可重试一次。', 502);
    }
    return { stage: 'intro', kind: 'focus', options };
  }

  if (obj.kind === 'card') {
    const title = reqStr(obj.title, 'title', LIMITS.title, true);
    const scene = reqStr(obj.scene, 'scene', LIMITS.scene, true);
    if (!Array.isArray(obj.terms) || obj.terms.length < 1 || obj.terms.length > 2) {
      throw fail('bad_response', '模型返回的术语数量不符（需 1–2 个），可重试一次。', 502);
    }
    const terms = obj.terms.map((t) => ({
      name: reqStr(t && t.name, 'term.name', LIMITS.termName, true),
      meaning: reqStr(t && t.meaning, 'term.meaning', LIMITS.termText, true),
      example: reqStr(t && t.example, 'term.example', LIMITS.termText, true)
    }));
    const act = obj.activity;
    const activity = act
      ? validateActivity({ ...act, source: 'ai' }, material)
      : (() => {
          throw fail('bad_response', '模型返回的卡片缺少 activity，可重试一次。', 502);
        })();
    return {
      stage: 'intro',
      kind: 'card',
      title,
      scene,
      terms,
      activity,
      materialId: checkMaterialId(obj, material),
      source: 'ai'
    };
  }

  throw fail('bad_response', '模型返回的 kind 不符，可重试一次。', 502);
}

function validateReflectResponse(obj, material) {
  if (!obj || obj.stage !== 'reflect') throw fail('bad_response', '模型返回的阶段不符，可重试一次。', 502);
  return {
    stage: 'reflect',
    reaction: reqStr(obj.reaction, 'reaction', LIMITS.reaction, true),
    followUp: reqStr(obj.followUp, 'followUp', LIMITS.followUp, true),
    hint: reqStr(obj.hint, 'hint', LIMITS.hint, true),
    nextStep: reqStr(obj.nextStep, 'nextStep', LIMITS.nextStep, true),
    materialId: checkMaterialId(obj, material)
  };
}

// —— DeepSeek 调用 ————————————————————————————————————

async function callModel(stage, userData) {
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key) {
    throw fail('config_missing', '服务端未配置 DEEPSEEK_API_KEY，可先体验离线内置案例。', 503);
  }

  const instruction = stage === 'intro' ? INTRO_INSTRUCTION : REFLECT_INSTRUCTION;
  const payload = {
    model: MODEL,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT + '\n\n' + instruction },
      { role: 'user', content: JSON.stringify(userData) }
    ],
    thinking: { type: 'disabled' },
    response_format: { type: 'json_object' },
    max_tokens: 1200
  };

  const t0 = Date.now();
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), TIMEOUT_MS);
  let res;
  try {
    res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify(payload),
      signal: ac.signal
    });
  } catch (e) {
    if (ac.signal.aborted) throw fail('timeout', `模型请求超时（${TIMEOUT_MS / 1000} 秒），可重试。`, 504);
    throw fail('upstream_error', '无法连接模型服务，稍后重试。', 502);
  } finally {
    clearTimeout(timer);
  }
  const elapsed = Date.now() - t0;

  if (res.status === 429) throw fail('rate_limited', '模型服务限流，稍后重试。', 429);
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    const quota = /quota|balance|insufficient/i.test(detail);
    const badModel = /model.*(not found|does not exist)|unsupported/i.test(detail);
    if (badModel) throw fail('upstream_error', `模型名无效（${MODEL}）。请检查 DEEPSEEK_MODEL 或改成 deepseek-flash / deepseek-v4-pro。`, 502);
    throw fail('upstream_error', quota ? '模型服务额度不足，请检查服务端配置。' : `模型服务返回 ${res.status}，稍后重试。`, 502);
  }

  const body = await res.json().catch(() => null);
  const choice = body && body.choices && body.choices[0];
  if (!choice || !choice.message) throw fail('bad_response', '模型响应缺少内容，可重试一次。', 502);

  console.log(`[tutor] ${stage} ok · ${elapsed} ms · ${MODEL}`);
  return { content: choice.message.content, finishReason: choice.finish_reason };
}

// —— HTTP ————————————————————————————————————————————

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 64 * 1024) throw fail('invalid_input', '请求体过大');
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  try {
    return JSON.parse(raw || '{}');
  } catch {
    throw fail('invalid_input', '请求体不是合法 JSON');
  }
}

function send(res, status, obj) {
  const text = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(text);
}

async function handleTutor(req, res) {
  const t0 = Date.now();
  let stage = '?';
  try {
    const body = await readBody(req);
    stage = body.stage === 'intro' ? 'intro' : body.stage === 'reflect' ? 'reflect' : '?';
    if (stage === '?') throw fail('invalid_input', 'stage 只接受 intro 或 reflect');

    const { userData, material } = stage === 'intro' ? buildIntroInput(body) : buildReflectInput(body);
    const { content, finishReason } = await callModel(stage, userData);
    const obj = parseModelJson(content, finishReason);
    let data;
    try {
      data = stage === 'intro' ? validateIntroResponse(obj, material) : validateReflectResponse(obj, material);
    } catch (e) {
      // 模型输出的字段问题统一归为返回格式异常，责任不在用户输入
      if (e.code === 'invalid_input') {
        throw fail('bad_response', '模型返回的字段不完整或超长，可重试一次。', 502);
      }
      throw e;
    }
    send(res, 200, { data });
  } catch (e) {
    const code = e.code && typeof e.code === 'string' ? e.code : 'upstream_error';
    const status = typeof e.status === 'number' ? e.status : 502;
    console.error(`[tutor] ${stage} error · ${code} · ${Date.now() - t0} ms`);
    send(res, status, { error: { code, message: e.message || '服务出错，可重试。' } });
  }
}

async function handleHealth(res) {
  send(res, 200, {
    data: {
      ok: true,
      model: MODEL,
      hasKey: Boolean(process.env.DEEPSEEK_API_KEY),
      timeoutMs: TIMEOUT_MS,
      offlineCase: BUILTIN_CASE_ID
    }
  });
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8'
};

async function serveStatic(req, res) {
  if (!existsSync(DIST)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('dist 不存在。开发模式请访问 Vite 端口，或先执行 npm run build。');
    return;
  }
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  const safe = path.normalize(urlPath).replace(/^([/\\])+/, '');
  let file = path.join(DIST, safe);
  if (!file.startsWith(DIST)) {
    res.writeHead(400).end();
    return;
  }
  if (!existsSync(file) || !path.extname(file)) {
    file = path.join(DIST, 'index.html');
  }
  const data = await readFile(file);
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  res.end(data);
}

const server = http.createServer((req, res) => {
  const url = (req.url || '/').split('?')[0];
  if (url === '/api/tutor' && req.method === 'POST') {
    handleTutor(req, res);
    return;
  }
  if (url === '/api/health' && req.method === 'GET') {
    handleHealth(res);
    return;
  }
  serveStatic(req, res).catch(() => {
    res.writeHead(500).end();
  });
});

server.listen(PORT, () => {
  console.log(`[server] http://localhost:${PORT} · model=${MODEL} · timeout=${TIMEOUT_MS}ms · key=${process.env.DEEPSEEK_API_KEY ? '已配置' : '未配置'}`);
});
