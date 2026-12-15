// Offline handout: include all code, art and content in a single portable HTML.
const fs = require('node:fs');
const path = require('node:path');
const docs = path.join(__dirname, '../docs');
const out = path.join(__dirname, '../build');
function read(file) {
  return fs.readFileSync(path.join(docs, file), 'utf8');
}
function singleFile() {
  const icon = fs.readFileSync(path.join(docs, 'assets/pet-192.png')).toString('base64');
  return read('index.html')
    .replace(/<link rel="manifest"[^>]*>/, '')
    .replace(/<link rel="apple-touch-icon"[^>]*>/, '')
    .replace('./assets/pet-192.png', 'data:image/png;base64,' + icon)
    .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + read('garden.css') + '</style>')
    .replace(/<script defer src="(.+?)"><\/script>/g, (_, file) => {
      const src = read(file)
        .replaceAll('</script', '<\\/script')
        .replace("new URL('./?mini=1', location.href)", "new URL('?mini=1', location.href)")
        .replace("if ('serviceWorker' in navigator", "if (false && 'serviceWorker' in navigator");
      return '<script>\n' + src + '\n</script>';
    })
    .replace(
      /<head>([\s\S]*?)(<script>[\s\S]*?)<\/head>([\s\S]*?)<\/body>/,
      (_, head, scripts, body) => '<head>' + head + '</head>' + body + scripts + '</body>',
    );
}
if (require.main === module) {
  fs.mkdirSync(out, { recursive: true });
  const dest = path.join(out, 'caomu.html');
  fs.writeFileSync(dest, singleFile());
  console.log('Generated build/caomu.html');
}
module.exports = singleFile;
