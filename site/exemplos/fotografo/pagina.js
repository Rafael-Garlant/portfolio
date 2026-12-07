(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const mmReduz = matchMedia('(prefers-reduced-motion: reduce)');
  const limita = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const suave = (t) => t * t * (3 - 2 * t);
  const SVG = 'http://www.w3.org/2000/svg';

  /* ---------- Cenas: cada ilustração é escrita uma vez e copiada para onde aparece ---------- */
  // O varal do salão é uma curva; as lâmpadas são postas ao longo dela, cada uma piscando no seu tempo.
  function pendurarLampadas(arte) {
    const grupo = $('.lampadas', arte);
    if (!grupo) return;
    let n = 0;
    $$('.varal', arte).forEach((varal, v) => {
      const [x0, y0, x1, y1, x2, y2] = varal.getAttribute('d').match(/-?\d+(\.\d+)?/g).map(Number);
      const qtd = [11, 12, 7][v] || 9;
      for (let k = 1; k <= qtd; k++) {
        const t = k / (qtd + 1), u = 1 - t;
        const x = u * u * x0 + 2 * t * u * x1 + t * t * x2;
        const y = u * u * y0 + 2 * t * u * y1 + t * t * y2 + 4;
        const brilho = document.createElementNS(SVG, 'circle');
        brilho.setAttribute('cx', x.toFixed(1)); brilho.setAttribute('cy', y.toFixed(1)); brilho.setAttribute('r', v === 2 ? 9 : 13);
        brilho.setAttribute('fill', 'url(#g-bokeh)'); brilho.setAttribute('class', 'pisca');
        brilho.style.setProperty('--a', (-((n * 0.73) % 3.6)).toFixed(2) + 's');
        const lampada = document.createElementNS(SVG, 'circle');
        lampada.setAttribute('cx', x.toFixed(1)); lampada.setAttribute('cy', y.toFixed(1)); lampada.setAttribute('r', v === 2 ? 2 : 2.8);
        lampada.setAttribute('fill', '#FFEBC4');
        grupo.append(brilho, lampada);
        n++;
      }
    });
  }
  $$('[data-cena]').forEach((lugar) => {
    const modelo = $('#cena-' + lugar.dataset.cena);
    lugar.appendChild(modelo.content.cloneNode(true));
    pendurarLampadas(lugar);
  });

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
    botao.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = botao.getBoundingClientRect();
      botao.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      botao.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- Abertura: a foto da frente sai e volta com outra cena ---------- */
  const frente = $('.instantanea-frente');
  const trocas = $$('.cena-troca', frente);
  const legendaFrente = $('[data-legenda-frente]', frente);
  let cenaFrente = 0;
  // A troca acontece com a foto invisível, entre uma volta da animação e a próxima.
  frente.addEventListener('animationiteration', (e) => {
    if (e.target !== frente) return;
    trocas[cenaFrente].hidden = true;
    cenaFrente = (cenaFrente + 1) % trocas.length;
    trocas[cenaFrente].hidden = false;
    legendaFrente.textContent = trocas[cenaFrente].dataset.legenda;
  });

  /* ---------- O álbum: a rolagem e o arrastar viram as folhas ---------- */
  const album = $('.album');
  const trilho = $('.album-trilho');
  const palco = $('.album-palco');
  const livro = $('.livro');
  const folhas = $$('.folha', livro).map((el) => ({
    el, luzFrente: $('.frente .luz', el), luzVerso: $('.verso .luz', el),
  }));
  const sombraDir = $('.sombra-dir', livro);
  const sombraEsq = $('.sombra-esq', livro);
  const N = folhas.length;
  const PAGINAS = [
    ['O álbum', 'Trinta por trinta, capa de linho e papel fosco.'],
    ['A mesa posta', 'Os detalhes escolhidos por meses, antes de alguém sentar.'],
    ['As alianças', 'Na luz da janela, minutos antes da cerimônia.'],
    ['O buquê', 'Na janela, esperando a hora de sair.'],
    ['As luzes do salão', 'Acesas antes da primeira música.'],
    ['O convite', 'O papel que abriu tudo, com o lacre de cera.'],
    ['O bolo', 'Inteiro, antes do primeiro corte.'],
    ['E o resto da festa', 'Cada casamento rende o seu álbum, com as páginas que vocês escolherem.'],
  ];
  const legEsq = $('.legenda-esq'), legDir = $('.legenda-dir');
  const tituloEsq = $('[data-titulo-esq]'), textoEsq = $('[data-texto-esq]');
  const tituloDir = $('[data-titulo-dir]'), textoDir = $('[data-texto-dir]');
  const contador = $('[data-contador]');
  const [setaVolta, setaVai] = $$('[data-folhear]');

  let P = 0; // folhas viradas, de 0 a N, com fração durante a virada
  let abertas = 0; // o par de páginas à mostra
  let arrasto = null;
  let tween = 0;

  function desenharLivro(p) {
    P = p;
    let sombraD = 0, sombraE = 0;
    folhas.forEach(({ el, luzFrente, luzVerso }, i) => {
      const f = limita(p - i);
      el.style.transform = f ? 'rotateY(' + (-180 * f).toFixed(2) + 'deg)' : '';
      el.style.zIndex = f > 0 && f < 1 ? 30 : f >= 1 ? 10 + i : 10 + N - i;
      luzFrente.style.opacity = (Math.min(1, f * 2) * 0.85).toFixed(3);
      luzVerso.style.opacity = (Math.min(1, (1 - f) * 2) * 0.85).toFixed(3);
      const curva = Math.sin(f * Math.PI);
      if (f > 0 && f < 0.5) sombraD = Math.max(sombraD, curva);
      if (f >= 0.5 && f < 1) sombraE = Math.max(sombraE, curva);
    });
    sombraDir.style.opacity = sombraD.toFixed(3);
    sombraEsq.style.opacity = sombraE.toFixed(3);

    const parado = !arrasto && !tween && Math.abs(p - Math.round(p)) < 0.001;
    folhas.forEach(({ el }, i) => el.classList.toggle('ocioso', parado && i === Math.round(p)));

    const s = Math.round(p);
    if (s !== abertas) { abertas = s; legendar(); }
  }

  let trocaLegenda = 0;
  function legendar() {
    const [te, xe] = PAGINAS[abertas * 2];
    const [td, xd] = PAGINAS[abertas * 2 + 1];
    contador.textContent = (abertas + 1) + ' de ' + (N + 1);
    setaVolta.disabled = abertas === 0;
    setaVai.disabled = abertas === N;
    legEsq.classList.add('trocando'); legDir.classList.add('trocando');
    clearTimeout(trocaLegenda);
    trocaLegenda = setTimeout(() => {
      tituloEsq.textContent = te; textoEsq.textContent = xe;
      tituloDir.textContent = td; textoDir.textContent = xd;
      legEsq.classList.remove('trocando'); legDir.classList.remove('trocando');
    }, mmReduz.matches ? 0 : 160);
  }

  // Quanto do trilho já passou, em folhas. Cada folha vira no meio do seu trecho e fica parada nas pontas.
  function faixaAltura() { return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--faixa')) || 0; }
  function curso() { return trilho.offsetHeight - palco.offsetHeight; }
  function lidoDaRolagem() {
    const u = limita((faixaAltura() - trilho.getBoundingClientRect().top) / curso()) * N;
    if (mmReduz.matches) return Math.round(u);
    const k = Math.min(N - 1, Math.floor(u));
    return k + suave(limita((u - k - 0.18) / 0.64));
  }
  function rolarAte(k) {
    const topo = trilho.getBoundingClientRect().top + scrollY - faixaAltura();
    scrollTo({ top: topo + (k / N) * curso(), behavior: 'instant' });
  }
  // Leva o livro até o par k, sem depender da rolagem; no fim, a rolagem fica no ponto certo.
  function irPara(k) {
    k = limita(k, 0, N);
    cancelAnimationFrame(tween);
    const de = P;
    rolarAte(k);
    if (mmReduz.matches || de === k) { tween = 0; desenharLivro(k); return; }
    const dura = 500 + 450 * Math.min(1, Math.abs(k - de));
    let inicio = 0;
    const passo = (t) => {
      if (!inicio) inicio = t;
      const x = limita((t - inicio) / dura);
      const e = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      if (x < 1) { tween = requestAnimationFrame(passo); desenharLivro(de + (k - de) * e); }
      else { tween = 0; desenharLivro(k); }
    };
    tween = requestAnimationFrame(passo);
  }

  livro.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    cancelAnimationFrame(tween); tween = 0;
    arrasto = { x0: e.clientX, p0: P, id: e.pointerId, moveu: false };
    livro.setPointerCapture(e.pointerId);
    livro.classList.add('arrastando');
  });
  livro.addEventListener('pointermove', (e) => {
    if (!arrasto || e.pointerId !== arrasto.id) return;
    const dx = e.clientX - arrasto.x0;
    if (Math.abs(dx) > 4) arrasto.moveu = true;
    desenharLivro(limita(arrasto.p0 - dx / (livro.offsetWidth * 0.55), 0, N));
  });
  const soltar = (e) => {
    if (!arrasto || e.pointerId !== arrasto.id) return;
    const d = P - arrasto.p0;
    const k = d > 0.15 ? Math.ceil(P - 0.0001) : d < -0.15 ? Math.floor(P + 0.0001) : Math.round(arrasto.p0);
    arrasto = null;
    livro.classList.remove('arrastando');
    irPara(k);
  };
  livro.addEventListener('pointerup', soltar);
  livro.addEventListener('pointercancel', soltar);
  setaVolta.addEventListener('click', () => irPara(abertas - 1));
  setaVai.addEventListener('click', () => irPara(abertas + 1));

  /* ---------- Rolagem: um quadro por vez, só com o álbum na tela ---------- */
  let albumNaTela = false;
  let pedido = 0;
  function quadro() {
    pedido = 0;
    if (albumNaTela && !arrasto && !tween) desenharLivro(lidoDaRolagem());
  }
  function agendar() { if (!pedido) pedido = requestAnimationFrame(quadro); }
  addEventListener('scroll', agendar, { passive: true });
  addEventListener('resize', agendar);
  mmReduz.addEventListener('change', agendar);
  abertas = -1;
  desenharLivro(lidoDaRolagem());

  /* ---------- Pausa: o que sai da tela para, e a aba escondida para tudo ---------- */
  const abertura = $('.abertura');
  const grao = $('.grao');
  let aberturaNaTela = true;
  const olho = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      e.target.classList.toggle('parado', !e.isIntersecting);
      if (e.target === album) albumNaTela = e.isIntersecting;
      else aberturaNaTela = e.isIntersecting;
    });
    grao.classList.toggle('parado', !albumNaTela && !aberturaNaTela);
    agendar();
  });
  olho.observe(abertura);
  olho.observe(album);
  const aba = () => document.documentElement.classList.toggle('aba-oculta', document.hidden);
  document.addEventListener('visibilitychange', aba);
  aba();

  /* ---------- Consultar a data fixo no celular: aparece depois da abertura e some no fechamento ---------- */
  const fixo = $('.fixo');
  const acoes = $('.abertura-acoes');
  const fechamento = $('#data');
  let antesDasAcoes = true, noFechamento = false;
  const vigia = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (e.target === acoes) antesDasAcoes = e.isIntersecting || e.boundingClientRect.top > 0;
      else noFechamento = e.isIntersecting;
    });
    const mostrar = !antesDasAcoes && !noFechamento;
    fixo.classList.toggle('visivel', mostrar);
    fixo.inert = !mostrar;
  });
  vigia.observe(acoes);
  vigia.observe(fechamento);
})();
