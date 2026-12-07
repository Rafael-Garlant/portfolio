(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const mmReduz = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Botões: página de exemplo, cada um avisa o que abriria ---------- */
  const fala = $('#fala');
  const diz = (texto) => { fala.textContent = ''; setTimeout(() => { fala.textContent = texto; }, 60); };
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
  // Um aviso aberto por vez: o do outro botão fecha na hora e devolve à fileira o espaço que tinha tomado.
  let aberto = null;
  $$('[data-aviso]').forEach((botao) => {
    const aviso = $('.botao-aviso', botao);
    let espera = 0;
    let volta = 0;
    let largura = 0; // a do botão parado
    let alvo = 0; // a que o aviso pede para caber em uma linha; 0 quando já cabe ou não há espaço
    const fechaJa = () => {
      clearTimeout(espera);
      clearTimeout(volta);
      botao.classList.remove('avisando');
      botao.style.transition = 'none';
      botao.style.width = '';
      aviso.style.whiteSpace = '';
      void botao.offsetWidth;
      botao.style.transition = '';
      if (aberto === fechaJa) aberto = null;
    };
    botao.addEventListener('click', () => {
      if (aberto && aberto !== fechaJa) aberto();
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
      aberto = fechaJa;
      diz(aviso.textContent);
      clearTimeout(espera);
      espera = setTimeout(() => {
        botao.classList.remove('avisando');
        if (aberto === fechaJa) aberto = null;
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

  /* ---------- Movimento contínuo: cada parte só anda à vista e com a aba aberta ---------- */
  const relogios = [];
  // Um intervalo que liga e desliga junto com a parte da página a que pertence.
  const relogio = (parte, ms, passo) => {
    const r = { id: 0 };
    r.acerta = () => {
      const anda = !mmReduz.matches && !document.hidden && !parte.classList.contains('parado');
      if (anda && !r.id) r.id = setInterval(passo, ms);
      if (!anda && r.id) { clearInterval(r.id); r.id = 0; }
    };
    relogios.push(r);
    return r;
  };
  const acertaTodos = () => relogios.forEach((r) => r.acerta());
  const olho = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => e.target.classList.toggle('parado', !e.isIntersecting));
    acertaTodos();
  });
  $$('[data-anima]').forEach((el) => { el.classList.add('parado'); olho.observe(el); });
  const aba = () => { document.documentElement.classList.toggle('aba-oculta', document.hidden); acertaTodos(); };
  document.addEventListener('visibilitychange', aba);
  mmReduz.addEventListener('change', acertaTodos);
  aba();

  /* ---------- Abertura: o celular passa sozinho por um domingo inteiro ---------- */
  const vitrine = $('[data-vitrine]');
  const minis = $$('.mini-tarefa', vitrine);
  const notas = $$('.nota-cartao', vitrine);
  const miniConta = $('[data-mini-conta]', vitrine);
  let passo = 0;
  let contando = [];
  const trocaTela = (tela) => {
    const atual = vitrine.dataset.tela;
    if (atual === tela) return;
    const velha = $('.vista-' + atual, vitrine);
    if (velha) { velha.classList.add('sai'); setTimeout(() => velha.classList.remove('sai'), 750); }
    vitrine.dataset.tela = tela;
  };
  const nota = (i, mostra) => notas[i].classList.toggle('mostra', mostra);
  const miniFeitas = $('[data-mini-feitas]', vitrine);
  const miniBarra = $('[data-mini-barra]', vitrine);
  const marca = (i) => {
    if (i < 0) minis.forEach((m) => m.classList.remove('feito'));
    else minis[i].classList.add('feito');
    const n = 20 + minis.filter((m) => m.classList.contains('feito')).length;
    miniFeitas.textContent = n;
    miniBarra.style.transform = `scaleX(${n / 24})`;
  };
  // Passos de 0,9 s: quatro tarefas marcadas, a semana enche, a comemoração e de volta ao começo.
  const ROTEIRO = [
    () => { trocaTela('hoje'); nota(0, true); },
    () => marca(0),
    () => { marca(1); nota(1, true); },
    () => marca(2),
    () => { marca(3); nota(0, false); },
    () => {
      trocaTela('semana'); nota(1, false);
      contando = [21, 22, 23, 24].map((n, i) => setTimeout(() => { miniConta.textContent = n; }, 380 + i * 300));
    },
    () => {},
    () => { trocaTela('fechada'); nota(2, true); },
    () => {},
    () => {},
    () => nota(2, false),
    () => { trocaTela('hoje'); marca(-1); miniConta.textContent = 20; },
  ];
  vitrine.dataset.tela = 'hoje';
  if (mmReduz.matches) {
    // Quadro parado: domingo à tarde, duas tarefas feitas e os dois primeiros avisos à vista.
    marca(0); marca(1); nota(0, true); nota(1, true);
  } else {
    ROTEIRO[0]();
  }
  relogio(vitrine.closest('[data-anima]'), 900, () => {
    passo = (passo + 1) % ROTEIRO.length;
    ROTEIRO[passo]();
  });

  /* ---------- Experimente: o domingo de uma casa com quatro pessoas ---------- */
  const prove = $('#experimente');
  const tela = $('.tela-viva', prove);
  const SUAS = {
    louca: 'A louça é sua hoje',
    plantas: 'As plantas da varanda esperam você',
    reciclavel: 'O reciclável é seu até as 20h',
  };
  const OUTROS = {
    lia: { inicial: 'L', classe: 'av-lia', feito: 'Lia tirou o lixo' },
    davi: { inicial: 'D', classe: 'av-davi', feito: 'Davi varreu a sala' },
    nina: { inicial: 'N', classe: 'av-nina', feito: 'Nina trocou as toalhas' },
  };
  // Até sábado: 6 tarefas por pessoa na semana, 18 de 24 já feitas.
  const ANTES = { voce: 3, lia: 5, davi: 5, nina: 5 };
  const TOTAL = 24;
  const suas = { louca: false, plantas: false, reciclavel: false };
  const outros = { lia: false, davi: false, nina: false };
  let mexeu = false; // quem só olha vê a casa recomeçar; quem marca algo fica com o que marcou
  let lembrou = false;
  let fechada = false;

  const contaSuas = () => Object.values(suas).filter(Boolean).length;
  const contaOutros = () => Object.values(outros).filter(Boolean).length;
  const feitas = () => 18 + contaSuas() + contaOutros();

  const toast = $('[data-toast]');
  const toastAv = $('[data-toast-av]');
  const toastTexto = $('[data-toast-texto]');
  let toastEspera = 0;
  const avisa = (texto, inicial, classe) => {
    toastAv.className = 'avatar ' + classe;
    toastAv.innerHTML = inicial || '<svg viewBox="0 0 24 24"><use href="#i-sino"/></svg>';
    toastTexto.textContent = texto;
    toast.classList.add('mostra');
    clearTimeout(toastEspera);
    toastEspera = setTimeout(() => toast.classList.remove('mostra'), 2600);
  };

  const confete = $('[data-confete]');
  const CORES = ['#5B3FD6', '#F2C230', '#22B391', '#C9B8FF'];
  const estoura = (x, y, n, raio) => {
    if (mmReduz.matches) return;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i');
      p.style.background = CORES[i % CORES.length];
      if (i % 3 === 0) p.style.borderRadius = '50%';
      confete.appendChild(p);
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.6;
      const d = raio * (0.55 + Math.random() * 0.6);
      const dx = Math.cos(a) * d, dy = Math.sin(a) * d, giro = (Math.random() < 0.5 ? -1 : 1) * (180 + Math.random() * 260);
      p.animate([
        { transform: `translate3d(${x}px, ${y}px, 0) scale(.3)`, opacity: 1 },
        { transform: `translate3d(${x + dx}px, ${y + dy}px, 0) rotate(${giro * 0.6}deg) scale(1)`, opacity: 1, offset: 0.55 },
        { transform: `translate3d(${x + dx * 1.15}px, ${y + dy + raio * 0.6}px, 0) rotate(${giro}deg) scale(.8)`, opacity: 0 },
      ], { duration: 950 + Math.random() * 550, easing: 'cubic-bezier(.22, 1, .36, 1)' }).onfinish = () => p.remove();
    }
  };
  const centroNaTela = (el) => {
    const a = el.getBoundingClientRect(), t = tela.getBoundingClientRect();
    return [a.left + a.width / 2 - t.left, a.top + a.height / 2 - t.top];
  };

  const contas = $$('[data-conta]', prove);
  const anel = $('[data-anel]', prove);
  const domingo = $('[data-domingo]', prove);
  const festa = $('[data-festa]', prove);
  function desenha() {
    const n = feitas();
    contas.forEach((c) => { c.textContent = n; });
    anel.style.strokeDashoffset = 100 - (n / TOTAL) * 100;
    domingo.classList.toggle('dia-feito', n === TOTAL);
    const porPessoa = { voce: ANTES.voce + contaSuas(), lia: ANTES.lia + outros.lia, davi: ANTES.davi + outros.davi, nina: ANTES.nina + outros.nina };
    $$('[data-pessoa]', prove).forEach((li) => {
      const q = porPessoa[li.dataset.pessoa];
      $('i', li).style.transform = `scaleX(${q / 6})`;
      $('[data-pessoa-conta]', li).textContent = q + ' de 6';
    });
    $$('[data-outro]', prove).forEach((li) => {
      const feito = outros[li.dataset.outro];
      li.classList.toggle('feito', feito);
      $('[data-estado]', li).textContent = feito ? 'feito' : 'falta';
    });
    $$('[data-sua]', prove).forEach((b) => b.setAttribute('aria-checked', String(suas[b.dataset.sua])));
    if (n === TOTAL && !fechada) fecha();
  }

  function fecha() {
    fechada = true;
    toast.classList.remove('mostra');
    festa.hidden = false;
    void festa.offsetWidth;
    festa.classList.add('mostra');
    const [x, y] = [tela.clientWidth / 2, tela.clientHeight * 0.38];
    estoura(x, y, 34, 150);
    setTimeout(() => estoura(x, y, 22, 110), 260);
    diz('Semana fechada! 24 de 24 tarefas.');
    $('[data-recomecar]', prove).focus({ preventScroll: true });
  }

  $('[data-recomecar]', prove).addEventListener('click', () => {
    Object.keys(suas).forEach((k) => { suas[k] = false; });
    Object.keys(outros).forEach((k) => { outros[k] = false; });
    mexeu = false; lembrou = false; fechada = false;
    festa.classList.remove('mostra');
    festa.hidden = true;
    escolhe('hoje', false);
    desenha();
    $('[data-sua]', prove).focus({ preventScroll: true });
  });

  $$('[data-sua]', prove).forEach((b) => b.addEventListener('click', () => {
    if (fechada) return;
    mexeu = true;
    suas[b.dataset.sua] = !suas[b.dataset.sua];
    if (suas[b.dataset.sua]) { const [x, y] = centroNaTela($('.marcar', b)); estoura(x, y, 10, 46); }
    desenha();
  }));

  // Enquanto você olha, a casa anda: cada um faz a sua, o Revezo lembra a sua vez e, para quem só olha, o domingo recomeça.
  relogio(prove, 3200, () => {
    if (fechada) return;
    const falta = Object.keys(outros).find((k) => !outros[k]);
    if (falta) {
      outros[falta] = true;
      avisa(OUTROS[falta].feito, OUTROS[falta].inicial, OUTROS[falta].classe);
      desenha();
      return;
    }
    const sua = Object.keys(suas).find((k) => !suas[k]);
    if (sua && !lembrou) { lembrou = true; avisa(SUAS[sua], '', 'lembrete'); return; }
    if (!mexeu) { Object.keys(outros).forEach((k) => { outros[k] = false; }); lembrou = false; desenha(); return; }
    lembrou = false;
  });

  /* ---------- As abas do celular ---------- */
  const abas = $$('[role="tab"]', prove);
  const titulo = $('[data-app-titulo]', prove);
  function escolhe(nome, foco) {
    abas.forEach((a) => {
      const sim = a.dataset.aba === nome;
      a.setAttribute('aria-selected', String(sim));
      a.tabIndex = sim ? 0 : -1;
      const painel = document.getElementById(a.getAttribute('aria-controls'));
      painel.hidden = !sim;
      painel.classList.remove('entra');
      if (sim) { void painel.offsetWidth; painel.classList.add('entra'); }
      if (sim && foco) a.focus();
    });
    titulo.textContent = $(`[data-aba="${nome}"]`, prove).textContent.trim();
  }
  abas.forEach((a, i) => {
    a.addEventListener('click', () => escolhe(a.dataset.aba, false));
    a.addEventListener('keydown', (e) => {
      const ir = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: abas.length - 1 }[e.key];
      if (ir === undefined) return;
      e.preventDefault();
      escolhe(abas[(ir + abas.length) % abas.length].dataset.aba, true);
    });
  });
  desenha();

  /* ---------- Baixar fixo no celular: aparece depois da abertura e some no fechamento ---------- */
  const fixo = $('.fixo');
  const acoes = $('.abertura .acoes');
  const fecho = $('#baixar');
  let antesDasAcoes = true, noFecho = false;
  const vigia = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (e.target === acoes) antesDasAcoes = e.isIntersecting || e.boundingClientRect.top > 0;
      else noFecho = e.isIntersecting;
    });
    const mostrar = !antesDasAcoes && !noFecho;
    fixo.classList.toggle('visivel', mostrar);
    fixo.inert = !mostrar;
  });
  vigia.observe(acoes);
  vigia.observe(fecho);
})();
