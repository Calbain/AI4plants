(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const { facts, pets, sources } = Flora,
    G = Garden;
  const native = window.webkit?.messageHandlers?.grove;
  const post = (name) => native?.postMessage(name);
  const key = native
    ? 'bencaoxin.desktop.v1'
    : 'bencaoxin.pet.v1:' + location.pathname.replace(/index\.html$/, '');
  let mini = !!native || new URLSearchParams(location.search).has('mini');
  let state = G.restore(null),
    memoryOnly = false,
    period = 'auto',
    timer,
    visitorDay,
    current;
  let tapCount = 0,
    drag = null,
    ignoreClick = false,
    floatWindow;
  function node(tag, text, cls) {
    const e = document.createElement(tag);
    if (text !== undefined) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  }
  function button(text, fn, cls = 'text') {
    const e = node('button', text, cls);
    e.type = 'button';
    e.onclick = fn;
    return e;
  }
  function picture(pet) {
    const c = node('canvas');
    c.width = c.height = 32;
    c.setAttribute('aria-hidden', 'true');
    Artwork.sprite(c, pet);
    return c;
  }
  function read() {
    try {
      state = G.restore(JSON.parse(localStorage.getItem(key) || 'null'));
    } catch {
      memoryOnly = true;
    }
  }
  function write() {
    try {
      localStorage.setItem(key, JSON.stringify(state));
      memoryOnly = false;
    } catch {
      memoryOnly = true;
    }
    $('status').textContent = memoryOnly ? '存储不可用，记录仅保留在当前窗口。' : '';
  }
  const progress = () => G.progress(state, state.pet);
  const byPet = () => G.forPet(state.pet);
  const companion = () => pets[state.pet];
  const known = () => Object.hasOwn(state.picks, current.id);
  function setMode() {
    document.documentElement.classList.toggle('mini', mini);
    document.documentElement.classList.toggle('native', !!native);
    $('open-mini').lastChild.textContent = native ? '回到桌面' : '桌面陪伴';
    $('actor').style.left = '50%';
    if (!mini) redraw();
  }
  function setLight() {
    const date = new Date(),
      stamp = G.day(date);
    if (visitorDay !== stamp) {
      visitorDay = G.visit(state, date);
      write();
      current = G.daily(state, state.pet, date);
      showStory();
      stats();
    }
    const scene = period === 'auto' ? G.light(date.getHours()) : period;
    if (document.body.dataset.light !== scene || $('back').dataset.pet !== state.pet) {
      Valley.paint($('back'), state.pet, scene);
      document.body.dataset.light = scene;
      $('back').dataset.pet = state.pet;
    }
    const label = { dawn: '晨光', day: '白昼', dusk: '黄昏', night: '星夜' }[scene];
    $('time').textContent =
      label +
      '  ·  ' +
      (period === 'auto' ? date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : '手动');
  }
  $('time').onclick = () => {
    const order = ['auto', 'dawn', 'day', 'dusk', 'night'];
    period = order[(order.indexOf(period) + 1) % order.length];
    setLight();
    say(
      period === 'auto'
        ? '又跟着你的时钟走啦。'
        : {
            dawn: '早安，新的一天。',
            day: '晒一会儿太阳吧。',
            dusk: '抬头看，天边的云变色了！',
            night: companion().night,
          }[period],
    );
  };
  for (let i = 0; i < 16; i++) {
    const e = node('i');
    e.style.left = ((i * 37) % 100) + '%';
    e.style.top = ((i * 13) % 66) + '%';
    e.style.animationDelay = -i * 1.7 + 's';
    $('drift').append(e);
  }
  function draw(blink = false) {
    Artwork.sprite($('face'), state.pet, blink || state.quiet, progress().stage === '花开', state.quiet);
    $('actor').classList.toggle('nap', state.quiet);
    $('quiet').textContent = state.quiet ? '叫醒我' : '打个盹';
    $('rest').textContent = state.quiet ? '唤醒' : '打盹';
    $('quiet').setAttribute('aria-pressed', String(state.quiet));
    $('touch').setAttribute('aria-label', (state.quiet ? '叫醒' : '摸摸') + companion().name);
  }
  function stats() {
    $('name').textContent = companion().name;
    $('latin').textContent = companion().latin;
    $('days').textContent = '一起度过 ' + state.dates.length + ' 天　·　' + state.notes.length + ' 条发现';
    $('total').textContent = Object.keys(state.picks).length + '/' + facts.length;
    const { total, count, stage } = progress();
    $('stage').textContent = stage + ' ' + count + '/' + total;
    $('leaves').replaceChildren(
      ...Array.from({ length: total }, (_, i) => node('i', null, i < count ? 'lit' : '')),
    );
    for (const el of $('companions').children) el.setAttribute('aria-pressed', el.dataset.pet === state.pet);
    draw();
  }
  function say(text) {
    $('speech').textContent = state.quiet ? '呼……轻轻点我就醒了。' : text;
    constrain();
  }
  function opening() {
    if (mini) return known() ? current.whisper : '猜猜看，' + current.question;
    if (known()) return current.title;
    return companion().arrival;
  }
  function animate() {
    const act = { persimmon: 'hop', maple: 'wave', ginkgo: 'twirl' }[state.pet];
    const actor = $('actor');
    actor.removeAttribute('data-act');
    void actor.offsetWidth;
    actor.dataset.act = act;
    $('reactions').replaceChildren(node('i'), node('i'));
    draw(true);
    setTimeout(() => draw(), 185);
    clearTimeout(timer);
    timer = setTimeout(() => {
      actor.removeAttribute('data-act');
      $('reactions').replaceChildren();
    }, 1100);
  }
  function nap() {
    state.quiet = !state.quiet;
    write();
    draw();
    say('睡得好香。我们继续吧！');
  }
  $('quiet').onclick = $('rest').onclick = nap;
  $('touch').onclick = (e) => {
    if (ignoreClick && e.detail) {
      ignoreClick = false;
      return;
    }
    if (state.quiet) {
      nap();
      return;
    }
    const words = [
      companion().greetings[0],
      current.whisper,
      companion().greetings[1],
      current.question,
      companion().greetings[2],
    ];
    const last = state.notes.find((n) => G.byId.get(n.card).pet === state.pet);
    if (last && state.recall)
      words.splice(1, 0, '你上次说过，“' + last.text.slice(0, 17) + (last.text.length > 17 ? '…' : '') + '”');
    say(words[tapCount++ % words.length]);
    animate();
  };
  function constrain(x) {
    if (mini) return;
    const area = $('valley').clientWidth;
    const margin = Math.min(area / 2, Math.max($('speech').offsetWidth, $('actor').offsetWidth) / 2 + 10);
    const point = x ?? $('actor').offsetLeft;
    $('actor').style.left = Math.min(area - margin, Math.max(margin, point)) + 'px';
  }
  $('touch').onpointerdown = (e) => {
    if (e.button !== 0) return;
    ignoreClick = false;
    drag = { x: e.clientX, left: $('actor').offsetLeft, id: e.pointerId };
    $('touch').setPointerCapture(e.pointerId);
  };
  $('touch').onpointermove = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 5) ignoreClick = true;
    if (ignoreClick && !mini) constrain(drag.left + dx);
  };
  $('touch').onlostpointercapture = () => {
    drag = null;
  };
  window.addEventListener('resize', () => {
    $('actor').style.left = '50%';
  });
  function idle() {
    if (!document.hidden && !state.quiet && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      draw(true);
      setTimeout(() => draw(), 140);
    }
    setTimeout(idle, 3100 + Math.random() * 4700);
  }
  setTimeout(idle, 3500);
  // No automatic pop-ups, repeated notification requests, or decay.
  setInterval(() => {
    if (document.hidden || state.quiet || $('dialog').open) return;
    // The desk companion can teach in place, without opening a quiz.
    if (mini) {
      const all = byPet();
      current = all[(all.indexOf(current) + 1) % all.length];
      showStory();
      say(current.whisper);
      return;
    }
    const topics = [companion().greetings[0], current.question, current.whisper, companion().greetings[2]];
    say(topics[tapCount++ % topics.length]);
  }, 90000);
  function select(id, card) {
    state.pet = id;
    state.quiet = false;
    tapCount = 0;
    current = card || G.daily(state, id, new Date());
    $('actor').style.left = '50%';
    write();
    redraw();
  }
  function next() {
    const all = byPet();
    current = all[(all.indexOf(current) + 1) % all.length];
    showStory();
    say(known() ? current.title : current.question);
  }
  $('next').onclick = next;
  $('change').onclick = () => select(G.ids[(G.ids.indexOf(state.pet) + 1) % G.ids.length]);
  for (const id of G.ids) {
    const el = button(
      pets[id].name,
      () => {
        if (id !== state.pet) select(id);
        else $('touch').click();
      },
      '',
    );
    el.prepend(picture(id));
    el.dataset.pet = id;
    $('companions').append(el);
  }
  function showStory() {
    if (!current) return;
    const done = known();
    $('label').textContent =
      companion().name +
      (done ? '的收藏' : '问你') +
      '　' +
      String(byPet().indexOf(current) + 1).padStart(2, '0') +
      ' / ' +
      String(byPet().length).padStart(2, '0');
    $('question').textContent = current.question;
    $('answer').hidden = !done;
    $('choices').replaceChildren(
      ...current.choices.map((text, i) => {
        const b = button(
          text,
          () => {
            if (!G.pick(state, current.id, i)) return;
            state.quiet = false;
            write();
            stats();
            showStory();
            animate();
            say(
              progress().count === progress().total
                ? '花开啦！谢谢你陪我长大。'
                : i === current.correct
                  ? companion().joy
                  : '又发现了一个小秘密！',
            );
          },
          '',
        );
        b.prepend(node('b', String.fromCharCode(65 + i)));
        b.disabled = done;
        if (done) {
          if (i === current.correct) b.className = 'correct';
          else if (i === state.picks[current.id]) b.className = 'wrong';
        }
        return b;
      }),
    );
    if (done) {
      const right = current.choices[current.correct];
      $('feedback').textContent =
        (state.picks[current.id] === current.correct ? '答对啦！' : '原来是') + right + '。';
      $('explain').textContent = current.explain;
      $('look').textContent = current.look;
    }
  }
  function redraw() {
    setLight();
    stats();
    say(opening());
    showStory();
    $('ask').value = '';
    $('reply').hidden = true;
    const prompts = companion().prompts || [byPet()[0].question];
    $('ask').placeholder = '比如，' + prompts[0];
    $('suggest').replaceChildren(
      ...prompts.map((s) =>
        button(
          s,
          () => {
            $('ask').value = s;
            ask(s);
          },
          '',
        ),
      ),
    );
  }
  function modal(title) {
    $('dialog-title').textContent = title;
    $('inside').replaceChildren();
    if (!$('dialog').open) $('dialog').showModal();
    $('dialog').scrollTop = 0;
    return $('inside');
  }
  const close = () => $('dialog').close();
  $('close').onclick = close;
  function cite(f) {
    const box = modal('这条知识从哪里来？');
    box.append(node('h3', f.title), node('p', f.explain));
    for (const ref of f.refs) {
      const [who, where, href] = sources[ref],
        s = node('section');
      s.append(node('strong', who));
      if (href) {
        const a = node('a', where);
        a.href = href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        s.append(a);
      } else
        s.append(node('p', where), node('p', '活动记录未附公开全文。此处说明本社的一次实践方法。', 'dim'));
      box.append(s);
    }
    box.append(node('p', '科普文字由项目整理。角色对白是拟人化表达，外部原文需联网查看。', 'dim'));
  }
  $('source').onclick = () => cite(current);
  function showCard(f) {
    close();
    select(f.pet, f);
    $('story').scrollIntoView({ block: 'nearest' });
  }
  function ask(q) {
    const list = G.lookup(q, state.pet),
      area = $('reply');
    area.replaceChildren();
    area.hidden = false;
    if (!list.length) {
      area.append(
        node('strong', '这题我还没有把握。'),
        node('p', '试试加上植物名称和想了解的部位。也可以先把问题记下来。'),
        button('记下问题', () => noteDialog(q)),
      );
      return;
    }
    if (list.length > 1) {
      area.append(node('p', '你想聊的是哪一个？'));
      for (const f of list) area.append(button(f.title, () => ask(f.title)));
      return;
    }
    const f = list[0];
    area.append(
      node('strong', pets[f.pet].name + ' · ' + f.title),
      node('p', f.explain),
      button('查出处', () => cite(f)),
      button('和' + pets[f.pet].name + '聊这题', () => showCard(f)),
    );
  }
  $('form').onsubmit = (e) => {
    e.preventDefault();
    ask($('ask').value.trim());
  };
  $('ask').oninput = () => ($('reply').hidden = true);
  $('book').onclick = () => {
    const box = modal('草木图鉴　' + $('total').textContent);
    box.append(node('p', '每聊完一个新问题，桌宠就长出一片叶子。集齐它的所有叶子，头上会开花。', 'dim'));
    for (const id of G.ids) {
      const p = G.progress(state, id),
        h = node('h3', pets[id].name + '　' + p.stage + ' ' + p.count + '/' + p.total, 'inline');
      h.prepend(picture(id));
      box.append(h);
      for (const f of G.forPet(id)) {
        const done = Object.hasOwn(state.picks, f.id);
        box.append(
          button((done ? '已读　' : '未读　') + (done ? f.title : f.question), () => showCard(f), 'listing'),
        );
      }
    }
  };
  function noteDialog(prefill = '') {
    const f = current;
    const box = modal(prefill ? '留一个问题' : '记下我的发现');
    const text = node('textarea');
    text.rows = 4;
    text.maxLength = 160;
    text.setAttribute('aria-label', '我的记录');
    text.placeholder = '今天，我看到……';
    text.value = prefill;
    box.append(
      node('p', prefill ? '问题会保存在当前桌宠的观察簿里。' : f.look),
      text,
      node(
        'p',
        '仅存当前设备，最多 160 字。' +
          (state.recall ? '轻点桌宠时，它偶尔会提起这件事。可在关于页面关闭。' : '已关闭在气泡里显示记录。'),
        'dim',
      ),
      button(
        '存入观察簿',
        () => {
          if (!G.note(state, f.id, text.value, new Date())) {
            text.focus();
            return;
          }
          write();
          stats();
          close();
          say(memoryOnly ? '这次只能暂时记在这里。' : '记住啦，下次再一起看。');
        },
        'primary',
      ),
    );
    text.focus();
  }
  $('note').onclick = () => noteDialog();
  function journal() {
    const box = modal('观察簿');
    box.append(button('写下新发现', () => noteDialog(), 'primary'));
    if (!state.notes.length) box.append(node('p', '下次散步时，带一条有趣的发现回来吧。'));
    if (state.notes.length && !native) {
      box.append(
        button(
          '导出观察记录',
          () => {
            const file = new Blob([JSON.stringify(state.notes, null, 2)], { type: 'application/json' });
            const a = node('a');
            a.href = URL.createObjectURL(file);
            a.download = 'bencaoxin-observations.json';
            document.body.append(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 30000);
          },
          'text',
        ),
      );
    }
    for (const n of state.notes) {
      const row = node('section');
      const del = button('移除', () => {
        del.textContent = '确认移除这条记录';
        del.onclick = () => {
          state.notes = state.notes.filter((x) => x !== n);
          write();
          stats();
          journal();
          say(opening());
        };
      });
      row.append(
        node(
          'strong',
          pets[G.byId.get(n.card).pet].name + '　' + new Date(n.time).toLocaleDateString('zh-CN'),
        ),
        node('p', n.text),
        del,
      );
      box.append(row);
    }
  }
  $('notes').onclick = journal;
  $('about').onclick = () => {
    const box = modal('关于草木之间');
    const recall = button(
      '',
      () => {
        state.recall = !state.recall;
        write();
        recall.textContent = state.recall ? '关闭气泡里的观察回忆' : '允许气泡回忆观察';
        say(opening());
      },
      'secondary',
    );
    recall.textContent = state.recall ? '关闭气泡里的观察回忆' : '允许气泡回忆观察';
    box.append(recall);

    box.append(
      node('p', '本草心社 · 开源像素桌宠 0.1.0'),
      node('p', '点点小伙伴，或把它拖到山谷另一边。切换时段可以看四种天色。打盹时它会安静地等你。'),
      node(
        'p',
        '知识卡由项目整理，答案仅在本地匹配。点“查出处”回看参考资料。不会自动上传你的问题或观察记录。',
      ),
      node(
        'p',
        '第一次打开后，在支持的浏览器中可通过菜单把网站安装到桌面。浏览器与 Mac 小窗分别在本地保存数据。',
        'dim',
      ),
    );
  };
  function expand() {
    if (native) {
      mini = false;
      post('expand');
      setMode();
      window.scrollTo(0, 0);
      return;
    }
    if (mini) {
      if (window.opener && !window.opener.closed) {
        window.opener.postMessage({ kind: 'grove-back', card: current.id }, location.origin);
        window.opener.focus();
        window.close();
      } else window.location.href = location.pathname;
    } else $('story').scrollIntoView({ block: 'center' });
  }
  $('speech').onclick = expand;
  $('expand').onclick = expand;
  $('move').onpointerdown = (e) => {
    if (e.button === 0) post('drag');
  };
  $('exit').onclick = () => {
    if (native) post('quit');
    else window.close();
  };
  $('open-mini').onclick = async () => {
    if (native) {
      close();
      window.scrollTo(0, 0);
      mini = true;
      post('mini');
      setMode();
      say(opening());
      return;
    }
    if (floatWindow && !floatWindow.closed) {
      floatWindow.focus();
      return;
    }
    if (window.documentPictureInPicture?.requestWindow) {
      try {
        const w = await window.documentPictureInPicture.requestWindow({ width: 310, height: 274 });
        const frame = w.document.createElement('iframe');
        frame.src = new URL('./?mini=1', location.href).href;
        frame.title = '草木之间';
        frame.style.cssText = 'border:0;width:100%;height:100%;display:block';
        w.document.body.style.cssText = 'margin:0;height:100vh';
        w.document.body.append(frame);
        floatWindow = w;
        return;
      } catch {
        /* Some browser contexts only allow a standard pop-up. */
      }
    }
    floatWindow = window.open('?mini=1', 'bencaoxin-companion', 'popup,width=310,height=274');
    if (!floatWindow) {
      const box = modal('桌面陪伴');
      const a = node('a', '在新标签页打开迷你桌宠');
      a.href = '?mini=1';
      a.target = '_blank';
      a.rel = 'noopener';
      box.append(node('p', '浏览器未打开小窗。可手动打开迷你版，或使用 Mac 桌面版。'), a);
    }
  };
  window.addEventListener('storage', (e) => {
    if (e.key !== key) return;
    const old = state.pet;
    read();
    if (old !== state.pet) {
      current = G.daily(state, state.pet, new Date());
      redraw();
    } else {
      stats();
      showStory();
      if (mini) say(opening());
    }
  });
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || !floatWindow) return;
    if (e.source === floatWindow && e.data?.kind === 'grove-back') {
      const card = G.byId.get(e.data.card);
      if (card) showCard(card);
      return;
    }
    if (floatWindow.closed) return;
    try {
      if (e.source !== floatWindow.document.querySelector('iframe')?.contentWindow) return;
    } catch {
      return;
    }
    if (e.data?.kind === 'grove-back') {
      const card = G.byId.get(e.data.card);
      if (card) showCard(card);
      window.focus();
      $('story').scrollIntoView({ block: 'center' });
    }
    if (e.data?.kind === 'grove-back' || e.data === 'quit') floatWindow.close();
  });
  if (window.parent !== window && mini) {
    $('speech').onclick = $('expand').onclick = () =>
      parent.postMessage({ kind: 'grove-back', card: current.id }, location.origin);
    $('exit').onclick = () => parent.postMessage('quit', location.origin);
  }
  read();
  visitorDay = G.visit(state, new Date());
  write();
  current = G.daily(state, state.pet, new Date());
  setMode();
  if (mini) redraw();
  if (native) post('ready');
  setInterval(setLight, 60000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) setLight();
  });
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      $('status').textContent = '此浏览器暂时无法缓存离线版。';
    });
  }
})();
