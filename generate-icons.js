const sharp = require('sharp');
const fs = require('node:fs/promises');
const path = require('node:path');

async function generateIcons() {
  const source = path.resolve(process.argv[2] || 'public/icon.png');
  const input = await fs.readFile(source);
  await fs.mkdir('public/icons', { recursive: true });
  for (const [name, size] of [
    ['public/icon.png', 1024],
    ['public/apple-icon.png', 180],
    ['public/icons/icon-192.png', 192],
    ['public/icons/icon-512.png', 512],
  ]) {
    await sharp(input).resize(size, size, { fit: 'contain', background: '#ffffff' }).png().toFile(name);
  }
}
generateIcons().catch(error => { console.error(error); process.exitCode = 1; });
