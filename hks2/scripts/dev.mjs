// 开发入口：同时启动 API 服务（8787）和 Vite 前端（5173）
import { spawn } from 'node:child_process';

const procs = [
  { name: 'server', child: spawn(process.execPath, ['server/index.js'], { stdio: 'inherit' }) },
  { name: 'vite', child: spawn(process.execPath, ['node_modules/vite/bin/vite.js'], { stdio: 'inherit' }) }
];

function shutdown(code = 0) {
  for (const { child } of procs) {
    if (child.exitCode === null) child.kill();
  }
  process.exit(code);
}

for (const { name, child } of procs) {
  child.on('exit', (code) => {
    console.log(`[dev] ${name} 退出（code=${code}），正在停止其余进程`);
    shutdown(code ?? 0);
  });
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
