/* A 480 x 176 pixel valley. Repaint the background only when the light or tree changes. */
const Valley = (() => {
  const colors = {
    dawn: [
      '#91b9d8',
      '#f7c7a8',
      '#fff4c3',
      '#fcdfba',
      '#b29baa',
      '#8889a0',
      '#607c85',
      '#385f63',
      '#bbbec2',
      '#fbdfaf',
      '#779370',
      '#41624d',
      '#263f39',
    ],
    day: [
      '#73c3e1',
      '#d7efcf',
      '#fff2a0',
      '#fff8dc',
      '#9bc5ba',
      '#6ba7a7',
      '#558b83',
      '#397066',
      '#68b8bb',
      '#c4e6cb',
      '#95bf58',
      '#658f41',
      '#294f38',
    ],
    dusk: [
      '#8f8ac5',
      '#ffc987',
      '#fff2b8',
      '#ffd4ae',
      '#d89892',
      '#aa7a87',
      '#775f7d',
      '#494b65',
      '#a88092',
      '#ffddab',
      '#A49450',
      '#63703e',
      '#243e37',
    ],
    night: [
      '#162548',
      '#50668d',
      '#fff1be',
      '#6f7b9d',
      '#495589',
      '#37456f',
      '#28385b',
      '#182d4b',
      '#364e78',
      '#b0cfdf',
      '#407067',
      '#264645',
      '#132c34',
    ],
  };
  const palettes = {
    persimmon: ['#173e37', '#28583f', '#447641', '#709947', '#b5bf54'],
    ginkgo: ['#583f38', '#9f5b2e', '#d08027', '#e6af32', '#ffdb63'],
    maple: ['#4d303d', '#7e3937', '#a84633', '#dc6237', '#f99948'],
  };
  function paint(canvas, pet, period) {
    const ctx = canvas.getContext('2d');
    let seed = 1973;
    const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const int = (max) => Math.floor(rnd() * max);
    const [top, bottom, sun, cloud, far, near, middle, bank, water, glint, field, grass, shade] =
      colors[period];
    const night = period === 'night',
      leaf = palettes[pet];
    function rect(c, x, y, w = 1, h = 1) {
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(x), Math.round(y), w, h);
    }
    function dot(c, x, y, r, s = r) {
      for (let j = -s; j <= s; j++) {
        const k = Math.round(r * Math.sqrt(1 - (j / s) ** 2));
        rect(c, x - k, y + j, 2 * k + 1);
      }
    }
    const sky = ctx.createLinearGradient(0, 0, 0, 93);
    sky.addColorStop(0, top);
    sky.addColorStop(1, bottom);
    for (let y = 0; y < 98; y += 4) rect(sky, 0, y, 480, 4);
    if (night)
      for (let i = 0; i < 102; i++) {
        let x = int(480),
          y = int(78);
        rect(i % 3 ? '#d5eeff' : '#ffde9c', x, y);
        if (i % 11 === 0) {
          rect('#ffedc3', x - 1, y, 3);
          rect('#ffedc3', x, y - 1, 1, 3);
        }
      }
    const xSun = 320,
      ySun = period === 'day' ? 35 : 52;
    dot(sun, xSun, ySun, 15);
    if (night) dot('#394d76', xSun - 6, ySun - 5, 13);
    for (let i = 0; i < 22; i++) {
      let x = int(460) - 28,
        y = 19 + int(52);
      if (x > 140 && x < 295) continue;
      ctx.globalAlpha = 0.48 + rnd() * 0.36;
      rect(cloud, x, y, 20 + int(38), 2);
      for (let k = 0; k < 4; k++) rect(cloud, x + 7 + int(27), y - 1 - int(4), 10 + int(14), 3);
      rect(cloud, x - 4, y + 4, 10 + int(22));
    }
    ctx.globalAlpha = 1;
    for (const [i, c] of [far, near, middle, bank].entries()) {
      let drift = 0;
      for (let x = 0; x < 480; x++) {
        drift = drift * 0.93 + rnd() * 1.7 - 0.85;
        const y =
          77 +
          i * 11 +
          Math.sin(x / 32 + i * 1.8) * (10 - i * 2) +
          Math.cos(x / 15 + i * 2.1) * (5 - i) +
          Math.sin(x / 6) * 1.2 +
          drift;
        rect(c, x, y, 1, 118 - Math.round(y));
        if (i >= 2 && int(4) === 0) {
          const h = 1 + int(6);
          rect(c, x, y - h, 1, h + 2);
          rect(c, x - 1, y - 2, 3, 4);
        }
      }
    }
    rect(water, 0, 112, 480, 45);
    for (let i = 0; i < 170; i++) {
      const y = 113 + int(29);
      const x = i % 4 === 0 ? xSun + int(34) - 22 : int(480);
      ctx.globalAlpha = i % 4 === 0 ? 0.78 : 0.31;
      rect(i % 3 ? glint : bank, x, y, int(13) + 2);
    }
    ctx.globalAlpha = 1;
    // A little field station at the opposite shore.
    function cabin(x, y) {
      rect('#634641', x, y, 22, 11);
      rect('#bc7752', x + 2, y, 18, 10);
      rect(bank, x + 16, y - 9, 3, 9);
      rect('#392f3c', x - 3, y, 28, 2);
      for (let a = 0; a < 7; a++) rect('#473344', x - 2 + a, y - a, 26 - a * 2);
      rect('#89534d', x + 3, y - 6, 16);
      for (let i = 0; i < 3; i++)
        rect(night || period === 'dusk' ? '#ffdd81' : '#593e3c', x + 3 + 6 * i, y + 3, 4, 4);
      rect(bank, x + 11, y + 3, 4, 8);
      rect(bank, x - 4, y + 10, 31, 2);
    }
    cabin(146, 100);
    for (let x = 0; x < 480; x++) {
      const y = 139 - Math.abs(x - 237) * 0.105 + Math.sin(x / 15) * 2;
      rect(grass, x, y, 1, 176 - Math.round(y));
      rect(field, x, y - int(3), 1, 3 + int(7));
    }
    const tree = (x, y, r) => {
      const trunk = night ? '#182038' : '#473334';
      rect(trunk, x - 4, y - r * 2, 9, r * 2);
      rect(night ? '#242c40' : '#72503a', x + 1, y - r * 2, 3, r * 2 - 1);
      for (const sign of [-1, 1]) {
        for (let a = 0; a < r * 0.7; a++) rect(trunk, x + a * sign, y - r - a, 3, 6);
        rect(trunk, x - 5 + (sign === 1 ? 3 : -2), y - 2, 10, 3);
      }
      const cy = y - 2 * r;
      dot(leaf[0], x, cy, r, Math.round(r * 0.8));
      for (let j = 0; j < 75; j++) {
        const theta = rnd() * Math.PI * 2,
          rad = r * Math.sqrt(rnd());
        const a = x + Math.sin(theta) * rad,
          b = cy + Math.cos(theta) * rad * 0.86;
        const radius = 3 + int(7);
        const level = Math.min(3, Math.max(0, Math.floor(((cy - b) / r) * 1.8 + 1.63 + rnd())));
        dot(leaf[level], a, b, radius, Math.ceil(radius * 0.72));
        rect(leaf[level + 1], a - 3, b - radius * 0.65, 4, 2);
        if (pet === 'persimmon' && j % 6 === 0) {
          dot('#e87430', a, b + 2, 3);
          rect('#ffbe5a', a + 1, b, 2, 2);
          rect(leaf[0], a - 1, b - 2, 3);
        }
      }
    };
    for (const [x, y, s] of [
      [10, 127, 40],
      [56, 129, 22],
      [384, 124, 24],
      [442, 132, 46],
      [104, 139, 37],
      [361, 137, 30],
      [38, 149, 58],
      [465, 152, 62],
    ])
      tree(x, y, s);
    for (let i = 0; i < 480; i++) {
      const x = int(480),
        y = 146 + int(31);
      rect(i % 4 === 0 ? shade : field, x, y, 1 + int(4));
      if (i % 5 === 0) {
        rect(shade, x, y - 3, 1, 4);
        rect(i % 2 ? '#fff2ac' : '#ff9562', x - 1, y - 4, 3, 2);
      }
    }
    for (let i = 0; i < 145; i++) {
      const x = int(480),
        y = 167 + int(15) - Math.abs(240 - x) * 0.06,
        r = 3 + int(8);
      dot(shade, x, y + 5, r);
      rect(grass, x - 1, y + 5 - r, r - 1, 2);
    }
    if (night) {
      ctx.globalAlpha = 0.53;
      rect('#0c1d3c', 0, 115, 480, 61);
      ctx.globalAlpha = 1;
    }
    if (period === 'dusk') {
      ctx.globalAlpha = 0.14;
      rect('#752643', 0, 0, 480, 176);
      ctx.globalAlpha = 1;
    }
  }
  return { paint };
})();
