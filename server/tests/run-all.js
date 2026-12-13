// Runs every API test file in this folder, one after another: `npm test`
//
// Each test starts the real Express app against a throwaway in-memory MongoDB
// (mongodb-memory-server), so your real Atlas database is never touched.
// The first run downloads a MongoDB binary once, so it can take a few minutes.
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const files = fs.readdirSync(__dirname).filter((f) => f.endsWith('.test.js')).sort();
let failed = 0;

for (const file of files) {
  console.log(`\n=== ${file}`);
  const result = spawnSync(process.execPath, [path.join(__dirname, file)], { stdio: 'inherit', env: { ...process.env, SMTP_HOST: '' } });
  if (result.status !== 0) failed += 1;
}

console.log(failed ? `\n${failed} of ${files.length} test files FAILED` : `\nAll ${files.length} test files passed`);
process.exit(failed ? 1 : 0);
