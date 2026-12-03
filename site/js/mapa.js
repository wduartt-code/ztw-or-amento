/* Mapa interativo 3D (card 1): vistas aéreas com pinos, rotas reais desenhadas e cartão de distância.
   Dados em data/mapa.json (posições dos pinos nas imagens, traçado das rotas e distância/tempo de carro do OSRM). */
(() => {
  const { gsap, $, $$, reduced, mq, CONFIG } = window.App;
  const PLACES = {
    mirante: ['Mirante do Encanto', 'eye', 'lazer'], teleferico: ['Teleférico', 'cable', 'lazer'], marina: ['Marina Canto da Praia', 'anchor', 'nautica'],
    central: ['Praia do Centro', 'wave', 'praia'], meia: ['Alargamento da Praia', 'umbrella', 'praia'], garden: ['Garden Open Mall', 'bag', 'compras'],
    parque: ['Parque das Capivaras', 'tree', 'esporte'], pier: ['Pier O Porto', 'pier', 'nautica'],
  };
  const empOf = (id) => CONFIG.mapaDemo.findIndex((e) => e.mapa === id);
  const dist = (m) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`);
  const mins = (s) => `${Math.max(1, Math.round(s / 60))} min`;
  const NS = 'http://www.w3.org/2000/svg';
  const VB = [1672, 941];

  // ===== Câmera: a imagem cobre a janela; zoom e centro em frações da imagem =====
  function camera(win) {
    const stage = $('.mapwin__stage', win), svg = $('.mapwin__routes', win);
    let W = 0, H = 0, W0 = 0, H0 = 0;
    const cam = { cx: 0.5, cy: 0.5, z: 1 };
    const size = () => {
      W = win.clientWidth; H = win.clientHeight;
      const ar = VB[0] / VB[1];
      if (W / H > ar) { W0 = W; H0 = W / ar; } else { H0 = H; W0 = H * ar; }
      stage.style.width = `${W0}px`; stage.style.height = `${H0}px`;
      apply();
    };
    const apply = () => {
      const z = Math.max(1, cam.z), sw = W0 * z, sh = H0 * z;
      const tx = Math.min(0, Math.max(W - sw, W / 2 - cam.cx * sw));
      const ty = Math.min(0, Math.max(H - sh, H / 2 - cam.cy * sh));
      stage.style.transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${z.toFixed(4)})`;
      stage.style.setProperty('--inv', (1 / z).toFixed(4));
      const k = VB[0] / (W0 * z);                                      // 1 px de tela em unidades do desenho
      $$('path', svg).forEach((p) => p.setAttribute('stroke-width', (+p.dataset.w * k).toFixed(3)));
      // rótulos: no celular, à direita se couber na janela, senão à esquerda; no computador, o lado definido para cada pino
      $$('.mpin, .mbld', win).forEach((el) => {
        const cls = el.classList.contains('mpin') ? 'mpin--left' : 'mbld--left';
        el.dataset.left ??= String(el.classList.contains(cls));
        const x = tx + parseFloat(el.style.left) / 100 * sw, w = (el.querySelector('.mbld__row') || el.firstElementChild).offsetWidth;
        // janela estreita (celular ou coluna do card): o lado é decidido pelo espaço; senão, o lado definido no pino
        const auto = mq.matches || W / H < 1.6;
        el.classList.toggle(cls, auto ? (el.dataset.left === 'true' ? x - w + 15 > 6 : x + w - 15 > W - 6) : el.dataset.left === 'true');
      });
    };
    // enquadra um retângulo [x0, y0, x1, y1] (frações da imagem), sem passar de maxZ
    const frame = ([x0, y0, x1, y1], maxZ = 2, pad = 0.18) => {
      const z = Math.min(maxZ, Math.max(1, Math.min(W / ((x1 - x0) * W0), H / ((y1 - y0) * H0)) * (1 - pad)));
      return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, z };
    };
    const to = (view, duration = 1.2, ease = 'power2.inOut') => {
      gsap.killTweensOf(cam);
      if (reduced || !duration) { Object.assign(cam, view); apply(); return; }
      gsap.to(cam, { ...view, duration, ease, onUpdate: apply });
    };
    addEventListener('resize', size);
    win.closest('.slide').addEventListener('deck:fit', size);
    return { size, apply, frame, to, cam, svg };
  }

  // ===== Rotas: traço no degradê da Siri sobre uma faixa branca, com brilho desfocado atrás =====
  function routeEl(svg, pts) {
    const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${(x * VB[0]).toFixed(1)} ${(y * VB[1]).toFixed(1)}`).join('');
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'route');
    [['route__case', 6], ['route__glow', 7], ['route__line', 3.2]].forEach(([cls, w]) => {
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', d); p.setAttribute('class', cls); p.setAttribute('pathLength', '1');
      p.dataset.w = w;
      p.style.strokeDasharray = '1 1'; p.style.strokeDashoffset = '1';
      if (cls === 'route__glow') p.setAttribute('filter', 'url(#route-blur)');
      if (cls === 'route__line') p.setAttribute('stroke', 'url(#route-ai)');
      g.append(p);
    });
    svg.append(g);
    return g;
  }
  function defs(svg) {
    svg.insertAdjacentHTML('afterbegin', `<defs>
      <linearGradient id="route-ai" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffba71"/><stop offset=".25" stop-color="#ff6778"/><stop offset=".45" stop-color="#f5b9ea"/><stop offset=".65" stop-color="#bc82f3"/><stop offset=".85" stop-color="#8d9fff"/><stop offset="1" stop-color="#70d6ff"/></linearGradient>
      <filter id="route-blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4"/></filter></defs>`);
  }
  const drawRoute = (g, duration) => gsap.fromTo($$('path', g), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: reduced ? 0 : duration, ease: 'power2.inOut' });
  const hideRoute = (g, duration = 0.4) => gsap.to($$('path', g), { strokeDashoffset: -1, duration: reduced ? 0 : duration, ease: 'power1.in' });

  // ===== Pinos =====
  const placePin = (id, [x, y], left, extra = '') => {
    const [name, icon, cat] = PLACES[id];
    const el = document.createElement('div');
    el.className = `mpin${left ? ' mpin--left' : ''}`;
    el.dataset.id = id; el.dataset.cat = cat;
    el.style.left = `${x * 100}%`; el.style.top = `${y * 100}%`;
    el.innerHTML = `<div class="mpin__in"><span class="mpin__dot"><svg><use href="#i-${icon}"/></svg></span><span class="mpin__label">${name}${extra}</span></div>`;
    return el;
  };
  const buildingPin = (id, [x, y], stem, left, dim) => {
    const i = empOf(id);
    const el = document.createElement('div');
    el.className = `mbld${left ? ' mbld--left' : ''}${dim ? ' mbld--dim' : ''}`;
    el.dataset.id = id;
    el.style.left = `${x * 100}%`; el.style.top = `${y * 100}%`;
    el.style.setProperty('--stem', `${stem}px`);
    el.innerHTML = `<div class="mbld__in"><div class="mbld__row"><span class="mbld__disc">${String.fromCharCode(65 + i)}</span><span class="mbld__label">${CONFIG.mapaDemo[i].nome}</span></div><span class="mbld__stem"></span></div>`;
    return el;
  };
  const popIn = (els, delay = 0) => {
    const tl = gsap.timeline({ delay });
    // anima o miolo (ponto + rótulo / medalhão), nunca a caixa que tem o "translate" do lado do rótulo:
    // o GSAP incorporaria esse translate e o rótulo não viraria mais de lado
    const parts = els.flatMap((e) => (e.classList.contains('mpin') ? [...e.firstElementChild.children] : e.firstElementChild));
    tl.fromTo(parts, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: reduced ? 0 : 0.7, ease: 'back.out(1.7)', stagger: reduced ? 0 : 0.06, clearProps: 'all' });   // limpa: o CSS volta a mandar (rótulo só no ativo)
    return tl;
  };
  const setCard = (card, data, animate = true) => {
    const write = () => Object.entries(data).forEach(([k, v]) => $$(`[data-rc-${k}]`, card).forEach((el) => { el.textContent = v; }));
    if (!animate || reduced) { write(); return; }
    // troca suave: só esmaece e reaparece no mesmo lugar (sem subir/descer e sem desfoque, que faziam o cartão dar tranco)
    const parts = $$('.routecard__body, .routecard__nums', card);
    gsap.killTweensOf(parts);
    gsap.timeline().to(parts, { opacity: 0, duration: 0.28, ease: 'power1.in' })
      .call(write).to(parts, { opacity: 1, duration: 0.45, ease: 'power1.out' });
  };

  const ready = fetch('data/mapa.json').then((r) => r.json());

  // ===== 01 · Cidade: os 3 empreendimentos e os pontos; uma rota de cada vez, em ciclo =====
  {
    const win = $('[data-map="cidade"]'), slide = win.closest('.slide'), card = $('.routecard', win.parentElement), pins = $('.mapwin__pins', win);
    const cam = camera(win);
    defs(cam.svg);
    let data, built = false, timer = null, step = 0, lastRoute = null;
    const placeEls = {}, bldEls = {}, routes = {};
    const LEFT = new Set(['mirante', 'pier', 'parque']);            // rótulo à esquerda (perto da borda direita ou de outro pino)
    // ordem do ciclo: alterna os empreendimentos e os pontos (só os que existem na configuração)
    const ORDER = [['meia', 0], ['mirante', 1], ['parque', 2], ['central', 0], ['marina', 1], ['garden', 2], ['pier', 0], ['teleferico', 1], ['meia', 2]];

    const build = () => {
      if (built) return;
      built = true;
      cam.size();
      data.cidade.places.forEach((p) => { placeEls[p.id] = placePin(p.id, p.pos, LEFT.has(p.id)); pins.append(placeEls[p.id]); });
      data.cidade.buildings.filter((b) => empOf(b.id) >= 0).forEach((b) => { bldEls[b.id] = buildingPin(b.id, b.ground, 26, b.id === 'brisa'); pins.append(bldEls[b.id]); });
    };
    const steps = () => ORDER.map(([p, i]) => [p, CONFIG.mapaDemo[i]?.mapa]).filter(([p, b]) => b && data.cidade.paths[b]?.[p]);
    // enquadramento da câmera para a rota k: janela estreita (celular ou coluna do card) segue a rota; larga mostra a cidade inteira
    const view = (k) => {
      const list = steps(), [p, b] = list[k % list.length];
      const pts = data.cidade.paths[b][p], xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
      return win.clientWidth / win.clientHeight < 1.6
        ? cam.frame([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], mq.matches ? 1.7 : 1.45, 0.3)
        : { cx: 0.52, cy: 0.46, z: 1 };
    };
    const STEP = 4.2;                                                   // segundos em cada rota
    const bar = $('.routecard__bar i', card);
    const show = (k, first) => {
      const list = steps();
      if (!list.length) return;
      const [p, b] = list[k % list.length];
      const key = `${b}:${p}`;
      const g = routes[key] ||= routeEl(cam.svg, data.cidade.paths[b][p]);
      cam.apply();
      if (lastRoute && lastRoute !== g) hideRoute(lastRoute);
      lastRoute = g;
      $$('.is-active', pins).forEach((el) => el.classList.remove('is-active'));
      placeEls[p]?.classList.add('is-active');
      bldEls[b]?.classList.add('is-active');
      drawRoute(g, 1.4);
      const [m, s] = data.drive[p][b];
      setCard(card, { from: PLACES[p][0], to: CONFIG.mapaDemo[empOf(b)].nome, km: dist(m), min: mins(s) }, !first);
      if (!first) cam.to(view(k), 1.4);                                 // a primeira já está enquadrada desde a entrada (sem salto)
      // barrinha de progresso no cartão: mostra que a próxima rota vem aí
      if (!reduced) gsap.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: STEP, ease: 'none', overwrite: true });
    };
    const stop = () => { timer?.kill(); timer = null; gsap.killTweensOf(bar); };
    const loop = () => { timer?.kill(); timer = gsap.delayedCall(STEP, () => { step++; show(step); loop(); }); };

    App.prepare(slide, () => { stop(); gsap.set(card, { opacity: 0, y: 10 }); });
    App.enter(slide, () => ready.then((d) => {
      data = d; build();
      if (App.current() !== slide) return;
      cam.size();
      step = 0;
      cam.to(view(0), 0);                                               // câmera já no lugar antes de o mapa aparecer
      Object.values(routes).forEach((g) => gsap.set($$('path', g), { strokeDashoffset: 1 }));
      lastRoute = null;
      $$('.is-active', pins).forEach((el) => el.classList.remove('is-active'));
      gsap.fromTo($('.mapwin__img', win), { opacity: 0 }, { opacity: 1, duration: reduced ? 0 : 1, ease: 'power1.out' });
      popIn(Object.values(placeEls), 0.5);
      popIn(Object.values(bldEls), 0.9);
      gsap.delayedCall(reduced ? 0 : 1.6, () => {
        if (App.current() !== slide) return;
        show(0, true);
        gsap.to(card, { opacity: 1, y: 0, duration: reduced ? 0 : 0.7, ease: 'power3.out' });   // entrada sutil: sobe 10 px e aparece
        if (!reduced) loop();
      });
    }));
    App.leave(slide, stop);
  }
})();
