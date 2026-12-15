// Builds the web app into www/ for Netlify and for the Android APK.
// Also creates www/version.json + www/update.zip so installed apps can update themselves.
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const root = path.join(__dirname, '..'), out = path.join(root, 'www');
const version = String(process.env.OPSDESK_VERSION || Date.now());
fs.rmSync(out, { recursive: true, force: true });
const files = [];
const copy = (src) => {
  const s = path.join(root, src), d = path.join(out, src);
  if (fs.statSync(s).isDirectory()) { fs.mkdirSync(d, { recursive: true }); fs.readdirSync(s).forEach(f => copy(path.join(src, f))); }
  else { fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(s, d); files.push(src.split(path.sep).join('/')); }
};
['index.html', 'css', 'js'].forEach(copy);
fs.writeFileSync(path.join(out, 'js/version.js'), `window.OPSDESK_VERSION = "${version}";\n`);

// --- tiny zip writer (no dependencies) ---
const crcT = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = b => { let c = 0xFFFFFFFF; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const parts = [], central = []; let offset = 0;
for (const name of files) {
  const data = fs.readFileSync(path.join(out, name)), comp = zlib.deflateRawSync(data), nb = Buffer.from(name), crc = crc32(data);
  const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0, 6); lh.writeUInt16LE(8, 8); lh.writeUInt32LE(0, 10);
  lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(nb.length, 26); lh.writeUInt16LE(0, 28);
  parts.push(lh, nb, comp);
  const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0, 8); ch.writeUInt16LE(8, 10); ch.writeUInt32LE(0, 12);
  ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(nb.length, 28); ch.writeUInt32LE(offset, 42);
  central.push(ch, nb); offset += 30 + nb.length + comp.length;
}
const cd = Buffer.concat(central), end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
fs.writeFileSync(path.join(out, 'update.zip'), Buffer.concat([...parts, cd, end]));
fs.writeFileSync(path.join(out, 'version.json'), JSON.stringify({ version, url: 'update.zip', builtAt: new Date().toISOString() }, null, 2));
fs.writeFileSync(path.join(out, '_headers'), `/version.json\n  Access-Control-Allow-Origin: *\n  Cache-Control: no-cache\n/update.zip\n  Access-Control-Allow-Origin: *\n  Cache-Control: no-cache\n`);
console.log(`www/ ready – version ${version}, ${files.length} files`);
