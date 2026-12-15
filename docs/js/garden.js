/* Deterministic state transitions; no browser or network dependencies. */
const Garden = (({ pets, facts }) => {
  const ids = Object.keys(pets);
  const byId = new Map(facts.map((f) => [f.id, f]));
  const forPet = (id) => facts.filter((f) => f.pet === id);
  const day = (date) =>
    [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0'),
    ].join('-');
  function light(hour) {
    if (hour < 5 || hour >= 20) return 'night';
    if (hour < 8) return 'dawn';
    if (hour < 17) return 'day';
    return 'dusk';
  }
  function restore(raw) {
    const obj = raw && typeof raw === 'object' ? raw : {};
    const picks = {};
    for (const { id, choices } of facts) {
      const x = obj.picks?.[id];
      if (Number.isInteger(x) && x >= 0 && x < choices.length) picks[id] = x;
    }
    const notes = Array.isArray(obj.notes)
      ? obj.notes
          .filter(
            (x) =>
              x &&
              byId.has(x.card) &&
              typeof x.text === 'string' &&
              x.text.trim() &&
              typeof x.time === 'string' &&
              Number.isFinite(Date.parse(x.time)),
          )
          .map((n) => ({ text: n.text.trim().slice(0, 160), card: n.card, time: n.time }))
      : [];
    return {
      version: 1,
      pet: ids.includes(obj.pet) ? obj.pet : ids[0],
      picks,
      notes,
      dates: [
        ...new Set((Array.isArray(obj.dates) ? obj.dates : []).filter((d) => /^\d{4}-\d\d-\d\d$/.test(d))),
      ],
      quiet: obj.quiet === true,
      recall: obj.recall !== false,
    };
  }
  function visit(state, date) {
    const stamp = day(date);
    if (!state.dates.includes(stamp)) state.dates.push(stamp);
    return stamp;
  }
  function pick(state, id, index) {
    const f = byId.get(id);
    if (!f || !Number.isInteger(index) || index < 0 || index >= f.choices.length) return false;
    if (Object.hasOwn(state.picks, id)) return false;
    state.picks[id] = index;
    return true;
  }
  function progress(state, pet) {
    const all = forPet(pet),
      count = all.filter((f) => Object.hasOwn(state.picks, f.id)).length;
    return {
      count,
      total: all.length,
      stage: count === all.length ? '花开' : count >= 2 ? '长叶' : count ? '发芽' : '初见',
    };
  }
  function daily(state, pet, date) {
    const all = forPet(pet);
    if (!state.dates.length || state.dates.length === 1) return all[0];
    const seed = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
    const unseen = all.filter((f) => !Object.hasOwn(state.picks, f.id));
    const pool = unseen.length ? unseen : all;
    return pool[seed % pool.length];
  }
  function note(state, id, text, date) {
    if (!byId.has(id) || !text.trim()) return false;
    state.notes.unshift({ text: text.trim().slice(0, 160), card: id, time: date.toISOString() });
    return true;
  }
  const norm = (s) =>
    s
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]/gu, '');
  function lookup(query, pet) {
    const q = norm(query);
    if (
      !q ||
      /治疗|用药|中毒|过敏|能吃|能不能吃|食用|安全|有毒|剂量|治病|功效|孕|栽培|浇水|种植|养护|有几种|分布|原产|活多久|多少年|几年|适合种|哪里买|收成|病害|虫害/.test(
        q,
      )
    )
      return [];
    const direct = facts.find((f) => norm(f.title) === q || norm(f.question) === q);
    if (direct) return [direct];
    const mentioned = ids.filter((k) => pets[k].alias.some((a) => q.includes(a)));
    if (mentioned.length > 1) return [];
    const target = mentioned[0] || pet;
    if (!mentioned.length && /(苹果|梨树|桃树|香樟|樱花|梧桐|栾树|水杉|榆树|松树|香蕉|冬青|冰箱)/.test(q))
      return [];
    const contextual =
      /^(我想|请问|它|这|那|叶|黄|为什么|为啥|怎么|谁|哪|有|能|果|秋|落|摘|拓|可以|嘴|吃|银杏|树|头|四|涩|带|花|是|小|单宁|白|裂|翅|种|活化石|发|古|细|比较|枫香)/.test(
        q,
      );
    const allowed = (f) => f.pet === target || (!mentioned.length && f.id === 'print');
    const matches = [];
    for (const f of facts) {
      const hits = f.keys.filter((k) => q.includes(k) || q === norm(k));
      if (!allowed(f) || !hits.length || (!mentioned.length && !contextual && !f.keys.includes(q))) continue;
      matches.push({ f, score: Math.max(...hits.map((k) => k.length)) });
    }
    return matches.sort((a, b) => b.score - a.score).map((m) => m.f);
  }
  return { ids, byId, forPet, restore, visit, pick, note, day, light, progress, daily, lookup };
})(Flora);
