(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const mmReduz = matchMedia('(prefers-reduced-motion: reduce)');
  const limita = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const suave = (t) => t * t * (3 - 2 * t);
  const mistura = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });

  /* ---------- Botões: página de exemplo, cada um avisa o que abriria ---------- */
  const fala = $('#fala');
  // Prova a largura nova, sem animar e com o aviso já em uma linha: só vale se os vizinhos não mudam de
  // tamanho nem de linha e nada vaza da fileira nem da tela. offset* ignora o levantar do hover.
  const cabeAoLado = (botao, aviso, alvo) => {
    const pai = botao.parentElement;
    const retrato = () => [...pai.children].map((filho) =>
      (filho === botao ? [filho.offsetTop] : [filho.offsetTop, filho.offsetWidth, filho.offsetHeight]).join(' ')
    ).join('|') + (pai.scrollWidth > pai.clientWidth ? '|vaza' : '');
    const antes = retrato();
    botao.style.transition = 'none';
    botao.style.width = alvo + 'px';
    aviso.style.whiteSpace = 'nowrap';
    const r = botao.getBoundingClientRect();
    const cabe = retrato() === antes && r.left > -1 && r.right < document.documentElement.clientWidth + 1;
    botao.style.width = '';
    aviso.style.whiteSpace = '';
    void botao.offsetWidth; // volta à largura de antes sem animar
    botao.style.transition = '';
    return cabe;
  };
  const fechadores = [];
  $$('[data-aviso]').forEach((botao) => {
    const aviso = $('.botao-aviso', botao);
    let espera = 0;
    let volta = 0;
    let largura = 0; // a do botão parado
    let alvo = 0; // a que o aviso pede para caber em uma linha; 0 quando já cabe ou não há espaço
    const fechar = () => {
      clearTimeout(espera);
      if (!botao.classList.contains('avisando')) return;
      botao.classList.remove('avisando');
      if (!alvo) return;
      botao.style.width = largura + 'px';
      volta = setTimeout(() => { botao.style.width = ''; aviso.style.whiteSpace = ''; }, 450);
    };
    fechadores.push(fechar);
    botao.addEventListener('click', () => {
      // Um aviso aberto por vez: o do outro botão fecha para este caber em uma linha.
      fechadores.forEach((f) => { if (f !== fechar) f(); });
      clearTimeout(volta);
      if (!botao.style.width) {
        largura = botao.offsetWidth;
        const folga = largura - $('.botao-rotulo', botao).offsetWidth;
        aviso.style.cssText = 'width: max-content; min-width: 0';
        alvo = Math.ceil(aviso.getBoundingClientRect().width) + folga;
        aviso.style.cssText = '';
        if (alvo <= largura || !cabeAoLado(botao, aviso, alvo)) alvo = 0;
        else { botao.style.width = largura + 'px'; void botao.offsetWidth; } // ponto de partida da transição
      }
      if (alvo) { botao.style.width = alvo + 'px'; aviso.style.whiteSpace = 'nowrap'; }
      botao.classList.add('avisando');
      // Esvazia antes para o leitor de tela repetir o aviso a cada clique.
      fala.textContent = '';
      setTimeout(() => { fala.textContent = aviso.textContent; }, 60);
      clearTimeout(espera);
      espera = setTimeout(fechar, 4000);
    });
    botao.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = botao.getBoundingClientRect();
      botao.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      botao.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- O desenho: decalque, tinta traço por traço e depois a cor ---------- */
  // Moldes intactos, copiados antes de qualquer estilo: servem à abertura e à ficha.
  const moldes = {};
  $$('.folha .peca').forEach((g) => {
    const m = g.cloneNode(true);
    m.removeAttribute('id');
    moldes[g.id.slice(2)] = m;
  });

  function prepara(peca) {
    const tinta = $('.peca-tinta', peca);
    const estencil = tinta.cloneNode(true);
    estencil.setAttribute('class', 'peca-estencil');
    peca.insertBefore(estencil, tinta);
    const formas = [...tinta.children].map((el) => {
      const traco = el.getAttribute('stroke') !== 'none' && el.tagName !== 'text';
      const L = traco ? el.getTotalLength() : 0;
      if (traco) el.style.strokeDasharray = L.toFixed(1) + ' ' + (L + 12).toFixed(1);
      const fill = el.getAttribute('fill');
      return { el, traco, L, cor: !!fill && fill !== 'none', d: null, o: null };
    });
    return { peca, tinta, formas, total: formas.reduce((s, f) => s + f.L, 0) };
  }
  // Só escreve o que mudou: a cada quadro, só o traço da vez se mexe.
  const poeTraco = (f, d) => { d = Math.round(d * 10) / 10; if (f.traco && d !== f.d) { f.d = d; f.el.style.strokeDashoffset = d; } };
  const poeCor = (f, o) => { o = Math.round(o * 100) / 100; if (f.cor && o !== f.o) { f.o = o; f.el.style.fillOpacity = o; } };
  const limpa = (p) => p.formas.forEach((f) => { poeTraco(f, f.L + 6); poeCor(f, 0); });
  const cheia = (p) => p.formas.forEach((f) => { poeTraco(f, 0); poeCor(f, 1); });

  // Um desenho sendo feito. Devolve a cada passo onde está a ponta da agulha, em px da caixa.
  function trabalho(p, { tinta, cor, entrada, pulo, caixa, de }) {
    const tracos = p.formas.filter((f) => f.traco);
    const v = p.total / Math.max(0.3, tinta - (tracos.length - 1) * pulo);
    const cr = caixa.getBoundingClientRect();
    const ponto = (f, m, l) => {
      const q = f.el.getPointAtLength(l);
      return { x: m.a * q.x + m.c * q.y + m.e - cr.left, y: m.b * q.x + m.d * q.y + m.f - cr.top };
    };
    let t0 = entrada;
    const plano = tracos.map((f) => {
      const m = f.el.getScreenCTM();
      const dur = Math.max(0.06, f.L / v);
      const s = { f, m, ini: t0, fim: t0 + dur, a: ponto(f, m, 0), b: ponto(f, m, f.L) };
      t0 += dur + pulo;
      return s;
    });
    const fimTinta = t0 - pulo;
    const cores = p.formas.filter((f) => f.cor);
    const passoCor = cores.length > 1 ? (cor * 0.55) / (cores.length - 1) : 0;
    const durCor = cor * 0.45;
    const fim = fimTinta + 0.1 + cor;
    let t = 0;
    let atual = 0;
    limpa(p);
    const job = {
      fim: false,
      passo(dt) {
        t += dt;
        let ponta = null;
        if (t < entrada) ponta = { ...mistura(de, plano[0].a, suave(t / entrada)), levantada: true };
        while (atual < plano.length && t >= plano[atual].fim) { poeTraco(plano[atual].f, 0); atual++; }
        if (atual < plano.length) {
          const s = plano[atual];
          if (t >= s.ini) {
            const x = limita((t - s.ini) / (s.fim - s.ini));
            const k = x - 0.15 * Math.sin(2 * Math.PI * x) / (2 * Math.PI); // quase constante, um pouco mais lenta nas pontas
            poeTraco(s.f, k > 0 ? s.f.L * (1 - k) : s.f.L + 6);
            ponta = { ...ponto(s.f, s.m, s.f.L * k), levantada: false };
          } else if (atual > 0) {
            ponta = { ...mistura(plano[atual - 1].b, s.a, suave(limita((t - plano[atual - 1].fim) / pulo))), levantada: true };
          }
        }
        if (t > fimTinta) {
          cores.forEach((f, i) => poeCor(f, limita((t - fimTinta - 0.1 - i * passoCor) / durCor)));
        }
        if (t >= fim) { cheia(p); job.fim = true; ponta = null; }
        return ponta;
      },
    };
    return job;
  }

  // A máquina segue a ponta enquanto desenha; sem ponta, volta deitada para o lugar dela.
  const tamanhos = new Map();
  const medidas = new ResizeObserver((es) => es.forEach((e) => tamanhos.set(e.target, [e.target.clientWidth, e.target.clientHeight])));
  function maquina(el, caixa, casa) {
    medidas.observe(caixa);
    tamanhos.set(caixa, [caixa.clientWidth, caixa.clientHeight]);
    const m = { x: 0, y: 0, classe: '', escrito: '' };
    const escreve = (classe) => {
      const tr = 'translate3d(' + m.x.toFixed(1) + 'px,' + m.y.toFixed(1) + 'px,0)';
      if (tr !== m.escrito) { el.style.transform = tr; m.escrito = tr; }
      if (classe !== m.classe) {
        el.classList.remove('ligada', 'levantada');
        if (classe) el.classList.add(classe);
        m.classe = classe;
      }
    };
    m.passo = (dt, ponta) => {
      if (ponta) { m.x = ponta.x; m.y = ponta.y; escreve(ponta.levantada ? 'levantada' : 'ligada'); return; }
      const c = casa(...tamanhos.get(caixa));
      const k = 1 - Math.exp(-dt * 4.5);
      m.x += (c.x - m.x) * k; m.y += (c.y - m.y) * k;
      escreve('');
    };
    m.pousa = () => { const c = casa(...tamanhos.get(caixa)); m.x = c.x; m.y = c.y; escreve(''); };
    return m;
  }

  /* ---------- Abertura: a peça do dia se desenha sozinha, uma atrás da outra ---------- */
  const abertura = $('.abertura');
  const mesa = $('.mesa');
  const palco = $('[data-palco]');
  const legNum = $('[data-legenda-num]');
  const legNome = $('[data-legenda-nome]');
  const SEQUENCIA = [['andorinha', 'n.º 2', 'Andorinha'], ['rosa', 'n.º 1', 'Rosa'], ['coracao', 'n.º 5', 'Coração com faixa']];
  palco.textContent = '';
  const pecasHeroi = SEQUENCIA.map(([id]) => {
    const g = moldes[id].cloneNode(true);
    palco.appendChild(g);
    return prepara(g);
  });
  const maqHeroi = maquina($('.maquina-mesa'), mesa, (w, h) => (w < 500 ? { x: w * 0.6, y: h * 0.95 } : { x: w * 0.7, y: h * 0.93 }));
  const heroi = { i: 0, fase: 'entra', t: 0, job: null };
  const mostraLegenda = (i) => { legNum.textContent = SEQUENCIA[i][1]; legNome.textContent = SEQUENCIA[i][2]; };

  function heroiPasso(dt) {
    const p = pecasHeroi[heroi.i];
    heroi.t += dt;
    let ponta = null;
    if (heroi.fase === 'entra') {
      p.peca.style.opacity = limita(heroi.t / 0.5).toFixed(3);
      if (heroi.t >= 0.5) {
        heroi.fase = 'desenha'; heroi.t = 0;
        heroi.job = trabalho(p, { tinta: 5.6, cor: 1.6, entrada: 0.7, pulo: 0.14, caixa: mesa, de: { x: maqHeroi.x, y: maqHeroi.y } });
      }
    } else if (heroi.fase === 'desenha') {
      ponta = heroi.job.passo(dt);
      if (heroi.job.fim) { heroi.fase = 'mostra'; heroi.t = 0; heroi.job = null; }
    } else if (heroi.fase === 'mostra') {
      if (heroi.t >= 2.8) { heroi.fase = 'sai'; heroi.t = 0; }
    } else {
      p.peca.style.opacity = (1 - limita(heroi.t / 0.7)).toFixed(3);
      if (heroi.t >= 0.7) {
        limpa(p);
        heroi.i = (heroi.i + 1) % SEQUENCIA.length;
        mostraLegenda(heroi.i);
        heroi.fase = 'entra'; heroi.t = 0;
      }
    }
    maqHeroi.passo(dt, ponta);
  }

  /* ---------- O flash da semana: passar o mouse ou tocar desenha; sozinho, um por vez ---------- */
  const secFlash = $('#flash');
  const folha = $('.folha');
  const maqFolha = maquina($('.maquina-folha'), folha, (w, h) => ({ x: w - (w < 500 ? 104 : 150), y: h - 30 }));
  const cartoes = $$('.desenho').map((btn) => ({ btn, id: $('.peca', btn).id.slice(2), p: prepara($('.peca', btn)), estado: 'cheia', job: null, apaga: 0, depois: false, sobre: false }));
  const fichaSvg = $('[data-ficha-desenho]');
  const ficha = { num: $('[data-ficha-num]'), nome: $('[data-ficha-nome]'), tamanho: $('[data-ficha-tamanho]'), sessao: $('[data-ficha-sessao]') };
  const ORDEM = [0, 3, 5, 2, 7, 4, 6, 1];
  let escolhido = cartoes.find((c) => c.btn.getAttribute('aria-pressed') === 'true');
  let lider = null;
  let coloridos = [];
  let relogio = 0;
  let ultimaMao = -9;
  let proxima = 0.9;
  let vez = 0;

  function comecar(c, lidera) {
    c.estado = 'desenhando';
    c.job = trabalho(c.p, { tinta: 1.5, cor: 0.7, entrada: lidera ? 0.28 : 0, pulo: 0.05, caixa: folha, de: { x: maqFolha.x, y: maqFolha.y } });
    if (lidera) lider = c;
  }
  function apagar(c, depois) {
    coloridos = coloridos.filter((x) => x !== c);
    c.estado = 'apagando'; c.apaga = 0; c.depois = depois;
  }
  function desenhar(c) {
    if (mmReduz.matches) return;
    if (c.estado === 'desenhando') lider = c;
    else if (c.estado === 'apagando') { c.depois = true; lider = c; }
    else if (c.estado === 'cheia') { apagar(c, true); lider = c; }
    else comecar(c, true);
    liga();
  }
  function selecionar(c) {
    escolhido = c;
    cartoes.forEach((x) => x.btn.setAttribute('aria-pressed', String(x === c)));
    const d = c.btn.dataset;
    ficha.num.textContent = d.num; ficha.nome.textContent = d.nome;
    ficha.tamanho.textContent = d.tamanho; ficha.sessao.textContent = d.sessao;
    fichaSvg.replaceChildren(moldes[c.id].cloneNode(true));
    if (!mmReduz.matches) { fichaSvg.classList.remove('surge'); void fichaSvg.getBoundingClientRect(); fichaSvg.classList.add('surge'); }
  }

  function folhaPasso(dt) {
    relogio += dt;
    let ponta = null;
    cartoes.forEach((c) => {
      if (c.estado === 'apagando') {
        c.apaga += dt;
        c.p.tinta.style.opacity = (1 - limita(c.apaga / 0.3)).toFixed(3);
        if (c.apaga >= 0.3) {
          limpa(c.p); c.p.tinta.style.opacity = ''; c.estado = 'estencil';
          if (c.depois) { c.depois = false; comecar(c, c === lider); }
        }
      } else if (c.estado === 'desenhando') {
        const pt = c.job.passo(dt);
        if (c === lider) ponta = pt;
        if (c.job.fim) {
          c.estado = 'cheia'; c.job = null; coloridos.push(c);
          if (lider === c) lider = null;
        }
      }
    });
    maqFolha.passo(dt, ponta);
    // Com a folha parada e sem ninguém mexendo, um desenho por vez se faz sozinho.
    if (relogio - ultimaMao > 3.5 && relogio >= proxima) {
      proxima = relogio + 3.2;
      for (let n = 0; n < ORDEM.length; n++) {
        const c = cartoes[ORDEM[vez]];
        vez = (vez + 1) % ORDEM.length;
        if (c !== escolhido && !c.sobre && (c.estado === 'estencil' || c.estado === 'cheia')) { desenhar(c); break; }
      }
    }
    // Até quatro coloridos além do escolhido: o mais antigo volta a ser decalque.
    const soltos = coloridos.filter((c) => c !== escolhido && !c.sobre);
    if (soltos.length > 4) apagar(soltos[0], false);
  }

  cartoes.forEach((c) => {
    let tipo = '';
    c.btn.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      c.sobre = true; ultimaMao = relogio; desenhar(c);
    });
    c.btn.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') c.sobre = false; });
    c.btn.addEventListener('focus', () => { if (c.btn.matches(':focus-visible')) { ultimaMao = relogio; desenhar(c); } });
    c.btn.addEventListener('pointerdown', (e) => { tipo = e.pointerType; });
    c.btn.addEventListener('click', () => {
      ultimaMao = relogio;
      // Com o mouse, o desenho já se fez ao passar por cima; o toque e o teclado desenham agora.
      const jaFeito = tipo === 'mouse' && c.estado !== 'estencil';
      selecionar(c);
      if (!jaFeito) desenhar(c);
      tipo = '';
    });
  });

  /* ---------- Movimento: começo, parado (movimento reduzido) ou volta ---------- */
  function arruma() {
    lider = null;
    cartoes.forEach((c) => { c.job = null; c.depois = false; c.p.tinta.style.opacity = ''; });
    if (mmReduz.matches) {
      // Quadro parado e completo: a primeira peça pronta na mesa e o flash todo colorido.
      pecasHeroi.forEach((p, i) => { cheia(p); p.peca.style.opacity = i ? 0 : 1; });
      Object.assign(heroi, { i: 0, fase: 'mostra', t: 0, job: null });
      cartoes.forEach((c) => { c.estado = 'cheia'; cheia(c.p); });
      coloridos = [];
    } else {
      pecasHeroi.forEach((p) => { limpa(p); p.peca.style.opacity = 0; });
      Object.assign(heroi, { i: 0, fase: 'entra', t: 0, job: null });
      cartoes.forEach((c) => {
        if (c === escolhido) { c.estado = 'cheia'; cheia(c.p); } else { c.estado = 'estencil'; limpa(c.p); }
      });
      coloridos = [escolhido];
    }
    mostraLegenda(0);
    maqHeroi.pousa();
    maqFolha.pousa();
  }

  /* ---------- Só anima o que está na tela, com a aba à vista ---------- */
  const visivel = { heroi: false, folha: false };
  const ativo = () => !document.hidden && !mmReduz.matches && (visivel.heroi || visivel.folha);
  let rodando = false;
  let ultimo = 0;
  function quadro(t) {
    if (!ativo()) { rodando = false; return; }
    const dt = limita((t - ultimo) / 1000, 0, 0.05);
    ultimo = t;
    if (visivel.heroi) heroiPasso(dt);
    if (visivel.folha) folhaPasso(dt);
    requestAnimationFrame(quadro);
  }
  function liga() {
    if (rodando || !ativo()) return;
    rodando = true; ultimo = performance.now();
    requestAnimationFrame(quadro);
  }
  function confere() {
    abertura.classList.toggle('pausado', !visivel.heroi || document.hidden);
    secFlash.classList.toggle('pausado', !visivel.folha || document.hidden);
    liga();
  }
  const olho = new IntersectionObserver((es) => {
    es.forEach((e) => { visivel[e.target === abertura ? 'heroi' : 'folha'] = e.isIntersecting; });
    confere();
  });
  olho.observe(abertura);
  olho.observe(folha);
  document.addEventListener('visibilitychange', confere);
  mmReduz.addEventListener('change', () => { arruma(); confere(); });
  arruma();

  /* ---------- Ação fixa no celular: depois da abertura, fora do flash e do fechamento ---------- */
  const fixo = $('.fixo');
  const acoes = $('.abertura-acoes');
  const fecho = $('#marcar');
  let antesDasAcoes = true, noFlash = false, noFecho = false;
  const vigia = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (e.target === acoes) antesDasAcoes = e.isIntersecting || e.boundingClientRect.top > 0;
      else if (e.target === secFlash) noFlash = e.isIntersecting;
      else noFecho = e.isIntersecting;
    });
    const mostrar = !antesDasAcoes && !noFlash && !noFecho;
    fixo.classList.toggle('visivel', mostrar);
    fixo.inert = !mostrar;
  });
  vigia.observe(acoes);
  vigia.observe(secFlash);
  vigia.observe(fecho);
})();
