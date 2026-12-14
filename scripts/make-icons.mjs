// Generates app icons from an SVG into public/ and resources/ (run: npm run icons)
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const svg = (pad = 0) => Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f5c55"/><stop offset="1" stop-color="#1a8a7e"/></linearGradient></defs>
  <rect width="512" height="512" fill="url(#g)"/>
  <g transform="translate(${pad} ${pad}) scale(${(512 - 2 * pad) / 512})">
    <rect x="96" y="150" width="320" height="220" rx="36" fill="#fff" opacity=".95"/>
    <rect x="96" y="196" width="320" height="40" fill="#0f5c55" opacity=".25"/>
    <circle cx="350" cy="300" r="26" fill="#f59e0b"/>
    <text x="190" y="335" font-family="Arial, sans-serif" font-weight="800" font-size="110" fill="#0f5c55" text-anchor="middle">₱</text>
  </g>
</svg>`);

mkdirSync('public', { recursive: true });
mkdirSync('resources', { recursive: true });
await sharp(svg()).resize(192).png().toFile('public/icon-192.png');
await sharp(svg()).resize(512).png().toFile('public/icon-512.png');
await sharp(svg(70)).resize(512).png().toFile('public/icon-maskable-512.png');
await sharp(svg()).resize(180).png().toFile('public/apple-touch-icon.png');
await sharp(svg()).resize(1024).png().toFile('resources/icon.png');
console.log('icons written');
