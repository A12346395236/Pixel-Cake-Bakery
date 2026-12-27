// Original 5 × 7 bitmap alphabet. Generates a minimal, self-contained TrueType font.
import { writeFileSync } from 'node:fs';
const glyphs = {
  ' ': ['00000','00000','00000','00000','00000','00000','00000'],
  A: ['01110','10001','10001','11111','10001','10001','10001'], B: ['11110','10001','10001','11110','10001','10001','11110'],
  C: ['01111','10000','10000','10000','10000','10000','01111'], D: ['11110','10001','10001','10001','10001','10001','11110'],
  E: ['11111','10000','10000','11110','10000','10000','11111'], F: ['11111','10000','10000','11110','10000','10000','10000'],
  G: ['01111','10000','10000','10111','10001','10001','01111'], H: ['10001','10001','10001','11111','10001','10001','10001'],
  I: ['11111','00100','00100','00100','00100','00100','11111'], J: ['00111','00010','00010','00010','10010','10010','01100'],
  K: ['10001','10010','10100','11000','10100','10010','10001'], L: ['10000','10000','10000','10000','10000','10000','11111'],
  M: ['10001','11011','10101','10101','10001','10001','10001'], N: ['10001','11001','10101','10011','10001','10001','10001'],
  O: ['01110','10001','10001','10001','10001','10001','01110'], P: ['11110','10001','10001','11110','10000','10000','10000'],
  Q: ['01110','10001','10001','10001','10101','10010','01101'], R: ['11110','10001','10001','11110','10100','10010','10001'],
  S: ['01111','10000','10000','01110','00001','00001','11110'], T: ['11111','00100','00100','00100','00100','00100','00100'],
  U: ['10001','10001','10001','10001','10001','10001','01110'], V: ['10001','10001','10001','10001','10001','01010','00100'],
  W: ['10001','10001','10001','10101','10101','10101','01010'], X: ['10001','10001','01010','00100','01010','10001','10001'],
  Y: ['10001','10001','01010','00100','00100','00100','00100'], Z: ['11111','00001','00010','00100','01000','10000','11111'],
  0: ['01110','10001','10011','10101','11001','10001','01110'], 1: ['00100','01100','00100','00100','00100','00100','01110'],
  2: ['01110','10001','00001','00010','00100','01000','11111'], 3: ['11110','00001','00001','01110','00001','00001','11110'],
  4: ['00010','00110','01010','10010','11111','00010','00010'], 5: ['11111','10000','10000','11110','00001','00001','11110'],
  6: ['01110','10000','10000','11110','10001','10001','01110'], 7: ['11111','00001','00010','00100','01000','01000','01000'],
  8: ['01110','10001','10001','01110','10001','10001','01110'], 9: ['01110','10001','10001','01111','00001','00001','01110'],
  '?': ['01110','10001','00001','00010','00100','00000','00100'], '.': ['00000','00000','00000','00000','00000','00110','00110'],
  ',': ['00000','00000','00000','00000','00110','00100','01000'], ':': ['00000','00110','00110','00000','00110','00110','00000'],
  '-': ['00000','00000','00000','11111','00000','00000','00000'], '/': ['00001','00001','00010','00100','01000','10000','10000'],
  '&': ['01100','10010','10100','01000','10101','10010','01101'], '!': ['00100','00100','00100','00100','00100','00000','00100'],
};
const pad = b => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4)]);
const table = (size, fields) => { const b = Buffer.alloc(size); for (const [offset, type, value] of fields) b[type](value, offset); return b; };
function outline(rows) {
  const pixels = [];
  rows.forEach((row, y) => [...row].forEach((bit, x) => { if (bit === '1') pixels.push([x * 100, (6 - y) * 100]); }));
  if (!pixels.length) return Buffer.alloc(0);
  const points = pixels.flatMap(([x,y]) => [[x,y],[x,y+100],[x+100,y+100],[x+100,y]]);
  const b = Buffer.alloc(12 + pixels.length * 2 + points.length * 5);
  b.writeInt16BE(pixels.length, 0); b.writeInt16BE(500, 6); b.writeInt16BE(700, 8);
  let offset = 10;
  pixels.forEach((_, i) => { b.writeUInt16BE(i * 4 + 3, offset); offset += 2; });
  b.writeUInt16BE(0, offset); offset += 2;
  points.forEach(() => { b[offset++] = 1; });
  let previous = 0;
  points.forEach(([x]) => { b.writeInt16BE(x - previous, offset); previous = x; offset += 2; });
  previous = 0;
  points.forEach(([, y]) => { b.writeInt16BE(y - previous, offset); previous = y; offset += 2; });
  return pad(b);
}
const names = Object.keys(glyphs);
const fontGlyphs = [outline(glyphs['?']), ...names.map(char => outline(glyphs[char]))];
const glyphId = char => names.indexOf(char.toUpperCase()) + 1 || names.indexOf('?') + 1;
const tables = {};
tables.head = table(54, [[0,'writeUInt32BE',0x10000],[4,'writeUInt32BE',0x10000],[12,'writeUInt32BE',0x5f0f3cf5],[16,'writeUInt16BE',3],[18,'writeUInt16BE',1000],[40,'writeInt16BE',500],[42,'writeInt16BE',700],[46,'writeUInt16BE',8],[48,'writeInt16BE',2],[50,'writeInt16BE',1]]);
tables.hhea = table(36, [[0,'writeUInt32BE',0x10000],[4,'writeInt16BE',800],[6,'writeInt16BE',-200],[8,'writeInt16BE',100],[10,'writeUInt16BE',600],[14,'writeInt16BE',100],[16,'writeInt16BE',500],[18,'writeInt16BE',1],[34,'writeUInt16BE',fontGlyphs.length]]);
tables.maxp = table(32, [[0,'writeUInt32BE',0x10000],[4,'writeUInt16BE',fontGlyphs.length],[6,'writeUInt16BE',140],[8,'writeUInt16BE',35],[14,'writeUInt16BE',1]]);
tables.hmtx = Buffer.alloc(fontGlyphs.length * 4);
fontGlyphs.forEach((_, i) => tables.hmtx.writeUInt16BE(600, i * 4));
tables.loca = Buffer.alloc((fontGlyphs.length + 1) * 4);
let glyphOffset = 0;
fontGlyphs.forEach((b, i) => { tables.loca.writeUInt32BE(glyphOffset, i * 4); glyphOffset += b.length; });
tables.loca.writeUInt32BE(glyphOffset, fontGlyphs.length * 4);
tables.glyf = Buffer.concat(fontGlyphs);
const segments = 96;
const cmap = Buffer.alloc(16 + 8 * segments);
cmap.writeUInt16BE(4,0); cmap.writeUInt16BE(cmap.length,2); cmap.writeUInt16BE(segments * 2,6); cmap.writeUInt16BE(128,8); cmap.writeUInt16BE(6,10); cmap.writeUInt16BE(segments * 2 - 128,12);
for (let i = 0; i < segments; i++) {
  const code = i === segments - 1 ? 65535 : i + 32;
  cmap.writeUInt16BE(code,14 + i * 2);
  cmap.writeUInt16BE(code,16 + segments * 2 + i * 2);
  cmap.writeUInt16BE(i === segments - 1 ? 1 : (glyphId(String.fromCharCode(code)) - code + 65536) % 65536,16 + segments * 4 + i * 2);
}
tables.cmap = Buffer.concat([table(12, [[2,'writeUInt16BE',1],[4,'writeUInt16BE',3],[6,'writeUInt16BE',1],[8,'writeUInt32BE',12]]), cmap]);
tables['OS/2'] = table(78, [[2,'writeInt16BE',600],[4,'writeUInt16BE',400],[6,'writeUInt16BE',5],[10,'writeInt16BE',650],[12,'writeInt16BE',600],[18,'writeInt16BE',650],[20,'writeInt16BE',600],[26,'writeInt16BE',50],[28,'writeInt16BE',300],[42,'writeUInt32BE',1],[62,'writeUInt16BE',64],[64,'writeUInt16BE',32],[66,'writeUInt16BE',126],[68,'writeInt16BE',800],[70,'writeInt16BE',-200],[72,'writeInt16BE',100],[74,'writeUInt16BE',800],[76,'writeUInt16BE',200]]);
tables['OS/2'].write('PCKB',58);
const strings = [[1,'Bakery Pixel'],[2,'Regular'],[3,'PixelCakeBakery-v1'],[4,'Bakery Pixel Regular'],[5,'Version 1.0'],[6,'BakeryPixel-Regular']];
let stringOffset = 0;
const records = [], values = [];
for (const [id, text] of strings) {
  const value = Buffer.alloc(text.length * 2); [...text].forEach((char,i) => value.writeUInt16BE(char.charCodeAt(0),i * 2));
  records.push(table(12, [[0,'writeUInt16BE',3],[2,'writeUInt16BE',1],[4,'writeUInt16BE',0x409],[6,'writeUInt16BE',id],[8,'writeUInt16BE',value.length],[10,'writeUInt16BE',stringOffset]]));
  values.push(value); stringOffset += value.length;
}
tables.name = Buffer.concat([table(6, [[2,'writeUInt16BE',strings.length],[4,'writeUInt16BE',6 + strings.length * 12]]), ...records, ...values]);
tables.post = table(32, [[0,'writeUInt32BE',0x30000],[8,'writeInt16BE',-100],[10,'writeInt16BE',50],[12,'writeUInt32BE',1]]);
const checksum = buffer => { let sum = 0; const padded = pad(buffer); for (let i=0;i<padded.length;i+=4) sum = (sum + padded.readUInt32BE(i)) >>> 0; return sum; };
const tags = Object.keys(tables).sort();
const header = table(12, [[0,'writeUInt32BE',0x10000],[4,'writeUInt16BE',tags.length],[6,'writeUInt16BE',128],[8,'writeUInt16BE',3],[10,'writeUInt16BE',tags.length * 16 - 128]]);
let offset = 12 + tags.length * 16;
const directory = [], contents = [];
let headOffset;
for (const tag of tags) {
  const data = tables[tag], record = Buffer.alloc(16); record.write(tag,0);
  record.writeUInt32BE(checksum(data),4); record.writeUInt32BE(offset,8); record.writeUInt32BE(data.length,12);
  directory.push(record); contents.push(pad(data));
  if (tag === 'head') headOffset = offset;
  offset += pad(data).length;
}
const font = Buffer.concat([header, ...directory, ...contents]);
font.writeUInt32BE((0xb1b0afba - checksum(font)) >>> 0,headOffset + 8);
writeFileSync(new URL('../assets/bakery-pixel.ttf',import.meta.url),font);
console.log(`Generated Bakery Pixel (${font.length} bytes).`);
