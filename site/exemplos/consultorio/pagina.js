(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const mmReduz = matchMedia('(prefers-reduced-motion: reduce)');
  const mmMouse = matchMedia('(hover: hover) and (pointer: fine)');

  /* ---------- Agendar: página de exemplo, o botão avisa no lugar de abrir o WhatsApp ---------- */
  const AVISO = 'Exemplo: aqui abriria o WhatsApp do consultório';
  const fala = $('#fala');
  $$('[data-agendar]').forEach((botao) => {
    let espera = 0;
    botao.addEventListener('click', () => {
      botao.classList.add('avisando');
      // Esvazia antes para o leitor de tela repetir o aviso a cada clique.
      fala.textContent = '';
      setTimeout(() => { fala.textContent = AVISO; }, 60);
      clearTimeout(espera);
      espera = setTimeout(() => botao.classList.remove('avisando'), 4000);
    });
  });

  /* ---------- Revelação ao rolar ---------- */
  // Itens da mesma lista entram em cascata curta.
  $$('.lista-tratamentos, .etapas').forEach((lista) => {
    $$('[data-revela]', lista).forEach((el, i) => el.style.setProperty('--atraso', i * 80));
  });
  const revelar = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('visto');
      revelar.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  $$('[data-revela]').forEach((el) => revelar.observe(el));

  /* ---------- Abertura: os seixos seguem o mouse, cada um numa profundidade ---------- */
  const abertura = $('.abertura');
  const camadas = $$('.pilha [data-px]').map((el) => ({ el, f: +el.dataset.px }));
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
      el.style.transform = pos.x || pos.y ? 'translate(' + (pos.x * f).toFixed(2) + 'px,' + (pos.y * f * 0.35).toFixed(2) + 'px)' : '';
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
  // O balanço dos seixos de cima para quando a abertura sai da tela.
  new IntersectionObserver(([e]) => abertura.classList.toggle('parado', !e.isIntersecting)).observe(abertura);

  /* ---------- Respirar com o seixo ---------- */
  const palco = $('.respiro-palco');
  const botaoRespiro = $('.respiro-botao');
  const textoBotao = $('.respiro-botao-texto');
  const palavra = $('.respiro-palavra');
  const conta = $('.respiro-conta');
  const FASES = [['Inspire', 4000, true], ['Segure', 2000, true], ['Solte devagar', 6000, false]];
  const VOLTAS = 3;
  let tempo = 0;

  function fase(volta, i) {
    if (i === FASES.length) { volta++; i = 0; }
    if (volta === VOLTAS) return parar('Pronto', 'Quando quiser, é só agendar.', 'Respirar de novo');
    const [nome, ms, cheio] = FASES[i];
    palco.querySelectorAll('.respiro-pedra, .respiro-onda').forEach((el) => { el.style.transitionDuration = ms + 'ms'; });
    palco.classList.toggle('cheio', cheio);
    palavra.textContent = nome;
    conta.textContent = 'Respiração ' + (volta + 1) + ' de ' + VOLTAS;
    tempo = setTimeout(() => fase(volta, i + 1), ms);
  }
  function parar(p, c, rotulo) {
    clearTimeout(tempo);
    botaoRespiro.parentElement.classList.remove('respirando');
    palco.classList.remove('ligado', 'cheio');
    palco.querySelectorAll('.respiro-pedra, .respiro-onda').forEach((el) => { el.style.transitionDuration = ''; });
    palavra.textContent = p;
    conta.textContent = c;
    textoBotao.textContent = rotulo;
  }
  botaoRespiro.addEventListener('click', () => {
    if (palco.classList.contains('ligado')) return parar('Parou aqui', 'Quando quiser, comece de novo.', 'Respirar com o seixo');
    palco.classList.add('ligado');
    botaoRespiro.parentElement.classList.add('respirando');
    textoBotao.textContent = 'Parar';
    fase(0, 0);
  });

  /* ---------- Agendar fixo no celular: aparece depois da abertura e some na chamada final ---------- */
  const fixo = $('.agendar-fixo');
  const acoes = $('.abertura-acoes');
  const chamada = $('#agendar');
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
