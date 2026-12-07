(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const mmReduz = matchMedia('(prefers-reduced-motion: reduce)');
  const limita = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const suave = (v) => { const x = limita(v); return x * x * (3 - 2 * x); };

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
    const r = botao.getBoundingClientRect();
    const cabe = retrato() === antes && r.left > -1 && r.right < document.documentElement.clientWidth + 1;
    botao.style.width = '';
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
      if (alvo) botao.style.width = alvo + 'px';
      else aviso.style.whiteSpace = 'normal'; // sem espaço ao lado: quebra dentro do botão
      botao.classList.add('avisando');
      // Esvazia antes para o leitor de tela repetir o aviso a cada clique.
      fala.textContent = '';
      setTimeout(() => { fala.textContent = aviso.textContent; }, 60);
      clearTimeout(espera);
      espera = setTimeout(() => {
        botao.classList.remove('avisando');
        if (!alvo) { volta = setTimeout(() => { aviso.style.whiteSpace = ''; }, 450); return; }
        botao.style.width = largura + 'px';
        volta = setTimeout(() => { botao.style.width = ''; }, 450);
      }, 4000);
    });
    botao.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = botao.getBoundingClientRect();
      botao.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      botao.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- Pausa: cada parte para fora da tela, e tudo para com a aba escondida ---------- */
  const visiveis = new Set();
  const partes = $$('.abertura, .tomada, .fechamento');
  const olho = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      e.target.classList.toggle('parado', !e.isIntersecting);
      if (e.isIntersecting) visiveis.add(e.target); else visiveis.delete(e.target);
    });
    andar();
  });
  partes.forEach((p) => olho.observe(p));
  document.addEventListener('visibilitychange', () => {
    document.documentElement.classList.toggle('aba-escondida', document.hidden);
    andar();
  });

  /* ---------- Do telhado à tomada: o sol anda pelo dia e a casa mostra de onde vem a energia ---------- */
  const tomada = $('.tomada');
  const palco = $('[data-palco]');
  const sol = $('[data-sol]', palco);
  const hora = $('[data-hora]');
  const el = {
    quente: $('[data-ceu-quente]', palco),
    noite: $('[data-ceu-noite]', palco),
    estrelas: $('[data-estrelas]', palco),
    lua: $('[data-lua]', palco),
    tinta: $('[data-tinta]', palco),
    paineis: $('[data-paineis-luz]', palco),
    varredura: $('[data-varredura]', palco),
    luzes: $('[data-luzes]', palco),
    chuveiro: $('[data-ap-chuveiro]', palco),
    momento: $('[data-momento]'),
    texto: $('[data-texto]'),
    origem: $('[data-origem-caixa]'),
    origemTexto: $('[data-origem-texto]'),
  };
  const fluxos = $$('[data-fluxo]', palco);
  const rua = $('.p-rua', palco);
  const aparelhos = Object.fromEntries($$('[data-aparelho]').map((li) => [li.dataset.aparelho, { li, estado: $('[data-estado]', li) }]));
  const marcas = $$('.marcas-do-dia li');

  const FIM_DO_DIA = 0.86; // no controle, depois daqui é noite
  const forca = (t) => (t >= FIM_DO_DIA ? 0 : Math.pow(Math.sin(Math.PI * t / FIM_DO_DIA), 0.8));
  const anguloDoSol = (t) => Math.PI * (0.03 + 0.94 * limita(t / FIM_DO_DIA));
  // O arco do sol, em proporção do palco.
  const ARCO = { cx: 0.5, cy: 0.86, rx: 0.45, ry: 0.74 };
  let W = palco.clientWidth, H = palco.clientHeight, lado = sol.offsetWidth;

  const TEXTOS = {
    rua: 'Sem sol, os painéis param. A casa usa a energia da rede da rua, os fios do poste que sempre abasteceram a casa. A troca é sozinha, e nada apaga.',
    banho: 'O sol acabou de nascer e os painéis começam a gerar. O banho da manhã pede mais do que eles dão, e a rede da rua completa o que falta, sem ninguém perceber.',
    anoitecer: 'O sol se põe e as luzes acendem. O pouco que os painéis ainda geram ajuda, e a rede da rua completa o resto.',
    pouco: 'Sol baixo, os painéis geram pouco. A casa usa o que vem do telhado, e a rede da rua completa o que faltar.',
    sobra: 'Sol alto, painéis a todo vapor. A casa usa o que precisa, e o que sobra segue pelos fios para a rede da rua.',
    telhado: 'Os painéis dão conta sozinhos: a geladeira funciona só com a energia que vem do telhado.',
  };
  const ORIGENS = { telhado: 'Do telhado', misto: 'Do telhado e da rua', rua: 'Da rua' };

  function situacao(t) {
    const g = forca(t);
    const chuveiro = t < 0.15 || t > 0.9;
    const luzes = t > 0.8;
    const precisa = 0.2 + (chuveiro ? 0.6 : 0) + (luzes ? 0.2 : 0);
    const origem = g < 0.04 ? 'rua' : g < precisa ? 'misto' : 'telhado';
    const sobra = origem === 'telhado' && g - precisa > 0.12;
    const texto = origem === 'rua' ? 'rua'
      : origem === 'misto' ? (chuveiro ? 'banho' : luzes ? 'anoitecer' : 'pouco')
      : sobra ? 'sobra' : 'telhado';
    const momento = t < 0.3 ? 'Manhã' : t < 0.56 ? 'Meio-dia' : t < 0.8 ? 'Tarde' : t < 0.88 ? 'Pôr do sol' : 'Noite';
    const marca = t < 0.3 ? 0 : t < 0.56 ? 1 : t < 0.88 ? 2 : 3;
    return { g, chuveiro, luzes, origem, sobra, texto, momento, marca };
  }

  // Só escreve no DOM o que mudou: no quadro a quadro, quase nada muda.
  const ultimo = new Map();
  const poe = (alvo, chave, valor, escreve) => {
    const k = alvo; let m = ultimo.get(k);
    if (!m) { m = {}; ultimo.set(k, m); }
    if (m[chave] === valor) return;
    m[chave] = valor; escreve(valor);
  };
  // Dentro do desenho, cada troca repinta a casa: o passo maior poupa quadros sem que o olho perceba.
  const opacidade = (alvo, v, passo = 0.01) => poe(alvo, 'o', Math.round(v / passo) * passo, (x) => { alvo.style.opacity = x.toFixed(2); });

  let t = 0.43;
  let ultimaSituacao = null;
  function desenhar() {
    const s = situacao(t);
    const noite = suave((t - 0.83) / 0.09);
    const quente = Math.max(limita(1 - t / 0.2), limita(1 - Math.abs(t - 0.81) / 0.08)) * (1 - noite);

    const a = anguloDoSol(t);
    const x = (ARCO.cx - ARCO.rx * Math.cos(a)) * W - lado / 2;
    const y = (ARCO.cy - ARCO.ry * Math.sin(a)) * H - lado / 2;
    poe(sol, 't', x.toFixed(1) + ',' + y.toFixed(1), () => { sol.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)'; });
    opacidade(sol, 1 - suave((t - 0.835) / 0.04));
    opacidade(el.quente, quente * 0.95);
    opacidade(el.noite, noite);
    opacidade(el.estrelas, noite);
    opacidade(el.lua, noite);
    opacidade(el.tinta, noite * 0.55 + quente * 0.06, 0.04);
    opacidade(el.paineis, s.g * 0.42, 0.04);
    opacidade(el.varredura, s.g, 0.1);
    opacidade(el.luzes, s.luzes ? 1 : 0);
    opacidade(el.chuveiro, s.chuveiro ? 1 : 0);
    fluxos.forEach((f) => {
      const tipo = f.dataset.fluxo;
      const v = tipo === 'sol' ? (s.g > 0.04 ? 0.35 + 0.65 * limita(s.g * 1.6) : 0)
        : tipo === 'chuveiro' ? (s.chuveiro ? 1 : 0)
        : tipo === 'rua' ? (s.origem !== 'telhado' || s.sobra ? 1 : 0)
        : 1;
      opacidade(f, v, 0.1);
    });

    const chave = s.texto + s.momento + s.origem + s.chuveiro + s.luzes + s.marca;
    if (chave === ultimaSituacao) return;
    ultimaSituacao = chave;
    rua.classList.toggle('sai', s.sobra);
    if (el.momento.textContent !== s.momento) el.momento.textContent = s.momento;
    if (el.texto.textContent !== TEXTOS[s.texto]) el.texto.textContent = TEXTOS[s.texto];
    el.origem.dataset.origem = s.origem;
    el.origemTexto.textContent = ORIGENS[s.origem];
    const liga = (nome, ligado, sim, nao) => {
      aparelhos[nome].li.classList.toggle('ligado', ligado);
      aparelhos[nome].estado.textContent = ligado ? sim : nao;
    };
    liga('geladeira', true, 'ligada', 'desligada');
    liga('chuveiro', s.chuveiro, 'ligado', 'desligado');
    liga('luzes', s.luzes, 'acesas', 'apagadas');
    marcas.forEach((m, i) => m.classList.toggle('atual', i === s.marca));
    hora.setAttribute('aria-valuetext', s.momento);
  }

  /* Sozinho, o sol anda pelo dia. Quem mexe assume o controle; depois de um tempo parado, ele volta a andar. */
  let segura = 0; // até quando o usuário está no controle
  let noiteParada = 0;
  let pedido = 0;
  let anterior = 0;
  const podeAndar = () => !mmReduz.matches && !document.hidden && visiveis.has(tomada) && performance.now() > segura;
  function quadro(agora) {
    pedido = 0;
    if (!podeAndar()) { anterior = 0; return; }
    const dt = Math.min(0.1, (agora - (anterior || agora)) / 1000);
    anterior = agora;
    if (noiteParada > 0) {
      noiteParada -= dt;
      if (noiteParada <= 0) {
        // Da noite para a manhã seguinte, com o céu trocando devagar.
        palco.classList.add('virando');
        setTimeout(() => palco.classList.remove('virando'), 1300);
        t = 0;
      }
    } else {
      t += dt / 24;
      if (t >= 1) { t = 1; noiteParada = 2.5; }
    }
    hora.value = Math.round(t * 1000);
    desenhar();
    pedido = requestAnimationFrame(quadro);
  }
  function andar() { if (!pedido && podeAndar()) { anterior = 0; pedido = requestAnimationFrame(quadro); } }
  function assumir() {
    palco.classList.add('mexeu');
    segura = performance.now() + 12000;
    noiteParada = 0;
    clearTimeout(assumir.volta);
    assumir.volta = setTimeout(andar, 12100);
  }

  hora.addEventListener('input', () => { assumir(); t = hora.value / 1000; desenhar(); });

  function tDoPonto(cx, cy) {
    const r = palco.getBoundingClientRect();
    const px = ((cx - r.left) / r.width - ARCO.cx) / ARCO.rx;
    const py = (ARCO.cy - (cy - r.top) / r.height) / ARCO.ry;
    if (py < 0.08 && px > 0.75) return 0.95; // arrastou para depois do horizonte: noite
    const a = Math.atan2(Math.max(py, 0), -px);
    return limita((a / Math.PI - 0.03) / 0.94) * FIM_DO_DIA;
  }
  let arrastando = null;
  palco.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    if (e.pointerType !== 'mouse' && !e.target.closest('[data-sol]')) return;
    arrastando = e.pointerId;
    palco.setPointerCapture(e.pointerId);
    palco.classList.add('arrastando');
    assumir();
    t = tDoPonto(e.clientX, e.clientY); hora.value = Math.round(t * 1000); desenhar();
    e.preventDefault();
  });
  palco.addEventListener('pointermove', (e) => {
    if (e.pointerId !== arrastando) return;
    assumir();
    t = tDoPonto(e.clientX, e.clientY); hora.value = Math.round(t * 1000); desenhar();
  });
  const soltar = (e) => {
    if (e.pointerId !== arrastando) return;
    arrastando = null;
    palco.classList.remove('arrastando');
  };
  palco.addEventListener('pointerup', soltar);
  palco.addEventListener('pointercancel', soltar);

  new ResizeObserver(() => {
    W = palco.clientWidth; H = palco.clientHeight; lado = sol.offsetWidth;
    ultimo.delete(sol);
    desenhar();
  }).observe(palco);
  mmReduz.addEventListener('change', andar);
  t = hora.value / 1000;
  desenhar();

  /* ---------- Ação fixa no celular: aparece depois da abertura e some no fechamento ---------- */
  const fixo = $('.fixo');
  const acoes = $('.abertura-acoes');
  const fechamento = $('.fechamento');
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
