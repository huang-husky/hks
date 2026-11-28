export class TutorError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

// 统一请求封装：服务端只返回 { data } 或 { error: { code, message } }
export async function callTutor(payload) {
  let res;
  try {
    res = await fetch('/api/tutor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch {
    throw new TutorError('network', '连不上本地服务，确认服务已启动后重试。');
  }

  let json;
  try {
    json = await res.json();
  } catch {
    throw new TutorError('bad_response', '服务响应不是合法 JSON，可重试。');
  }

  if (json && json.error) {
    throw new TutorError(json.error.code || 'unknown', json.error.message || '服务出错，可重试。');
  }
  return json.data;
}
