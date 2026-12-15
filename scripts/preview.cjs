// Draw the repository cover with the same deterministic pixel brushes as the app.
// This tiny offline renderer implements only the operations used by the two brushes.
const fs = require('node:fs'),
  vm = require('node:vm'),
  zlib = require('node:zlib'),
  path = require('node:path');
const root = path.resolve(__dirname, '..');
const [scene, sprite] = ['scene', 'art'].map((f) =>
  fs.readFileSync(path.join(root, 'docs/js/' + f + '.js'), 'utf8'),
);
const { Valley, Artwork } = vm.runInNewContext(scene + '\n' + sprite + '\n({Valley,Artwork})');
const W = 480,
  H = 176,
  pixels = Buffer.alloc(W * H * 3);
const rgba = (s) => [1, 3, 5, 7].map((pos) => (pos >= s.length ? 255 : parseInt(s.slice(pos, pos + 2), 16)));
function brush(ox = 0, oy = 0, scale = 1) {
  const ctx = {
    globalAlpha: 1,
    clearRect() {},
    createLinearGradient(x1, y1, x2, y2) {
      const colors = [];
      return {
        addColorStop: (i, c) => {
          colors[i] = rgba(c);
        },
        at: (y) => colors[0].map((c, i) => Math.round(c + (colors[1][i] - c) * Math.min(1, y / y2))),
      };
    },
    fillRect(x, y, w, h) {
      for (let j = 0; j < h * scale; j++) {
        const yy = oy + Math.round(y * scale) + j;
        const vals = typeof this.fillStyle === 'string' ? rgba(this.fillStyle) : this.fillStyle.at(yy);
        const a = (this.globalAlpha * vals[3]) / 255;
        for (let i = 0; i < w * scale; i++) {
          const xx = ox + Math.round(x * scale) + i;
          if (xx < 0 || xx >= W || yy < 0 || yy >= H) continue;
          const p = (yy * W + xx) * 3;
          for (let k = 0; k < 3; k++) pixels[p + k] = Math.round((1 - a) * pixels[p + k] + a * vals[k]);
        }
      }
    },
  };
  return { getContext: () => ctx };
}
Valley.paint(brush(), 'persimmon', 'dusk');
Artwork.sprite(brush(135, 88, 2), 'ginkgo');
Artwork.sprite(brush(208, 77, 2), 'persimmon');
Artwork.sprite(brush(281, 88, 2), 'maple');
const scale = 3,
  pitch = W * scale * 3 + 1;
const scan = Buffer.alloc(pitch * H * scale);
for (let y = 0; y < H * scale; y++)
  for (let x = 0; x < W * scale; x++) {
    const off = 3 * (Math.floor(y / scale) * W + Math.floor(x / scale));
    pixels.copy(scan, y * pitch + 1 + x * 3, off, off + 3);
  }
function u32(v) {
  let out = Buffer.alloc(4);
  out.writeUInt32BE(v >>> 0);
  return out;
}
function chunk(name, bytes) {
  const body = Buffer.concat([Buffer.from(name), bytes]);
  let crc = -1;
  for (const b of body) {
    crc ^= b;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return Buffer.concat([u32(bytes.length), body, u32(~crc)]);
}
const header = Buffer.concat([u32(W * scale), u32(H * scale), Buffer.from([8, 2, 0, 0, 0])]);
fs.writeFileSync(
  path.join(root, 'guide/valley.png'),
  Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(scan, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]),
);
