// Build the bank artifact and write it where the runner app consumes it.
// Usage: npm run build:bank   (from the repo root)

import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildBank } from '../src/bank.ts';
import { formatReport } from '../src/verify.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outPath = resolve(here, '../../../apps/runner/src/bank/bank.json');

const { bank, reports } = buildBank(new Date().toISOString());

console.log('Stage 3 verification report');
console.log('===========================');
for (const r of reports) console.log(formatReport(r));

const flagged = reports.filter((r) => r.flagged);
if (flagged.length > 0) {
  console.error(`\n${flagged.length} template(s) flagged — they were EXCLUDED from the bank.`);
}

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify(bank, null, 1));
console.log(
  `\nBank ${bank.bank_version} written to ${outPath}\n` +
    `  instances: ${bank.instances.length}  lessons: ${bank.lessons.length}  ` +
    `skills: ${bank.skills.length}  misconceptions: ${bank.misconceptions.length}`,
);
