/* Entradas específicas: valor com desconto (cards), prévia das apresentações e créditos (frase digitada). */
(() => {
  const { gsap, $, $$, reduced, brl, CONFIG } = window.App;

  // ---------- Valor: aparece o desconto, o número treme, fica vermelho, cai até o valor final e volta à cor original ----------
  $$('[data-price]').forEach((p) => {
    const { de, por } = CONFIG.precos[p.dataset.price];
    const value = $('[data-value]', p), old = [$('[data-old]', p), $('[data-pct]', p)], tag = $('[data-tag]', p);
    const n = { v: de };
    const write = () => { value.textContent = brl(Math.round(n.v)); };
    let tl = null;
    const reset = () => {
      tl?.kill();
      n.v = de; write();
      gsap.set(value, { x: 0, clearProps: 'color' });
      gsap.set([tag, ...old], { autoAlpha: 0, y: 6 });
    };
    const final = () => { tl?.kill(); n.v = por; write(); gsap.set(value, { x: 0, clearProps: 'color' }); gsap.set([tag, ...old], { autoAlpha: 1, y: 0 }); };
    App.prepare(p, reset);
    App.enter(p, () => {
      if (reduced) { final(); return; }
      const light = p.closest('.slide--light'), base = getComputedStyle(value).color;   // vermelho da paleta: claro #ff3b30, escuro #ff453a
      tl = gsap.timeline({ delay: 1.9 });
      tl.to(tag, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out' })                        // "Desconto indicação…"
        .to(value, { color: light ? '#ff3b30' : '#ff453a', duration: 0.25, ease: 'power1.out' }, '+=0.25')               // fica vermelho
        .to(value, { keyframes: { x: [0, -7, 7, -6, 6, -4, 4, -2, 0] }, duration: 0.55, ease: 'none' }, '<')   // e treme
        .to(n, { v: por, duration: 1.5, ease: 'power3.inOut', onUpdate: write }, '+=0.05')           // cai até o valor final
        .to(value, { color: base, duration: 0.7, ease: 'power1.inOut', clearProps: 'color' }, '+=0.15')   // volta à cor original
        .to(old, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out', stagger: 0.12 }, '<');      // "de R$ …" riscado e o % de desconto
    });
    App.leave(p, final);
  });

  // ---------- Prévia da apresentação: entrada própria de cada uma (previas.js) + laço contínuo; os pontos do "slide" acendem ----------
  $$('.produto--apres').forEach((slide) => {
    const prev = window.PREVIAS[+slide.dataset.previa], svg = $('.mini__art svg', slide), dots = $$('.safari__dots i', slide);
    let tl = null, loops = [];
    const stop = () => { tl?.kill(); loops.forEach((l) => l.kill()); loops = []; };
    App.prepare(slide, () => { stop(); const t = prev.play(svg, gsap); if (reduced) t.progress(1); else t.kill(); });   // aplica o estado inicial (ou o final, sem movimento)
    App.enter(slide, () => {
      if (reduced) return;
      tl = gsap.timeline({ delay: 0.7 });
      tl.add(prev.play(svg, gsap));
      tl.call(() => { loops = prev.loop(svg, gsap); });
      dots.forEach((d, k) => tl.call(() => dots.forEach((x, j) => x.classList.toggle('is-on', j === k)), null, 0.4 + k * 0.6));
    });
    App.leave(slide, stop);
  });

  // ---------- Obrigado: cada palavra aparece sozinha no centro, uma por vez; depois todas vêm para o lugar e formam a frase ----------
  // e, na mesma tela: "confiança" perde o degradê, a frase encolhe e sobe para o topo e o fechamento entra embaixo
  const thanks = $('#obrigado');
  if (thanks) {
    const title = $('.thanks__title', thanks), more = $('.thanks__more', thanks), hl = $('.tw--hl', thanks);
    const words = $$('.tw', thanks), solo = words.filter((w) => w.textContent.trim() !== '.');
    const closingTitle = $('.closing__title', thanks);
    const split = SplitText.create(closingTitle, { type: 'words', wordsClass: 'word', ignore: '.text-intelligence, .nobr' });
    const titleUnits = $$('.word, .text-intelligence, .nobr', closingTitle).filter((el) => !el.parentElement.closest('.text-intelligence, .nobr'));
    const blocks = [$('.lead', thanks), $('.closing__cta', thanks), $('.closing__by', thanks)];
    let tl = null;
    // tamanho da frase grande (centro) e pequena (topo), lidos do CSS
    const sizes = () => {
      title.classList.remove('is-big'); const small = parseFloat(getComputedStyle(title).fontSize);
      title.classList.add('is-big'); const big = parseFloat(getComputedStyle(title).fontSize);
      return { small, big };
    };
    // distância de cada palavra (no lugar final, frase grande) até o centro da tela
    const toCenter = (w) => {
      const r = w.getBoundingClientRect(), s = thanks.getBoundingClientRect();
      return { x: s.left + s.width / 2 - (r.left + r.width / 2), y: s.top + s.height / 2 - (r.top + r.height / 2) };
    };
    const reset = () => {
      tl?.kill();
      title.classList.add('is-big');
      gsap.set([title, more, hl, ...words, ...titleUnits, ...blocks], { clearProps: 'all' });
      if (reduced) {                                                     // sem movimento: já no estado final
        title.classList.remove('is-big'); more.classList.add('is-open'); hl.classList.add('is-plain');
        return;
      }
      more.classList.remove('is-open'); hl.classList.remove('is-plain');
      gsap.set(more, { height: 0 });
      gsap.set(words, { opacity: 0 });
      gsap.set([...titleUnits, ...blocks], { opacity: 0 });
    };
    App.prepare(thanks, reset);
    App.enter(thanks, () => {
      if (reduced) return;
      const c = words.map(toCenter), { small, big } = sizes();
      tl = gsap.timeline({ delay: 0.35 });
      // 1 · cada palavra sozinha no centro
      solo.forEach((w) => {
        const k = words.indexOf(w);
        tl.fromTo(w, { x: c[k].x, y: c[k].y, scale: 1.5, opacity: 0, filter: 'blur(16px)' },
          { scale: 1.7, opacity: 1, filter: 'blur(0px)', duration: 0.65, ease: 'power3.out' })
          .to(w, { scale: 1.9, opacity: 0, filter: 'blur(12px)', duration: 0.45, ease: 'power2.in' }, '+=0.45');
      });
      // 2 · a frase se forma: as palavras saem do centro e assentam no lugar
      tl.fromTo(words, { x: (k) => c[k].x, y: (k) => c[k].y, scale: 0.85, opacity: 0, filter: 'blur(14px)' },
        { x: 0, y: 0, scale: 1, opacity: 1, filter: 'blur(0px)', duration: 1.2, ease: 'power3.inOut', stagger: 0.12, clearProps: 'filter,transform' }, '+=0.1');
      // 3 · "confiança" fica branca como o resto; a frase encolhe e sobe enquanto o espaço do fechamento abre
      tl.to(hl, { color: '#f5f5f7', duration: 0.6, ease: 'power1.inOut' }, '+=0.9')
        .fromTo(title, { fontSize: big }, { fontSize: small, duration: 1.2, ease: 'power3.inOut' }, '<0.2')
        .to(more, { height: 'auto', duration: 1.2, ease: 'power3.inOut', onComplete: () => { more.classList.add('is-open'); gsap.set(more, { clearProps: 'height' }); } }, '<')
        .call(() => { title.classList.remove('is-big'); gsap.set(title, { clearProps: 'fontSize' }); });
      // 4 · o fechamento entra: título palavra por palavra, depois texto, botão e assinatura
      tl.fromTo(titleUnits, { opacity: 0, yPercent: 45, filter: 'blur(14px)' }, { opacity: 1, yPercent: 0, filter: 'blur(0px)', duration: 1.05, ease: 'power3.out', stagger: 0.045, clearProps: 'filter' }, '-=0.35')
        .fromTo(blocks, { opacity: 0, y: 30, filter: 'blur(10px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.9, ease: 'power3.out', stagger: 0.12, clearProps: 'filter' }, '-=0.6');
    });
    App.leave(thanks, () => tl?.kill());
    void split;
  }

  // ---------- Fechamento: "Quero iniciar os projetos" → "Aproveitar R$ … de desconto" ----------
  // computador: o texto troca no hover (CSS) e o clique abre o WhatsApp em outra aba.
  // celular (sem hover): o toque troca o texto e, 2 s depois, abre o WhatsApp na mesma aba.
  const touch = matchMedia('(hover: none)');
  $$('.swap').forEach((btn) => {
    let timer = null;
    btn.addEventListener('click', (e) => {
      if (!touch.matches) return;
      e.preventDefault();
      if (timer) return;                                                 // toque repetido: já está indo
      btn.classList.add('is-alt');
      timer = setTimeout(() => { location.href = btn.href; }, 2000);
    });
    App.prepare(btn, () => { clearTimeout(timer); timer = null; btn.classList.remove('is-alt'); });
  });
})();
