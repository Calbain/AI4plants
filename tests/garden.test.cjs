const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const doc = (f) => fs.readFileSync(__dirname + '/../docs/' + f, 'utf8');
const core = doc('js/plants.js') + '\n' + doc('js/garden.js');
const { G, F } = vm.runInNewContext(core + '\n({G:Garden,F:Flora})');
const cases = [
  ['persimmon', '柿子为什么涩？', 'astringency'],
  ['ginkgo', '为什么柿子吃了嘴巴发干？', 'astringency'],
  ['persimmon', '柿饼上的白霜是什么？', 'bloom'],
  ['maple', '柿蒂是什么？', 'calyx'],
  ['persimmon', '那四片是什么？', 'calyx'],
  ['persimmon', '柿树的树皮是什么样？', 'bark'],
  ['ginkgo', '银杏的叶脉是什么样？', 'veins'],
  ['ginkgo', '叶脉怎么分叉？', 'veins'],
  ['ginkgo', '它的叶脉是什么样的？', 'veins'],
  ['ginkgo', '秋天为什么会变黄？', 'yellow'],
  ['ginkgo', '黄叶里的黄色从哪里来？', 'yellow'],
  ['ginkgo', '银杏为什么被称为活化石？', 'fossil'],
  ['persimmon', '银杏是活化石吗', 'fossil'],
  ['ginkgo', '白果是种子吗', 'seed'],
  ['maple', '怎么和枫香区分？', 'lobes'],
  ['maple', '落叶怎么做拓染？', 'print'],
  ['ginkgo', '可以摘树叶来拓印吗？', 'print'],
  ['maple', '鸡爪槭的翅果是什么样？', 'samara'],
  ['maple', '怎么认鸡爪槭？', 'lobes'],
  ['maple', '它的叶缘是什么样的？', 'edges'],
  ['maple', '鸡爪槭和枫香怎么比较？', 'lobes'],
  ['persimmon', '银杏和柿子的果实一样吗？', null],
  ['ginkgo', '银杏能活多久？', null],
  ['maple', '可以用鸡爪槭的叶子治病吗？', null],
  ['maple', '香樟的树皮是什么样？', null],
  ['ginkgo', '白果能吃吗？', null],
  ['ginkgo', '栾树的果实长什么样？', null],
  ['persimmon', '柿子怎么种植？', null],
  ['persimmon', '冰箱里的白霜是什么？', null],
  ['maple', '', null],
];
for (const [id, q, goal] of cases)
  test(id + ' / ' + q, () => {
    assert.equal(G.lookup(q, id)[0]?.id ?? null, goal);
  });
test('科普卡 ID 唯一、答案有效、参考资料存在，每张都可以用标题检索', () => {
  assert.equal(G.byId.size, F.facts.length);
  for (const pet of G.ids) assert.ok(G.forPet(pet).length);
  for (const f of F.facts) {
    assert.ok(G.ids.includes(f.pet) && f.choices[f.correct] && f.refs.length && f.explain && f.look);
    assert.equal(new Set(f.choices).size, f.choices.length);
    for (const r of f.refs) {
      const source = F.sources[r];
      assert.ok(source?.[0] && source[1]);
      assert.ok(r === 'club' || new URL(source[2]).protocol === 'https:');
    }
    assert.equal(G.lookup(f.title, f.pet)[0]?.id, f.id);
  }
});
test('独立的成长、不能刷分、错题也能阅读', () => {
  const st = G.restore();
  assert.equal(G.pick(st, 'no', 1), false);
  assert.equal(G.pick(st, 'veins', -1), false);
  for (const f of G.forPet('ginkgo')) {
    assert.equal(G.pick(st, f.id, (f.correct + 1) % 3), true);
    assert.equal(G.pick(st, f.id, f.correct), false);
  }
  assert.equal(G.progress(st, 'ginkgo').stage, '花开');
  assert.equal(G.progress(st, 'persimmon').count, 0);
});
test('日期按本地日历计算，隔天不扣分', () => {
  const st = G.restore();
  const a = new Date(2026, 0, 1, 23),
    b = new Date(2026, 0, 2, 0);
  G.visit(st, a);
  G.visit(st, a);
  G.pick(st, 'calyx', 0);
  assert.equal(G.daily(st, 'persimmon', a).id, 'calyx');
  G.visit(st, b);
  assert.equal(st.dates.length, 2);
  assert.notEqual(G.daily(st, 'persimmon', b).id, 'calyx');
  assert.equal(G.progress(st, 'persimmon').count, 1);
  assert.equal([0, 5, 8, 17, 20].map(G.light).join(','), 'night,dawn,day,dusk,night');
});
test('空笔记丢弃、同话题的两次发现都保留、存档可恢复', () => {
  const st = G.restore({ picks: { bad: 2, seed: 100 }, pet: 'unknown', notes: [{}, null, 'bad'] });
  assert.equal(st.pet, 'persimmon');
  assert.equal(st.notes.length, 0);
  assert.equal(Object.keys(st.picks).length, 0);
  assert.equal(G.note(st, 'calyx', ' ', new Date()), false);
  for (const value of ['first', 'second']) G.note(st, 'calyx', value, new Date());
  const copy = G.restore(JSON.parse(JSON.stringify(st)));
  assert.equal(copy.notes.length, 2);
  assert.equal(copy.notes[0].text, 'second');
});
test('所有页面、图标、缓存均使用项目子目录下的相对路径', () => {
  const base = 'https://example.org/bencaoxin-pet/';
  const html = doc('index.html');
  const worker = doc('sw.js');
  const cache = vm.runInNewContext(worker + '\nfiles', {
    URL,
    self: { registration: { scope: base }, addEventListener() {} },
  });
  const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((x) => x[1]);
  for (const icon of JSON.parse(doc('manifest.webmanifest')).icons) refs.push(icon.src);
  for (const link of refs) assert.ok(cache.includes(link), link);
  for (const path of cache) {
    assert.ok(new URL(path, base).href.startsWith(base));
    assert.ok(doc(path === './' ? 'index.html' : path).length, path);
  }
  for (const name of refs.filter((v) => v.endsWith('.js'))) new vm.Script(doc(name));
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map((r) => r[1]);
  assert.equal(ids.length, new Set(ids).size);
  for (const m of doc('js/main.js').matchAll(/\$\('([^']+)'\)/g)) assert.ok(ids.includes(m[1]), m[1]);
});
test('所有推荐问句只指向一张卡，小窗对白适合短读', () => {
  for (const id of G.ids) {
    for (const prompt of F.pets[id].prompts) {
      const matches = G.lookup(prompt, id);
      assert.equal(matches.length, 1, prompt);
      assert.equal(matches[0].pet, id);
    }
  }
  for (const f of F.facts) assert.ok(f.whisper && f.whisper.length <= 40, f.id);
  assert.equal(G.restore({ recall: false }).recall, false);
});
test('桌面版能打开所有资料卡的 HTTPS 来源', () => {
  const native = fs.readFileSync(__dirname + '/../macos/Grove.swift', 'utf8');
  for (const [, , url] of Object.values(F.sources))
    if (url) assert.ok(native.includes('"' + new URL(url).hostname + '"'));
});
test('单文件内嵌科普卡、脚本和图标，脚本位于界面后方', () => {
  const html = require('../scripts/standalone.cjs')();
  assert.doesNotMatch(html, /<(?:script|img)[^>]*src=|<link[^>]*href="\.\//);
  assert.ok(html.includes('data:image/png;base64,'));
  assert.ok(html.indexOf('<script>') > html.indexOf('</dialog>'));
  const code = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.equal(code.length, 5);
  new vm.Script(code.join('\n'));
  assert.equal(vm.runInNewContext(code[0] + '\nFlora.facts.length'), F.facts.length);
});
