(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const mmReduz = matchMedia('(prefers-reduced-motion: reduce)');
  const mmMouse = matchMedia('(hover: hover) and (pointer: fine)');
  const mmCelular = matchMedia('(max-width: 820px)');
  const limita = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const suave = (t) => t * t * (3 - 2 * t);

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
  $$('[data-aviso]').forEach((botao) => {
    const aviso = $('.botao-aviso', botao);
    let espera = 0;
    let volta = 0;
    let largura = 0; // a do botão parado
    let alvo = 0; // a que o aviso pede para caber em uma linha; 0 quando já cabe ou não há espaço
    botao.addEventListener('click', () => {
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
      espera = setTimeout(() => {
        botao.classList.remove('avisando');
        if (!alvo) return;
        botao.style.width = largura + 'px';
        volta = setTimeout(() => { botao.style.width = ''; aviso.style.whiteSpace = ''; }, 450);
      }, 4000);
    });
    // A brasa de dentro do botão segue o mouse.
    botao.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = botao.getBoundingClientRect();
      botao.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      botao.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- Abertura: os itens da mesa seguem o mouse, cada um numa profundidade ---------- */
  const abertura = $('.abertura');
  const camadas = $$('.mesa [data-px]').map((el) => ({ el, f: +el.dataset.px }));
  const alvo = { x: 0, y: 0 }, pos = { x: 0, y: 0 };
  let rodando = false, ultimo = 0;
  function passo(t) {
    const dt = Math.min(0.05, (t - (ultimo || t)) / 1000);
    ultimo = t;
    const k = 1 - Math.pow(0.02, dt);
    pos.x += (alvo.x - pos.x) * k; pos.y += (alvo.y - pos.y) * k;
    const parado = Math.abs(alvo.x - pos.x) < 0.002 && Math.abs(alvo.y - pos.y) < 0.002;
    if (parado) { pos.x = alvo.x; pos.y = alvo.y; }
    camadas.forEach(({ el, f }) => {
      el.style.transform = pos.x || pos.y ? 'translate(' + (pos.x * f).toFixed(2) + 'px,' + (pos.y * f * 0.6).toFixed(2) + 'px)' : '';
    });
    if (parado) { rodando = false; return; }
    requestAnimationFrame(passo);
  }
  const mover = () => { if (!rodando) { rodando = true; ultimo = 0; requestAnimationFrame(passo); } };
  abertura.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !mmMouse.matches || mmReduz.matches) return;
    const r = abertura.getBoundingClientRect();
    alvo.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
    alvo.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
    mover();
  });
  abertura.addEventListener('pointerleave', () => { alvo.x = alvo.y = 0; mover(); });

  /* ---------- As aulas: o palco conta o pão conforme a rolagem ---------- */
  const palco = $('.palco');
  const modulos = $$('[data-modulo]');
  const cenas = $$('.cena', palco);
  const marcas = $$('.marcas li', palco);
  const legenda = $('[data-legenda]', palco);
  const LEGENDAS = ['O fermento dobra de tamanho no pote.', 'A massa cresce na tigela, sem sovar.', 'Descansa no cesto e ganha farinha.', 'Um corte com a lâmina.', 'No forno, o corte abre e a orelha levanta.'];

  // 1. Pote
  const fermento = $('[data-fermento]', palco);
  const fermentoTopo = $('[data-fermento-topo]', palco);
  const bolhas = $$('[data-bolhas] circle', palco);
  const dia = $('[data-dia]', palco);
  // 2. Tigela: cada bolha num ponto da curva (s) e numa altura dentro da massa (k).
  const massa = $('[data-massa]', palco);
  const BOLHAS_MASSA = [[0.2, 0.35], [0.32, 0.62], [0.45, 0.5], [0.56, 0.72], [0.66, 0.42], [0.79, 0.55], [0.4, 0.22]];
  const bolhasMassa = $$('[data-bolhas-massa] circle', palco);
  // 3. Cesto
  const cestoMassa = $('[data-cesto-massa]', palco);
  const polvilho = $('[data-polvilho]', palco);
  // 4. Corte e forno
  const pao = $('[data-pao]', palco);
  const paoCorte = $('[data-pao-corte]', palco);
  const borda = $('[data-borda]', palco);
  const risco = $('[data-risco]', palco);
  const fenda = $('[data-fenda]', palco);
  const orelha = $('[data-orelha]', palco);
  const orelhaLuz = $('[data-orelha-luz]', palco);
  const lamina = $('[data-lamina]', palco);
  const forno = $('[data-forno]', palco);
  const vapor = $('[data-vapor]', palco);
  const comprimento = risco.getTotalLength();
  risco.style.strokeDasharray = comprimento;

  const CROSTA = [[0xE8, 0xDC, 0xC4], [0xD3, 0x95, 0x50], [0x9C, 0x56, 0x26]];
  function corDaCrosta(b) {
    const [a, c] = b < 0.5 ? [CROSTA[0], CROSTA[1]] : [CROSTA[1], CROSTA[2]];
    const t = b < 0.5 ? b * 2 : (b - 0.5) * 2;
    return 'rgb(' + a.map((v, i) => Math.round(v + (c[i] - v) * t)).join(',') + ')';
  }

  function cenaPote(t) {
    fermento.setAttribute('transform', 'translate(0 ' + (290 - 140 * t).toFixed(1) + ')');
    fermentoTopo.setAttribute('d', 'M120 8Q200 ' + (-6 - 22 * t).toFixed(1) + ' 280 8V400H120Z');
    bolhas.forEach((b, i) => { b.style.opacity = limita((t - i / 16) * 7); });
    dia.textContent = 'dia ' + (1 + Math.round(t * 4));
  }
  // Cúpula em curva cúbica com os controles nas bordas: o topo sai redondo, não em bico.
  function cenaTigela(t) {
    const h = 18 + 104 * t;
    massa.setAttribute('d', 'M92 264C92 ' + (264 - 1.2 * h).toFixed(1) + ' 308 ' + (264 - 1.2 * h).toFixed(1) + ' 308 264Z');
    bolhasMassa.forEach((b, i) => {
      const [s, k] = BOLHAS_MASSA[i];
      const x = 92 + 216 * (3 * s * s - 2 * s * s * s);
      b.setAttribute('cx', x.toFixed(1));
      b.setAttribute('cy', (264 - 3.6 * h * s * (1 - s) * k).toFixed(1));
      b.style.opacity = limita((t - 0.15 - i * 0.08) * 5);
    });
  }
  function cenaCesto(t) {
    cestoMassa.setAttribute('r', (92 + 34 * t).toFixed(1));
    polvilho.style.opacity = limita((t - 0.35) * 2.2);
  }
  function cenaForno(t) {
    const c = limita(t / 0.36);
    const b = limita((t - 0.42) / 0.58);
    const abre = suave(b);
    risco.style.strokeDashoffset = comprimento * (1 - c);
    risco.style.opacity = c > 0 ? 1 - abre : 0;
    const ponta = risco.getPointAtLength(comprimento * c);
    lamina.setAttribute('transform', 'translate(' + ponta.x.toFixed(1) + ' ' + ponta.y.toFixed(1) + ') rotate(-32) translate(0 -26)');
    lamina.style.opacity = limita(t / 0.03) * limita((0.44 - t) / 0.06);
    pao.setAttribute('fill', corDaCrosta(b));
    const r = (128 + 6 * abre).toFixed(1);
    pao.setAttribute('r', r); paoCorte.setAttribute('r', r);
    borda.style.opacity = abre * 0.6;
    fenda.setAttribute('d', 'M140 112Q300 150 262 318Q' + (300 - 30 * abre).toFixed(1) + ' ' + (150 + 27 * abre).toFixed(1) + ' 140 112Z');
    fenda.style.opacity = abre > 0.01 ? 1 : 0;
    orelha.style.opacity = abre;
    orelha.setAttribute('stroke-width', (3 + 6 * abre).toFixed(1));
    orelhaLuz.style.opacity = abre * 0.8;
    forno.style.opacity = abre;
    vapor.style.opacity = limita((b - 0.7) / 0.3);
    return t < 0.42;
  }
  const DESENHOS = [cenaPote, cenaTigela, cenaCesto, cenaForno];

  function progresso() {
    // No celular o palco gruda no alto; a linha de leitura fica logo abaixo dele.
    const linha = mmCelular.matches ? palco.getBoundingClientRect().bottom + 24 : innerHeight * 0.42;
    return modulos.reduce((p, m) => {
      const r = m.getBoundingClientRect();
      return p + limita((linha - r.top) / r.height);
    }, 0);
  }

  let ultimaLegenda = -1;
  function desenharPalco() {
    const p = progresso();
    const reduz = mmReduz.matches;
    const atual = Math.min(3, Math.floor(p));
    let cortando = false;
    cenas.forEach((cena, k) => {
      let o;
      if (reduz) o = k === atual ? 1 : 0;
      else {
        const entra = k === 0 ? 1 : limita((p - k + 0.06) / 0.12);
        const sai = k === 3 ? 1 : limita((k + 1.06 - p) / 0.12);
        o = Math.min(entra, sai);
      }
      cena.style.opacity = o;
      cena.style.visibility = o > 0 ? 'visible' : 'hidden';
      cena.style.transform = o < 1 ? 'translate(0px, ' + ((1 - o) * 16).toFixed(1) + 'px) scale(' + (0.97 + o * 0.03).toFixed(3) + ')' : '';
      if (o > 0) {
        const r = DESENHOS[k](reduz ? 1 : limita((p - k) / 0.85));
        if (k === 3) cortando = r;
      }
    });
    marcas.forEach((li, k) => {
      li.style.setProperty('--cheio', reduz ? (k <= atual ? 1 : 0) : limita(p - k));
      li.classList.toggle('atual', k === atual);
    });
    modulos.forEach((m, k) => m.classList.toggle('atual', k === atual));
    const n = atual === 3 && !cortando ? 4 : atual;
    if (n !== ultimaLegenda) { legenda.textContent = LEGENDAS[n]; ultimaLegenda = n; }
  }

  /* ---------- Selo da professora: gira devagar com a rolagem ---------- */
  const selo = $('.selo-giro');
  const quem = $('.quem');
  function girarSelo() {
    if (mmReduz.matches) { selo.style.transform = ''; return; }
    const r = quem.getBoundingClientRect();
    selo.style.transform = 'rotate(' + ((innerHeight - r.top) * 0.08).toFixed(2) + 'deg)';
  }

  /* ---------- Rolagem: um quadro por vez, só para o que está na tela ---------- */
  const naTela = new Set();
  const olho = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => (e.isIntersecting ? naTela.add(e.target) : naTela.delete(e.target)));
    agendar();
  }, { rootMargin: '20% 0px' });
  olho.observe($('#aulas'));
  olho.observe(quem);
  let pedido = 0;
  function quadro() {
    pedido = 0;
    if (naTela.has($('#aulas'))) desenharPalco();
    if (naTela.has(quem)) girarSelo();
  }
  function agendar() { if (!pedido) pedido = requestAnimationFrame(quadro); }
  addEventListener('scroll', agendar, { passive: true });
  addEventListener('resize', agendar);
  mmReduz.addEventListener('change', agendar);
  desenharPalco();

  /* ---------- Inscrição fixa no celular: aparece depois da abertura e some na chamada final ---------- */
  const fixo = $('.fixo');
  const acoes = $('.abertura-acoes');
  const chamada = $('#inscrever');
  let antesDasAcoes = true, naChamada = false;
  const vigia = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (e.target === acoes) antesDasAcoes = e.isIntersecting || e.boundingClientRect.top > 0;
      else naChamada = e.isIntersecting;
    });
    const mostrar = !antesDasAcoes && !naChamada;
    fixo.classList.toggle('visivel', mostrar);
    fixo.inert = !mostrar;
  });
  vigia.observe(acoes);
  vigia.observe(chamada);
})();
