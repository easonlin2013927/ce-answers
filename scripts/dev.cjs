const { spawnSync } = require('node:child_process');
for (const args of [['run','build'], ['run','icons'], ['start']]) {
  const result = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', args, { stdio: 'inherit', shell: process.platform === 'win32' });
  if (result.status) process.exit(result.status);
}
