/* Núcleo do deck (mesmo motor da apresentação SNI): uma seção por vez, transição com GSAP,
   títulos palavra por palavra, contadores, navegação por teclado, roda, toque e pontos laterais. */
(() => {
  clearTimeout(window.__failsafe);
  const { gsap, SplitText, CONFIG, PREVIAS } = window;
  gsap.registerPlugin(SplitText);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // caixas (cantos redondos ou fundo): no Safari o desfoque cria um risco duro na borda; entram só com opacidade/movimento
  const boxy = (el) => { const c = getComputedStyle(el); return parseFloat(c.borderTopLeftRadius) > 0 || c.backgroundColor !== 'rgba(0, 0, 0, 0)' || c.backgroundImage !== 'none'; };
  const blurry = (els) => els.filter((el) => !boxy(el));
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ===== Montagem a partir da configuração (antes de dividir os títulos) =====
  const brl = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 }).format(v);
  const total = 1 + CONFIG.apresentacoes.length;                      // itens do orçamento: mapa + apresentações
  const tpl = $('#tpl-apresentacao'), credits = $('#resumo');          // as apresentações entram antes do resumo
  CONFIG.apresentacoes.forEach((nome, i) => {
    const s = tpl.content.firstElementChild.cloneNode(true);
    s.id = `apresentacao-${i + 1}`;
    s.dataset.title = nome;
    // ritmo Keynote: o mapa é claro, então as apresentações alternam escuro, claro, escuro…
    s.classList.replace('slide--dark', i % 2 ? 'slide--light' : 'slide--dark');
    $$('[data-nome]', s).forEach((el) => { el.textContent = nome; });
    $$('[data-kicker]', s).forEach((el) => { el.textContent = `Item ${i + 2} de ${total}`; });
    const slug = nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
    $$('[data-url]', s).forEach((el) => { el.textContent = `${slug}.com.br`; });
    const prev = PREVIAS[i % PREVIAS.length];                          // cada prévia com a sua animação (previas.js)
    $('[data-lead]', s).textContent = prev.lead;
    $('[data-art]', s).innerHTML = prev.build(`p${i}`);
    s.dataset.previa = i % PREVIAS.length;
    credits.before(s);
  });
  $$('[data-ap]').forEach((el) => { el.textContent = CONFIG.apresentacoes[+el.dataset.ap] || ''; });
  $$('[data-cliente]').forEach((el) => { el.textContent = CONFIG.cliente; });
  $$('[data-cliente-curto]').forEach((el) => { el.textContent = CONFIG.clienteCurto || CONFIG.cliente; });
  // total = mapa + cada apresentação; desconto total = de − por
  const { mapa, apresentacao } = CONFIG.precos, n = CONFIG.apresentacoes.length;
  CONFIG.precos.total = { de: mapa.de + apresentacao.de * n, por: mapa.por + apresentacao.por * n };
  const descontoTotal = CONFIG.precos.total.de - CONFIG.precos.total.por;
  $$('[data-desconto-total], [data-economia]').forEach((el) => { el.textContent = brl(descontoTotal); });

  // resumo: um cartão por item (mapa + apresentações), com os itens principais e o valor final
  const pct = (p) => `−${Math.round((1 - p.por / p.de) * 100)}%`;
  const RESUMO = [
    { nome: 'Mapa interativo 3D', desc: 'A cidade, os empreendimentos e os apartamentos em 3D.', preco: mapa,
      itens: ['3 empreendimentos em modelagem 3D', '4 tipos de apartamento em 3D', 'Painel do corretor e disponibilidade', 'Distância e tempo de carro reais'] },
    ...CONFIG.apresentacoes.map((nome) => ({ nome, desc: 'Apresentação comercial com a marca do empreendimento.', preco: apresentacao,
      itens: ['Slide por slide, visual premium', 'Gráficos de valorização', 'Mapa, vídeos e imprensa', 'Link próprio para o WhatsApp'] })),
  ];
  const rtpl = $('#tpl-resumo'), rail = $('#resumo .rail');
  RESUMO.forEach((r, i) => {
    const c = rtpl.content.firstElementChild.cloneNode(true);
    $('[data-kicker]', c).textContent = `Item ${i + 1}`;
    $('[data-nome]', c).textContent = r.nome;
    $('[data-desc]', c).textContent = r.desc;
    $('.rcard__items', c).innerHTML = r.itens.map((t) => `<li><svg><use href="#i-check"/></svg>${t}</li>`).join('');
    $('[data-old]', c).textContent = brl(r.preco.de);
    $('[data-pct]', c).textContent = pct(r.preco);
    $('[data-value]', c).textContent = brl(r.preco.por);
    rail.append(c);
  });
  $$('[data-whatsapp]').forEach((a) => { a.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(CONFIG.mensagem)}`; });
  $$('[data-price]').forEach((p) => {
    const { de } = CONFIG.precos[p.dataset.price];
    $('[data-old]', p).textContent = brl(de);
    $('[data-value]', p).textContent = brl(de);
    const { por } = CONFIG.precos[p.dataset.price];
    $('[data-pct]', p).textContent = `−${Math.round((1 - por / de) * 100)}%`;   // percentual de desconto, embaixo do valor antigo
    $('[data-desconto]', p).textContent = CONFIG.desconto;
  });

  // ===== Títulos: divididos em palavras (a entrada é feita pelo deck) =====
  // o trecho com degradê e os .nobr ficam inteiros (animam com "top", por serem inline)
  const units = new Map();
  $$('[data-split]').forEach((el) => {
    SplitText.create(el, { type: 'words', wordsClass: 'word', ignore: '.text-intelligence, .nobr' });
    units.set(el, $$('.word, .text-intelligence, .nobr', el));
    el.style.visibility = 'visible';
  });

  // ===== Contadores: contam do zero toda vez que a seção entra =====
  const number = (n, digits = 0) => new Intl.NumberFormat('pt-BR', { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(n);
  const renderCount = (el) => { el.textContent = `${el.dataset.prefix || ''}${number(Math.ceil((el._v ?? +el.dataset.count) - 1e-6) || 0)}${el.dataset.suffix || ''}`; };
  $$('[data-count]').forEach(renderCount);
  const countUp = (slide) => $$('[data-count]', slide).forEach((el) => {
    const target = +el.dataset.count, state = { v: 0 };
    el._tw?.kill();
    if (reduced) { el._v = target; renderCount(el); return; }
    el._tw = gsap.to(state, { v: target, duration: 2.2, ease: 'expo.out', delay: 0.2, onUpdate: () => { el._v = state.v; renderCount(el); }, onComplete: () => { el._v = target; renderCount(el); } });
  });

  // ===== Deck =====
  // troca: os elementos da seção atual saem (sobem, encolhem, desfocam) → o fundo da próxima aparece
  // → os elementos dela entram (de baixo, desfocados) e o título entra palavra por palavra. Voltando, tudo espelha.
  document.documentElement.classList.add('deck');
  const slides = $$('.slide');
  // passador: "n de 4" nos itens do orçamento; nas outras telas, o nome delas (Resumo, Obrigado)
  const items = slides.filter((s) => s.classList.contains('produto'));
  const pagerPos = $('.pager__pos');
  const hooks = new Map(), leaves = new Map(), preps = new Map();
  const topMost = (s, sel) => $$(sel, s).filter((el) => !el.parentElement.closest(sel));
  const dots = $('.dots');
  slides.forEach((s, i) => dots.insertAdjacentHTML('beforeend', `<button aria-label="${i + 1}. ${s.dataset.title}" data-label="${s.dataset.title}"></button>`));
  const dotButtons = [...dots.children];
  gsap.set(slides, { autoAlpha: 0 });

  let cur = -1, tl = null;
  // Celular: um slide nunca rola. Se o conteúdo passar da altura, reduz os blocos (zoom) até caber.
  const mq = matchMedia('(max-width: 900px)');
  const flowKids = (s) => [...s.children].filter((c) => !['absolute', 'fixed'].includes(getComputedStyle(c).position));
  function fitSlide(s) {
    const kids = flowKids(s);
    kids.forEach((c) => { c.style.zoom = ''; });
    s.style.paddingBottom = '';
    // vale para qualquer tela (celular, notebook, projetor): se passar da altura, reduz até caber sem cobrir o passador
    const over = () => s.scrollHeight - s.clientHeight;   // o padding de baixo fica: é o espaço do passador
    let z = 1;
    for (let k = 0; k < 14 && over() > 0; k++) {
      z = Math.max(0.45, z * (s.clientHeight / s.scrollHeight) * 0.97);
      kids.forEach((c) => { c.style.zoom = z.toFixed(3); });
      if (z <= 0.45) break;
    }
    if (z < 1) {                                                        // devolve o maior zoom que ainda cabe
      let lo = z, hi = Math.min(1, z / 0.85);
      for (let k = 0; k < 6; k++) {
        const m = (lo + hi) / 2;
        kids.forEach((c) => { c.style.zoom = m.toFixed(3); });
        if (over() > 0) hi = m; else lo = m;
      }
      kids.forEach((c) => { c.style.zoom = lo.toFixed(3); });
    }
    s.dispatchEvent(new Event('deck:fit'));
  }
  addEventListener('resize', () => slides[cur] && fitSlide(slides[cur]));

  function show(i, dir = Math.sign(i - cur) || 1) {
    if (i < 0 || i >= slides.length || i === cur) return;
    tl?.progress(1);                                                    // passador rápido: conclui a troca anterior na hora
    (preps.get(slides[i]) || []).forEach((fn) => fn(dir));
    fitSlide(slides[i]);
    const from = slides[cur], to = slides[i], d = reduced ? 0 : 1;
    cur = i;
    if (from) (leaves.get(from) || []).forEach((fn) => fn(dir));
    slides.forEach((s) => s.classList.remove('is-current'));
    dotButtons.forEach((b, k) => b.setAttribute('aria-current', String(k === i)));
    document.documentElement.classList.toggle('is-light', to.classList.contains('slide--light'));   // passador e pontos em versão clara
    pagerPos.innerHTML = items.includes(to) ? `<b>${items.indexOf(to) + 1}</b> de ${items.length}` : `<b>${to.dataset.title}</b>`;
    $('[data-prev]').disabled = i === 0;
    $('[data-next]').disabled = i === slides.length - 1;
    history.replaceState(null, '', `#${to.id}`);
    document.documentElement.classList.toggle('is-clean', 'clean' in to.dataset);   // sem barra e pontos

    const all = topMost(to, '[data-reveal]');
    const seq = all.filter((b) => b.parentElement.closest('[data-stagger]'));
    const blocks = all.filter((b) => !seq.includes(b));
    const words = topMost(to, '[data-split]').flatMap((h) => units.get(h) || []);
    const focus = to.dataset.enter === 'focus';
    gsap.set(blocks, focus ? { opacity: 0, y: 0, scale: 0.92 } : { opacity: 0, y: 70 * dir, scale: 1 + 0.04 * dir });
    gsap.set(blurry(blocks), { filter: focus ? 'blur(24px)' : 'blur(14px)' });
    if (seq.length) gsap.set(seq, { opacity: 0, y: 24 * dir });
    gsap.set(blurry(seq), { filter: 'blur(6px)' });
    words.forEach((w) => gsap.set(w, w.classList.contains('word')
      ? { opacity: 0, yPercent: 45 * dir, filter: 'blur(14px)' }
      : { opacity: 0, top: `${0.45 * dir}em`, filter: 'blur(14px)' }));
    gsap.set(to, { zIndex: 2 });

    tl = gsap.timeline({ defaults: { ease: 'power3.out' }, delay: from ? 0 : 0.3 * d,
      onComplete: () => { to.classList.add('is-current'); if (to.scrollHeight > to.clientHeight) fitSlide(to); } });
    if (from) {
      gsap.set(from, { zIndex: 1 });
      const out = topMost(from, '[data-reveal], [data-split]');
      tl.to(out, { opacity: 0, y: -50 * dir, scale: 1 - 0.04 * dir, duration: 0.45 * d, ease: 'power1.in', delay: (k) => k * 0.03 * d }, 0)
        .to(blurry(out), { filter: 'blur(12px)', duration: 0.45 * d, ease: 'power1.in', delay: (k, el) => out.indexOf(el) * 0.03 * d }, 0)
        .set(from, { autoAlpha: 0, zIndex: 0 }, Math.max(0.75, 0.45 + 0.03 * out.length) * d)
        .set(out, { opacity: 1, y: 0, scale: 1, clearProps: 'filter' });
    }
    const t0 = from ? 0.2 * d : 0;
    tl.to(to, { autoAlpha: 1, duration: 0.55 * d, ease: 'power1.inOut' }, t0);
    tl.call(() => { (hooks.get(to) || []).forEach((fn) => fn(dir)); countUp(to); }, null, t0 + 0.1 * d);
    tl.to(blocks, { opacity: 1, y: 0, scale: 1, duration: d, delay: (k) => k * 0.07 * d }, t0 + 0.15 * d)
      .to(blurry(blocks), { filter: 'blur(0px)', duration: d, delay: (k, el) => blocks.indexOf(el) * 0.07 * d, clearProps: 'filter' }, t0 + 0.15 * d)
      .to(words, { opacity: 1, yPercent: 0, top: 0, filter: 'blur(0px)', duration: 1.05 * d, stagger: 0.045 * d, clearProps: 'filter' }, t0 + 0.2 * d);
    const step = (mq.matches ? 0.08 : 0.28) * d;
    if (seq.length) tl.to(seq, { opacity: 1, y: 0, duration: 0.9 * d, ease: 'power2.out', delay: (k) => k * step }, t0 + 0.7 * d)
      .to(blurry(seq), { filter: 'blur(0px)', duration: 0.9 * d, ease: 'power2.out', delay: (k, el) => seq.indexOf(el) * step, clearProps: 'filter' }, t0 + 0.7 * d);
  }
  const go = (i) => show(Math.max(0, Math.min(slides.length - 1, i)));
  const advance = (dir) => go(cur + dir);

  // teclado / passador
  addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target;
    if (t.closest?.('input, textarea, select, [contenteditable="true"]')) return;
    if ((e.key === ' ' || e.key === 'Enter') && t.closest?.('button, a')) return;
    if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); go(e.key === 'Home' ? 0 : slides.length - 1); return; }
    const dir = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ' ': 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    advance(dir);
  });

  // roda / trackpad: um gesto = uma seção (a inércia do trackpad não pula várias)
  let wheelAcc = 0, wheelLock = false, wheelEnd;
  addEventListener('wheel', (e) => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    clearTimeout(wheelEnd);
    wheelEnd = setTimeout(() => { wheelLock = false; wheelAcc = 0; }, 200);
    if (wheelLock) return;
    wheelAcc += e.deltaY;
    if (Math.abs(wheelAcc) < 40) return;
    wheelLock = true;
    advance(Math.sign(e.deltaY));
  }, { passive: false });

  // toque: arrastar para cima/baixo (ou para os lados) troca de seção
  let touch = null;
  // no trilho do resumo, arrastar para o lado rola os cartões (não troca de tela); para cima/baixo continua trocando
  addEventListener('touchstart', (e) => { const p = e.touches[0]; touch = { x: p.clientX, y: p.clientY, rail: !!e.target.closest?.('.rail') }; }, { passive: true });
  addEventListener('touchend', (e) => {
    if (!touch) return;
    const p = e.changedTouches[0], dx = p.clientX - touch.x, dy = p.clientY - touch.y;
    const vertical = Math.abs(dy) >= Math.abs(dx);
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 50 && (vertical || !touch.rail)) advance(vertical ? (dy < 0 ? 1 : -1) : (dx < 0 ? 1 : -1));
    touch = null;
  }, { passive: true });

  // pontos laterais, passador e links internos
  dotButtons.forEach((b, i) => b.addEventListener('click', () => go(i)));
  $('[data-prev]').addEventListener('click', (e) => { advance(-1); if (e.detail > 0) e.currentTarget.blur(); });
  $('[data-next]').addEventListener('click', (e) => { advance(1); if (e.detail > 0) e.currentTarget.blur(); });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    const i = a ? slides.findIndex((s) => `#${s.id}` === a.getAttribute('href')) : -1;
    if (i >= 0) { e.preventDefault(); go(i); }
  });
  const fromHash = () => slides.findIndex((s) => `#${s.id}` === location.hash);
  addEventListener('DOMContentLoaded', () => show(Math.max(0, fromHash())));
  addEventListener('hashchange', () => go(Math.max(0, fromHash())));

  const slideOf = (target) => (typeof target === 'string' ? $(target) : target).closest('.slide');
  const add = (map) => (target, fn) => { const s = slideOf(target); map.set(s, [...(map.get(s) || []), fn]); };
  window.App = {
    gsap, CONFIG, reduced, mq, $, $$, number, brl,
    enter: add(hooks),                                                  // a seção começa a entrar
    leave: add(leaves),                                                 // a seção deixou de ser a atual
    prepare: add(preps),                                                // antes de medir/ajustar à tela
    current: () => slides[cur],
  };
})();
