(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const mmReduz = matchMedia('(prefers-reduced-motion: reduce)');
  const mmMouse = matchMedia('(hover: hover) and (pointer: fine)');

  /* ---------- Pedir: página de exemplo, o botão avisa no lugar de abrir o WhatsApp ---------- */
  const AVISO = 'Exemplo: aqui abriria o WhatsApp da loja';
  const fala = $('#fala');
  $$('[data-pedir]').forEach((botao) => {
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

  /* ---------- Placa de aberto/fechado: segue o horário de exemplo, no fuso de São Paulo ---------- */
  const HORARIO = [null, [8, 19], [8, 19], [8, 19], [8, 19], [8, 19], [8, 13]]; // domingo a sábado
  const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const relogio = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' });
  const placa = $('[data-placa]');
  const placaTexto = $('[data-placa-texto]');
  const agora = $('.agora');
  const agoraTexto = $('[data-agora]');
  let aberto = null;

  function situacao() {
    const p = Object.fromEntries(relogio.formatToParts(new Date()).map((x) => [x.type, x.value]));
    const dia = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
    const minuto = (+p.hour % 24) * 60 + +p.minute;
    const hoje = HORARIO[dia];
    if (hoje && minuto >= hoje[0] * 60 && minuto < hoje[1] * 60) return { dia, aberto: true, resto: ', até as ' + hoje[1] + 'h.' };
    if (hoje && minuto < hoje[0] * 60) return { dia, aberto: false, resto: '. Abre hoje às ' + hoje[0] + 'h.' };
    let d = 1;
    while (!HORARIO[(dia + d) % 7]) d++;
    return { dia, aberto: false, resto: '. Abre ' + (d === 1 ? 'amanhã' : DIAS[(dia + d) % 7]) + ' às ' + HORARIO[(dia + d) % 7][0] + 'h.' };
  }

  function balancar() {
    if (mmReduz.matches) return;
    placa.classList.remove('balanca');
    placa.getBoundingClientRect();
    placa.classList.add('balanca');
  }
  placa.addEventListener('animationend', () => placa.classList.remove('balanca'));

  function atualizarPlaca() {
    const s = situacao();
    agora.dataset.estado = s.aberto ? 'aberto' : 'fechado';
    const forte = document.createElement('strong');
    forte.textContent = s.aberto ? 'Aberto agora' : 'Fechado agora';
    agoraTexto.replaceChildren(forte, s.resto);
    placaTexto.textContent = s.aberto ? 'Aberto' : 'Fechado';
    placa.classList.toggle('fechada', !s.aberto);
    $$('.horario li').forEach((li) => {
      const [de, ate = de] = li.dataset.dias.split('-').map(Number);
      const ehHoje = s.dia >= de && s.dia <= ate;
      li.classList.toggle('hoje', ehHoje);
      const marca = $('.hoje-marca', li);
      if (ehHoje && !marca) {
        const m = document.createElement('span');
        m.className = 'hoje-marca'; m.textContent = 'hoje';
        li.firstElementChild.append(m);
      } else if (!ehHoje && marca) marca.remove();
    });
    if (aberto !== null && aberto !== s.aberto) balancar();
    aberto = s.aberto;
  }
  atualizarPlaca();
  // A placa entra balançando, depois que a fachada assenta.
  setTimeout(balancar, 650);
  setInterval(atualizarPlaca, 60000);

  /* ---------- Abertura: os itens da vitrine seguem o mouse, cada um numa profundidade ---------- */
  const abertura = $('.abertura');
  const camadas = $$('.vitrine [data-px]').map((el) => ({ el, f: +el.dataset.px }));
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
      el.style.transform = pos.x || pos.y ? 'translate(' + (pos.x * f).toFixed(2) + 'px,' + (pos.y * f * 0.4).toFixed(2) + 'px)' : '';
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

  /* ---------- Momentos que acontecem uma vez, quando a parte aparece ---------- */
  $$('.objeto svg').forEach((el, i) => el.style.setProperty('--i', i));
  const momentos = [['[data-cai]', 'caiu', 0.2], ['[data-carimbo]', 'carimbado', 0.5], ['[data-mapa]', 'visto', 0.4]];
  momentos.forEach(([seletor, classe, limite]) => {
    const el = $(seletor);
    new IntersectionObserver(([e], vigia) => {
      if (!e.isIntersecting) return;
      el.classList.add(classe);
      vigia.disconnect();
    }, { threshold: limite }).observe(el);
  });

  /* ---------- Embrulho: o papel escolhido desenrola por cima e o cartão leva o nome ---------- */
  const caixa = $('.caixa');
  const laco = $('.laco', caixa);
  const etiqueta = $('[data-etiqueta]');
  const legenda = $('[data-caixa-legenda]');
  const campoNome = $('#nome-cartao');
  const NOMES_PAPEL = { bolinha: 'de bolinha', listra: 'listrado', quadriculado: 'quadriculado', kraft: 'kraft' };
  const LARGURA_ETIQUETA = 138;
  const papelAtual = () => $('input[name="papel"]:checked').value;

  function legendar() {
    legenda.textContent = 'Papel ' + NOMES_PAPEL[papelAtual()] + ', cartão p' + etiqueta.textContent.slice(1) + '.';
  }
  $$('input[name="papel"]').forEach((radio) => radio.addEventListener('change', () => {
    const papel = radio.value;
    caixa.dataset.fita = papel;
    $$('[data-camadas]', caixa).forEach((grupo) => {
      const folha = $('[data-papel="' + papel + '"]', grupo);
      $$('.entra', grupo).forEach((r) => r.classList.remove('entra'));
      grupo.append(folha);
      folha.getBoundingClientRect();
      folha.classList.add('entra');
    });
    laco.classList.remove('amarra');
    laco.getBoundingClientRect();
    laco.classList.add('amarra');
    legendar();
  }));
  campoNome.addEventListener('input', () => {
    etiqueta.textContent = 'Para ' + (campoNome.value.trim() || 'você');
    // Nome comprido aperta as letras para caber no cartão.
    etiqueta.removeAttribute('textLength');
    if (etiqueta.getComputedTextLength() > LARGURA_ETIQUETA) {
      etiqueta.setAttribute('textLength', LARGURA_ETIQUETA);
      etiqueta.setAttribute('lengthAdjust', 'spacingAndGlyphs');
    }
  });
  campoNome.addEventListener('change', legendar);

  /* ---------- Pedir fixo no celular: aparece depois da abertura e some na chamada final ---------- */
  const fixo = $('.pedir-fixo');
  const acoes = $('.abertura-acoes');
  const chamada = $('#pedir');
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
