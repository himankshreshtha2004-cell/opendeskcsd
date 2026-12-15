// Copies the web app (index.html, css, js) into www/ for the Android build.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.join(root, 'www');
fs.rmSync(out, { recursive: true, force: true });
const copy = (src) => {
  const s = path.join(root, src), d = path.join(out, src);
  if (fs.statSync(s).isDirectory()) { fs.mkdirSync(d, { recursive: true }); fs.readdirSync(s).forEach(f => copy(path.join(src, f))); }
  else { fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(s, d); }
};
['index.html', 'css', 'js'].forEach(copy);
console.log('www/ ready');
