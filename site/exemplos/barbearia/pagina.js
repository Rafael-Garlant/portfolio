(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const mmReduz = matchMedia('(prefers-reduced-motion: reduce)');
  const SVG = 'http://www.w3.org/2000/svg';

  /* ---------- Botões: página de exemplo, cada um avisa o que abriria ---------- */
  const fala = $('#fala');
  const falar = (texto) => {
    // Esvazia antes para o leitor de tela repetir o aviso a cada clique.
    fala.textContent = '';
    setTimeout(() => { fala.textContent = texto; }, 60);
  };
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
      falar(aviso.textContent);
      clearTimeout(espera);
      espera = setTimeout(() => {
        botao.classList.remove('avisando');
        if (!alvo) return;
        botao.style.width = largura + 'px';
        volta = setTimeout(() => { botao.style.width = ''; aviso.style.whiteSpace = ''; }, 450);
      }, 4000);
    });
    // O reflexo de latão de dentro do botão segue o mouse.
    botao.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = botao.getBoundingClientRect();
      botao.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      botao.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- A bancada: o serviço escolhido acende as ferramentas, na ordem de uso ---------- */
  // Durações e passos descrevem o serviço da barbearia fictícia.
  const SERVICOS = {
    corte: { marcar: 'Marcar corte', com: 'corte', passos: [
      ['Pente e tesoura no alto', 15, ['pente', 'tesoura']],
      ['Máquina nas laterais', 15, ['maquina']],
      ['Navalha no pezinho', 10, ['navalha']],
    ] },
    barba: { marcar: 'Marcar barba', com: 'barba', passos: [
      ['Toalha quente para amaciar', 8, ['toalha']],
      ['Espuma batida no pincel', 7, ['tigela', 'pincel']],
      ['Navalha a favor do pelo', 12, ['navalha']],
      ['Toalha e loção no fim', 3, ['toalha']],
    ] },
    sobrancelha: { marcar: 'Marcar sobrancelha', com: 'sobrancelha', passos: [
      ['Pente para alinhar os fios', 4, ['pente']],
      ['Pinça nos fios soltos', 7, ['pinca']],
      ['Navalha no contorno', 4, ['navalha']],
    ] },
    combo: { marcar: 'Marcar o combo', com: 'o combo', passos: [
      ['Pente e tesoura no alto', 15, ['pente', 'tesoura']],
      ['Máquina nas laterais', 15, ['maquina']],
      ['Toalha quente na barba', 8, ['toalha']],
      ['Espuma batida no pincel', 7, ['tigela', 'pincel']],
      ['Navalha no pezinho e na barba', 20, ['navalha']],
      ['Toalha e loção no fim', 5, ['toalha']],
    ] },
  };
  // Centro de cada ferramenta no desenho de 680 × 400, para o foco de luz.
  const CENTROS = { toalha: [98, 112], tigela: [246, 116], pincel: [404, 104], maquina: [592, 112], pente: [124, 292], tesoura: [300, 300], navalha: [486, 296], pinca: [632, 282] };

  const secaoServicos = $('#servicos');
  const bancada = $('.bancada');
  const ferramentas = Object.fromEntries($$('[data-f]', bancada).map((g) => [g.dataset.f, g]));
  const foco = $('[data-foco]');
  const giro = $('[data-giro]');
  const trechosG = $('[data-trechos]');
  const listaPassos = $('[data-passos]');
  const minutosEl = $('[data-minutos]');
  const marcar = $('[data-marcar]');
  const marcarAviso = $('[data-marcar-aviso]');
  const escolhas = $$('[data-servico]');

  // Marcas de minuto do relógio, uma vez.
  const marcas = $('[data-marcas]');
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const forte = i % 5 === 0;
    const r1 = 102, r2 = forte ? 94 : 97;
    const l = document.createElementNS(SVG, 'line');
    l.setAttribute('x1', (110 + Math.sin(a) * r1).toFixed(2)); l.setAttribute('y1', (110 - Math.cos(a) * r1).toFixed(2));
    l.setAttribute('x2', (110 + Math.sin(a) * r2).toFixed(2)); l.setAttribute('y2', (110 - Math.cos(a) * r2).toFixed(2));
    if (forte) l.setAttribute('class', 'forte');
    marcas.appendChild(l);
  }

  let servico = null;
  let chave = 'corte';
  let fronteiras = []; // fim de cada passo, em fração da volta
  let duracao = 6000; // uma volta do relógio, em ms
  let passoAtual = -1;
  let trechos = [];
  let itens = [];

  function posicionarFoco(nomes) {
    const W = bancada.clientWidth, H = bancada.clientHeight;
    const pts = nomes.map((n) => CENTROS[n]);
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const w = foco.offsetWidth;
    const sx = 1 + (Math.max(...xs) - Math.min(...xs)) / 680 * W / w * 0.85;
    foco.style.transform = 'translate3d(' + (cx / 680 * W - w / 2).toFixed(1) + 'px,' + (cy / 400 * H - w / 2).toFixed(1) + 'px,0) scale(' + sx.toFixed(3) + ',1)';
  }

  function marcarPasso(k) {
    passoAtual = k;
    const reduz = mmReduz.matches;
    const emUso = !reduz && servico.passos[k] ? servico.passos[k][2] : [];
    Object.entries(ferramentas).forEach(([n, g]) => g.classList.toggle('em-uso', !reduz && emUso.includes(n)));
    itens.forEach((li, i) => { li.classList.toggle('feito', reduz || i < k); li.classList.toggle('atual', !reduz && i === k); });
    trechos.forEach((c, i) => { c.classList.toggle('feito', reduz || i < k); c.classList.toggle('atual', !reduz && i === k); });
    if (emUso.length) posicionarFoco(emUso);
  }

  let contaPedido = 0;
  function contarMinutos(de, para) {
    cancelAnimationFrame(contaPedido);
    if (mmReduz.matches || de === para) { minutosEl.textContent = para; return; }
    const t0 = performance.now();
    const passo = (t) => {
      const k = Math.min(1, (t - t0) / 500);
      minutosEl.textContent = Math.round(de + (para - de) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) contaPedido = requestAnimationFrame(passo);
    };
    contaPedido = requestAnimationFrame(passo);
  }

  function escolher(nova, anunciar) {
    const antes = servico ? servico.total : 0;
    chave = nova;
    servico = SERVICOS[chave];
    servico.total = servico.passos.reduce((s, p) => s + p[1], 0);
    escolhas.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.servico === chave)));

    const usadas = new Set(servico.passos.flatMap((p) => p[2]));
    Object.entries(ferramentas).forEach(([n, g]) => g.classList.toggle('acesa', usadas.has(n)));
    bancada.classList.toggle('toalha-acesa', usadas.has('toalha'));

    listaPassos.replaceChildren(...servico.passos.map(([texto, min]) => {
      const li = document.createElement('li');
      li.innerHTML = '<span>' + texto + '</span><small>' + min + ' min</small>';
      return li;
    }));
    itens = [...listaPassos.children];

    // Cada passo é um trecho do aro, do tamanho do tempo que ele leva.
    const folga = 10;
    let soma = 0;
    fronteiras = [];
    trechos = servico.passos.map(([, min]) => {
      const len = (min / servico.total) * 1000;
      const c = document.createElementNS(SVG, 'circle');
      c.setAttribute('cx', 110); c.setAttribute('cy', 110); c.setAttribute('r', 84);
      c.setAttribute('pathLength', 1000);
      c.setAttribute('stroke-dasharray', (len - folga).toFixed(1) + ' ' + (1000 - len + folga).toFixed(1));
      c.setAttribute('stroke-dashoffset', (-(soma + folga / 2)).toFixed(1));
      soma += len;
      fronteiras.push(soma / 1000);
      return c;
    });
    trechosG.replaceChildren(...trechos);

    // Uma volta do relógio dura mais quanto mais longo o serviço.
    duracao = (3 + servico.total * 0.12) * 1000;
    decorrido = 0;
    inicio = performance.now();
    marcarPasso(mmReduz.matches ? servico.passos.length : 0);
    giro.style.transform = '';
    contarMinutos(antes, servico.total);

    marcar.textContent = servico.marcar;
    marcarAviso.textContent = 'Exemplo: aqui abriria a agenda, já com ' + servico.com;
    if (anunciar) falar(servico.marcar.replace('Marcar ', '').replace(/^o /, '') + ': ' + servico.total + ' minutos na cadeira, em ' + servico.passos.length + ' passos.');
  }

  escolhas.forEach((b) => b.addEventListener('click', () => escolher(b.dataset.servico, true)));

  // O relógio gira sem parar e troca o passo quando o ponteiro cruza o fim de cada trecho.
  let decorrido = 0, inicio = 0, pedido = 0, rodando = false;
  function tique(t) {
    const fr = ((decorrido + Math.max(0, t - inicio)) % duracao) / duracao;
    giro.style.transform = 'rotate(' + (fr * 360).toFixed(2) + 'deg)';
    let k = 0;
    while (k < fronteiras.length - 1 && fr >= fronteiras[k]) k++;
    if (k !== passoAtual) marcarPasso(k);
    pedido = requestAnimationFrame(tique);
  }
  function ligar() {
    if (rodando || mmReduz.matches || document.hidden || !bancadaNaTela) return;
    rodando = true;
    inicio = performance.now();
    pedido = requestAnimationFrame(tique);
  }
  function desligar() {
    if (!rodando) return;
    rodando = false;
    cancelAnimationFrame(pedido);
    decorrido += performance.now() - inicio;
  }

  /* ---------- Pausa: fora da tela, com a aba escondida ou com o movimento desligado ---------- */
  let bancadaNaTela = false;
  const olho = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      e.target.classList.toggle('parado', !e.isIntersecting);
      if (e.target === secaoServicos) { bancadaNaTela = e.isIntersecting; bancadaNaTela ? ligar() : desligar(); }
    });
  });
  $$('[data-vigiar]').forEach((s) => olho.observe(s));
  document.addEventListener('visibilitychange', () => {
    document.documentElement.classList.toggle('aba-oculta', document.hidden);
    document.hidden ? desligar() : ligar();
  });
  mmReduz.addEventListener('change', () => { desligar(); escolher(chave); ligar(); });
  addEventListener('resize', () => { if (passoAtual >= 0 && !mmReduz.matches) posicionarFoco(servico.passos[passoAtual][2]); });

  escolher('corte', false);

  /* ---------- Marcar horário fixo no celular: aparece depois da abertura e some no fechamento ---------- */
  const fixo = $('.fixo');
  const acoes = $('.abertura-acoes');
  const fechamento = $('#marcar');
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
