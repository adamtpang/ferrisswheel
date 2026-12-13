// Renders src/app/icon.svg into favicon.ico (16, 32, 48) and apple-icon.png (180).
// Run: node scripts/make-icons.mjs
import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const svg = readFileSync("src/app/icon.svg");
const png = (size) => sharp(svg, { density: 72 * (size / 32) * 4 }).resize(size, size).png().toBuffer();

// ICO with PNG payloads (supported by every current browser).
const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map(png));
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
sizes.forEach((size, i) => {
  const e = 6 + 16 * i;
  header.writeUInt8(size, e);
  header.writeUInt8(size, e + 1);
  header.writeUInt8(0, e + 2);
  header.writeUInt8(0, e + 3);
  header.writeUInt16LE(1, e + 4);
  header.writeUInt16LE(32, e + 6);
  header.writeUInt32LE(images[i].length, e + 8);
  header.writeUInt32LE(offset, e + 12);
  offset += images[i].length;
});
writeFileSync("src/app/favicon.ico", Buffer.concat([header, ...images]));

// Apple touch icon: full-bleed square (iOS rounds the corners itself).
const square = Buffer.from(svg.toString().replace('rx="7"', 'rx="0"'));
writeFileSync("src/app/apple-icon.png", await sharp(square, { density: 72 * (180 / 32) * 2 }).resize(180, 180).png().toBuffer());

console.log("favicon.ico", offset, "bytes; apple-icon.png written");
