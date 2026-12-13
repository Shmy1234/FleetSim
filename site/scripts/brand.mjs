import { mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const ACCENT = "#365a41";
const BG = "#e7e9df";
const AMBER = "#9c461b";
const out = new URL("../public/brand/", import.meta.url);
mkdirSync(out, { recursive: true });

const mark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="${ACCENT}"/><rect x="6" y="7" width="4" height="18" rx="1" fill="${BG}"/><rect x="14" y="7" width="4" height="18" rx="1" fill="${BG}"/><rect x="22" y="7" width="4" height="18" rx="1" fill="${BG}" opacity="0.55"/><rect x="4" y="13" width="24" height="2.5" rx="1.25" fill="${BG}" opacity="0.35"/><rect x="10.5" y="19" width="3" height="3" rx="0.6" fill="${AMBER}"/></svg>`;
writeFileSync(new URL("favicon.svg", out), mark);

const sizes = { "favicon-16.png": 16, "favicon-32.png": 32, "apple-touch-icon.png": 180, "icon-192.png": 192, "icon-512.png": 512 };
for (const [name, size] of Object.entries(sizes)) {
  await sharp(Buffer.from(mark), { density: Math.max(72, size * 9) }).resize(size, size).png().toFile(new URL(name, out).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
}

const racks = Array.from({ length: 9 }, (_, i) => `<rect x="${640 + i * 62}" y="${150 + (i % 2) * 18}" width="30" height="${330 - (i % 3) * 20}" rx="4" fill="${ACCENT}" opacity="${0.25 + (i % 3) * 0.2}"/>`).join("");
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="${BG}"/>${racks}<rect x="600" y="300" width="600" height="80" fill="${BG}" opacity="0.7"/><rect x="760" y="420" width="26" height="26" rx="5" fill="${AMBER}"/><g transform="translate(80 120) scale(3)">${mark.replace(/<\/?svg[^>]*>/g, "")}</g><text x="80" y="330" font-family="Arial Narrow, Arial, sans-serif" font-size="88" font-weight="700" fill="#17201a">FleetSim</text><text x="80" y="400" font-family="Arial, sans-serif" font-size="32" fill="#3d4a40">Failure recovery, one robot and</text><text x="80" y="444" font-family="Arial, sans-serif" font-size="32" fill="#3d4a40">one tick at a time</text></svg>`;
await sharp(Buffer.from(og)).png().toFile(new URL("og.png", out).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
console.log("brand assets written");
