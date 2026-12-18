const fs = require('node:fs');
const path = require('node:path');

const source = path.join(__dirname, '..', 'src', 'main');
const target = path.join(__dirname, '..', 'dist-main');

fs.rmSync(target, { recursive: true, force: true });
fs.cpSync(source, target, { recursive: true });
console.log(`Main process copied to ${target}`);
