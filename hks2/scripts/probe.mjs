// 最小调用探针：先 `npm run dev:server`（或 npm run dev），再运行本脚本。
// 用法：node scripts/probe.mjs ["兴趣描述"] [focus]
const interest = process.argv[2] || '雨天的体育馆里，为什么拍手回声明显？';
const focus = process.argv[3] || '';

const t0 = Date.now();
try {
  const res = await fetch('http://localhost:8787/api/tutor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ stage: 'intro', interest, focus })
  });
  const json = await res.json();
  console.log(`状态 ${res.status} · 用时 ${Date.now() - t0} ms`);
  console.log(JSON.stringify(json, null, 2));
} catch (e) {
  console.log(`用时 ${Date.now() - t0} ms`);
  console.error('请求失败：', e.message);
  process.exit(1);
}
