/* Prévias das apresentações (dentro da janela Safari dos cards 2–4).
   Cada uma é um SVG de proporção fixa (nada corta nem estica) com uma entrada e um laço contínuo.
   build(id) devolve o SVG; play(svg) devolve a timeline de entrada; loop(svg) devolve o laço (repete até sair do slide). */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const ai = (id) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffba71"/><stop offset=".25" stop-color="#ff6778"/><stop offset=".45" stop-color="#f5b9ea"/><stop offset=".65" stop-color="#bc82f3"/><stop offset=".85" stop-color="#8d9fff"/><stop offset="1" stop-color="#70d6ff"/></linearGradient>`;
  const $ = (s, r) => r.querySelector(s), $$ = (s, r) => [...r.querySelectorAll(s)];

  // ---------- 1 · Torre: sobe andar por andar, o sol cruza o céu, as unidades acendem e a etiqueta "Disponível" passeia ----------
  const FLOORS = 12, COLS = 4, FH = 7.5, BASE = 104, TX = 206, TW = 46;
  const isFree = (f, c) => (f * 7 + c * 3 + (f % 3)) % 5 < 2;          // padrão fixo de disponibilidade (ilustrativo)
  const torre = {
    lead: 'Torre 3D e unidades disponíveis',
    build: (id) => {
      let wins = '';
      for (let f = 0; f < FLOORS; f++) for (let c = 0; c < COLS; c++) {
        const x = TX + 4 + c * 10.5, y = BASE - (f + 1) * FH + 1.6;
        wins += `<rect class="t-win" data-free="${isFree(f, c) ? 1 : 0}" x="${x}" y="${y}" width="7.5" height="4.4" rx=".8"/>`;
      }
      let side = '';
      for (let f = 0; f < FLOORS; f++) { const y = BASE - (f + 1) * FH + 2; side += `<path class="t-side-win" d="M${TX + TW + 3} ${y + 1.2} l8 3.6 v3 l-8 -3.6z"/>`; }
      return `<svg viewBox="0 0 300 110" preserveAspectRatio="xMidYMax meet">
        <defs>${ai(`ai-${id}`)}
          <radialGradient id="sun-${id}"><stop offset="0" stop-color="#ffd9a8"/><stop offset=".35" stop-color="#ffba71" stop-opacity=".9"/><stop offset="1" stop-color="#ff6778" stop-opacity="0"/></radialGradient>
          <clipPath id="clip-${id}"><rect class="t-clip" x="190" y="${BASE}" width="90" height="0"/></clipPath></defs>
        <circle class="t-sun" cx="170" cy="90" r="22" fill="url(#sun-${id})"/>
        <path class="t-arc" d="M150 100 Q 225 -10 296 100" fill="none" stroke="rgba(255,255,255,.07)" stroke-dasharray="2 4"/>
        <line x1="120" y1="${BASE}" x2="300" y2="${BASE}" stroke="rgba(255,255,255,.18)"/>
        <g clip-path="url(#clip-${id})">
          <path d="M${TX + TW} ${BASE - FLOORS * FH} l14 6.3 V${BASE} H${TX + TW}z" fill="#141416"/>
          <rect x="${TX}" y="${BASE - FLOORS * FH}" width="${TW}" height="${FLOORS * FH}" fill="#1c1c1e"/>
          ${wins}${side}
          <rect x="${TX - 2}" y="${BASE - FLOORS * FH - 4}" width="${TW + 4}" height="4" rx="1.5" fill="url(#ai-${id})"/>
        </g>
        <rect class="t-ring" x="0" y="0" width="11.5" height="8.4" rx="2" fill="none" stroke="#0071e3" stroke-width="1.4" opacity="0"/>
        <g class="t-chip" opacity="0">
          <line class="t-chip-line" x1="186" y1="0" x2="0" y2="0" stroke="rgba(255,255,255,.35)" stroke-dasharray="1.5 2"/>
          <rect x="128" y="-8" width="58" height="16" rx="8" fill="rgba(255,255,255,.94)"/>
          <circle cx="137" cy="0" r="2.6" fill="#30d158"/>
          <text x="143" y="2.6" font-size="7.2" font-weight="600" fill="#1d1d1f">Disponível</text>
        </g>
        <g class="t-legend" opacity="0" font-size="6.6" fill="#86868b">
          <circle cx="4" cy="100" r="2.6" fill="#30d158"/><text x="10" y="102.4">Disponível</text>
          <circle cx="52" cy="100" r="2.6" fill="#48484a"/><text x="58" y="102.4">Vendida</text>
        </g>
      </svg>`;
    },
    play: (svg, gsap) => {
      const clip = $('.t-clip', svg), wins = $$('.t-win', svg), sides = $$('.t-side-win', svg);
      gsap.set(clip, { attr: { y: BASE, height: 0 } });
      gsap.set([...wins, ...sides], { fill: '#2c2c2e' });
      gsap.set([$('.t-chip', svg), $('.t-ring', svg), $('.t-legend', svg)], { opacity: 0 });
      const top = BASE - FLOORS * FH - 6;
      return gsap.timeline()
        .to(clip, { attr: { y: top, height: BASE - top + 2 }, duration: 1.6, ease: 'steps(12)' })   // um andar por vez
        .to(wins, { fill: (k, el) => (el.dataset.free === '1' ? '#30d158' : '#48484a'), duration: 0.35, ease: 'none', stagger: { each: 0.012, from: 'random' } }, '-=0.2')
        .to(sides, { fill: '#3a3a3c', duration: 0.3, stagger: 0.02 }, '<')
        .to($('.t-legend', svg), { opacity: 1, duration: 0.5 }, '-=0.3');
    },
    loop: (svg, gsap) => {
      const free = $$('.t-win[data-free="1"]', svg), chip = $('.t-chip', svg), ring = $('.t-ring', svg), line = $('.t-chip-line', svg), sun = $('.t-sun', svg);
      // o sol cruza o céu (manhã → tarde → noite) atrás da torre
      const s = { t: 0 };
      const sunTw = gsap.to(s, { t: 1, duration: 9, ease: 'none', repeat: -1, onUpdate: () => {
        const x = 150 + 146 * s.t, y = 100 - 84 * Math.sin(Math.PI * s.t);   // arco: nasce à esquerda, sobe e se põe à direita
        sun.setAttribute('cx', x.toFixed(1)); sun.setAttribute('cy', y.toFixed(1));
        sun.setAttribute('opacity', (Math.sin(Math.PI * s.t) * 0.9 + 0.1).toFixed(2));
      } });
      // a etiqueta "Disponível" vai de uma unidade livre para outra (posição por um objeto, aplicada a cada quadro)
      const pos = { x: 0, y: 0 };
      const place = () => {
        ring.setAttribute('x', (pos.x - 2).toFixed(2)); ring.setAttribute('y', (pos.y - 2).toFixed(2));
        chip.setAttribute('transform', `translate(0 ${(pos.y + 2.2).toFixed(2)})`);
        line.setAttribute('x2', (pos.x - 2).toFixed(2));
      };
      const picks = [3, 11, 6, 15, 1, 9].map((k) => free[k % free.length]);
      Object.assign(pos, { x: +picks[0].getAttribute('x'), y: +picks[0].getAttribute('y') }); place();
      const tl = gsap.timeline({ repeat: -1 });
      tl.to([ring, chip], { opacity: 1, duration: 0.4 });
      picks.forEach((w, k) => {
        if (k) tl.to(pos, { x: +w.getAttribute('x'), y: +w.getAttribute('y'), duration: 0.7, ease: 'power3.inOut', onUpdate: place });
        tl.to(w, { fill: '#7cf29b', duration: 0.25, yoyo: true, repeat: 1 }).to({}, { duration: 1.3 });
      });
      tl.to(pos, { x: +picks[0].getAttribute('x'), y: +picks[0].getAttribute('y'), duration: 0.7, ease: 'power3.inOut', onUpdate: place });
      return [tl, sunTw];
    },
  };

  // ---------- 2 · Valorização: área + linha verde ano a ano, projeção roxa e uma linha-guia que percorre o gráfico ----------
  const YEARS = [2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028];
  const VY = [84, 80, 77, 70, 63, 55, 47, 38, 29, 20];                // alturas visuais (ilustrativas), sem números na tela
  const VX = (i) => 14 + i * 30.5;
  const valor = {
    lead: 'Valorização da região, ano a ano',
    build: (id) => {
      const hist = VY.slice(0, 8).map((y, i) => `${i ? 'L' : 'M'}${VX(i)} ${y}`).join(' ');
      const proj = VY.slice(7).map((y, i) => `${i ? 'L' : 'M'}${VX(i + 7)} ${y}`).join(' ');
      const area = `${hist} L${VX(7)} 92 L${VX(0)} 92 Z`;
      const grid = [20, 44, 68, 92].map((y) => `<line x1="10" x2="296" y1="${y}" y2="${y}" stroke="rgba(255,255,255,${y === 92 ? '.16' : '.06'})"/>`).join('');
      const labels = YEARS.map((yr, i) => `<text x="${VX(i)}" y="104" text-anchor="middle" fill="${i > 7 ? '#bc82f3' : '#86868b'}">${yr}</text>`).join('');
      const dots = VY.slice(0, 8).map((y, i) => `<circle class="v-dot" cx="${VX(i)}" cy="${y}" r="2.3" fill="#000" stroke="#30d158" stroke-width="1.6"/>`).join('');
      return `<svg viewBox="0 0 300 110" preserveAspectRatio="xMidYMax meet">
        <defs>
          <linearGradient id="area-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#30d158" stop-opacity=".32"/><stop offset="1" stop-color="#30d158" stop-opacity="0"/></linearGradient>
          <clipPath id="proj-${id}"><rect class="v-projclip" x="${VX(7)}" y="0" width="0" height="110"/></clipPath>
        </defs>
        ${grid}
        <g font-size="6.8">${labels}</g>
        <path class="v-area" d="${area}" fill="url(#area-${id})" opacity="0"/>
        <path class="v-line" d="${hist}" pathLength="1" fill="none" stroke="#30d158" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 1" stroke-dashoffset="1"/>
        <path d="${proj}" clip-path="url(#proj-${id})" fill="none" stroke="#bc82f3" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="0 5.5"/>
        ${dots}
        <text class="v-tag" x="${VX(9)}" y="12" text-anchor="end" font-size="6.4" font-weight="700" letter-spacing=".4" fill="#bc82f3" opacity="0">PROJEÇÃO</text>
        <g class="v-guide" opacity="0">
          <line class="v-gline" x1="0" x2="0" y1="14" y2="92" stroke="rgba(255,255,255,.28)" stroke-dasharray="2 2"/>
          <circle class="v-gdot" cx="0" cy="0" r="4" fill="#30d158" stroke="#fff" stroke-width="1.4"/>
          <g class="v-pill"><rect x="-17" y="-20" width="34" height="13" rx="6.5" fill="rgba(255,255,255,.94)"/><text class="v-year" x="0" y="-11" text-anchor="middle" font-size="7.2" font-weight="700" fill="#1d1d1f">2019</text></g>
        </g>
      </svg>`;
    },
    play: (svg, gsap) => {
      const dots = $$('.v-dot', svg);
      gsap.set($('.v-line', svg), { attr: { 'stroke-dashoffset': 1 } });
      gsap.set($('.v-projclip', svg), { attr: { width: 0 } });
      gsap.set([$('.v-area', svg), $('.v-tag', svg), $('.v-guide', svg)], { opacity: 0 });
      gsap.set(dots, { opacity: 0, scale: 0, transformOrigin: '50% 50%' });
      return gsap.timeline()
        .to($('.v-line', svg), { attr: { 'stroke-dashoffset': 0 }, duration: 1.6, ease: 'power2.inOut' })
        .to(dots, { opacity: 1, scale: 1, duration: 0.35, ease: 'back.out(2.5)', stagger: 0.2 }, 0.05)
        .to($('.v-area', svg), { opacity: 1, duration: 0.8, ease: 'power1.out' }, 0.8)
        .to($('.v-projclip', svg), { attr: { width: VX(9) - VX(7) + 6 }, duration: 0.9, ease: 'power1.out' }, '>-0.1')
        .to($('.v-tag', svg), { opacity: 1, duration: 0.4 }, '>-0.2');
    },
    loop: (svg, gsap) => {
      const guide = $('.v-guide', svg), gline = $('.v-gline', svg), gdot = $('.v-gdot', svg), pill = $('.v-pill', svg), year = $('.v-year', svg);
      const p = { i: 0 };
      const draw = () => {
        const i = Math.min(9, Math.max(0, p.i)), a = Math.floor(i), b = Math.min(9, a + 1), f = i - a;
        const x = VX(a) + (VX(b) - VX(a)) * f, y = VY[a] + (VY[b] - VY[a]) * f;
        gline.setAttribute('x1', x); gline.setAttribute('x2', x);
        gdot.setAttribute('cx', x); gdot.setAttribute('cy', y);
        gdot.setAttribute('fill', i > 7 ? '#bc82f3' : '#30d158');
        pill.setAttribute('transform', `translate(${Math.min(282, Math.max(18, x))} ${y})`);
        year.textContent = YEARS[Math.round(i)];
      };
      draw();
      const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.6 });
      tl.to(guide, { opacity: 1, duration: 0.4 })
        .to(p, { i: 9, duration: 5, ease: 'power1.inOut', onUpdate: draw })
        .to({}, { duration: 0.8 })
        .to(guide, { opacity: 0, duration: 0.4 })
        .set(p, { i: 0, onComplete: draw });
      return [tl];
    },
  };

  // ---------- 3 · Obra: anel de progresso no degradê da Siri + etapas que se completam ----------
  const STEPS = ['Lançamento', 'Fundação', 'Estrutura', 'Entrega'];
  const obra = {
    lead: 'Andamento da obra, etapa por etapa',
    build: (id) => {
      const items = STEPS.map((s, k) => {
        const y = 22 + k * 24;
        return `<g class="o-step" data-k="${k}">
          <circle class="o-pulse" cx="150" cy="${y}" r="7" fill="none" stroke="#0071e3" stroke-width="1.6" opacity="0"/>
          <circle class="o-mark" cx="150" cy="${y}" r="6.5" fill="#000" stroke="rgba(210,210,215,.4)" stroke-width="1.4"/>
          <path class="o-check" d="M147 ${y} l2.2 2.2 l4.2 -4.4" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity="0"/>
          <text x="164" y="${y + 2.8}" font-size="8.4" font-weight="600" fill="#86868b">${s}</text>
          <text class="o-sub" x="164" y="${y + 11.5}" font-size="6.2" fill="#86868b" opacity="0">${k < 2 ? 'Concluída' : k === 2 ? 'Em andamento' : 'Próxima etapa'}</text>
        </g>`;
      }).join('');
      return `<svg viewBox="0 0 300 110" preserveAspectRatio="xMidYMax meet">
        <defs>${ai(`ai-${id}`)}<filter id="glow-${id}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter></defs>
        <g transform="translate(58 55)">
          <circle r="38" fill="none" stroke="#1c1c1e" stroke-width="8"/>
          <circle class="o-glow" r="38" fill="none" stroke="url(#ai-${id})" stroke-width="8" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" transform="rotate(-90)" filter="url(#glow-${id})" opacity=".55"/>
          <circle class="o-ring" r="38" fill="none" stroke="url(#ai-${id})" stroke-width="8" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" transform="rotate(-90)"/>
          <text y="-2" text-anchor="middle" font-size="10.5" font-weight="700" fill="#f5f5f7">Estrutura</text>
          <text y="10" text-anchor="middle" font-size="6.6" fill="#86868b">em andamento</text>
        </g>
        <line x1="150" y1="22" x2="150" y2="94" stroke="rgba(210,210,215,.25)" stroke-width="2"/>
        <line class="o-fill" x1="150" y1="22" x2="150" y2="22" stroke="#30d158" stroke-width="2"/>
        ${items}
      </svg>`;
    },
    play: (svg, gsap) => {
      const steps = $$('.o-step', svg);
      gsap.set([$('.o-ring', svg), $('.o-glow', svg)], { attr: { 'stroke-dashoffset': 1 } });
      gsap.set($('.o-fill', svg), { attr: { y2: 22 } });
      steps.forEach((g) => {
        gsap.set($('.o-mark', g), { attr: { fill: '#000', stroke: 'rgba(210,210,215,.4)' } });
        gsap.set([$('.o-check', g), $('.o-sub', g), $('.o-pulse', g)], { opacity: 0 });
        gsap.set($('text', g), { attr: { fill: '#86868b' } });
      });
      const tl = gsap.timeline()
        .to([$('.o-ring', svg), $('.o-glow', svg)], { attr: { 'stroke-dashoffset': 0.36 }, duration: 2.2, ease: 'power2.inOut' })
        .to($('.o-fill', svg), { attr: { y2: 70 }, duration: 1.8, ease: 'power2.inOut' }, 0.2);
      steps.forEach((g, k) => {
        const at = 0.3 + k * 0.7, mark = $('.o-mark', g);
        if (k < 2) tl.to(mark, { attr: { fill: '#30d158', stroke: '#30d158' }, duration: 0.3 }, at).to($('.o-check', g), { opacity: 1, duration: 0.3 }, at + 0.1);
        if (k === 2) tl.to(mark, { attr: { fill: '#0071e3', stroke: '#0071e3' }, duration: 0.3 }, at);
        tl.to($('text', g), { attr: { fill: k < 3 ? '#f5f5f7' : '#86868b' }, duration: 0.3 }, at).to($('.o-sub', g), { opacity: 1, duration: 0.4 }, at + 0.15);
      });
      return tl;
    },
    loop: (svg, gsap) => {
      // etapa atual pulsando (anel que cresce e some) e o brilho do anel de progresso respirando
      const pulse = $$('.o-pulse', svg)[2];
      const a = gsap.fromTo(pulse, { attr: { r: 7 }, opacity: 0.9 }, { attr: { r: 14 }, opacity: 0, duration: 2, ease: 'power2.out', repeat: -1 });
      const b = gsap.to($('.o-glow', svg), { opacity: 0.2, duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      return [a, b];
    },
  };

  window.PREVIAS = [torre, valor, obra];
})();
