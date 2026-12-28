// Turns the update files into a module the Worker imports. A file that breaks a rule stops the deploy.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readUpdates } from './src/files.mjs';

const dir = fileURLToPath(new URL('../../updates/', import.meta.url));
const out = fileURLToPath(new URL('./src/updates.gen.js', import.meta.url));
writeFileSync(out, `export default ${JSON.stringify(readUpdates(dir))};\n`);
