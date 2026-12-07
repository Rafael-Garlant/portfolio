(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const mmReduz = matchMedia('(prefers-reduced-motion: reduce)');
  const mmCelular = matchMedia('(max-width: 820px)');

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

  /* ---------- Movimento: cada parte só anda na tela e com a aba à vista ---------- */
  const abertura = $('.abertura');
  const semana = $('#semana');
  const naTela = new Set();
  const ligadas = new Map(); // parte -> função que liga ou desliga o que é feito em JS
  const anda = (parte) => !mmReduz.matches && !document.hidden && naTela.has(parte);
  function atualizar() {
    [abertura, semana].forEach((parte) => {
      const sim = anda(parte);
      parte.classList.toggle('pausado', !sim);
      const liga = ligadas.get(parte);
      if (liga) liga(sim);
    });
  }
  const olho = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => (e.isIntersecting ? naTela.add(e.target) : naTela.delete(e.target)));
    atualizar();
  });
  olho.observe(abertura);
  olho.observe(semana);
  document.addEventListener('visibilitychange', atualizar);
  mmReduz.addEventListener('change', atualizar);

  /* ---------- Cronômetro do quadro: 40 s de trabalho, 20 s de pausa, 3 voltas ---------- */
  const timer = $('.timer');
  const tempo = $('[data-tempo]', timer);
  const fase = $('[data-fase]', timer);
  const volta = $('[data-volta]', timer);
  const barra = $('[data-barra]', timer);
  const TRABALHO = 40, PAUSA = 20;
  let segundo = 8; // começa já correndo, para o número mudar logo
  let relogio = 0;
  function mostrarTempo() {
    const ciclo = TRABALHO + PAUSA;
    const n = Math.floor(segundo / ciclo) % 3;
    const s = segundo % ciclo;
    const trabalhando = s < TRABALHO;
    const resta = trabalhando ? TRABALHO - s : ciclo - s;
    const total = trabalhando ? TRABALHO : PAUSA;
    tempo.textContent = '00:' + String(resta).padStart(2, '0');
    fase.textContent = trabalhando ? 'Trabalho' : 'Pausa';
    volta.textContent = 'volta ' + (n + 1) + ' de 3';
    timer.classList.toggle('pausa', !trabalhando);
    // Na virada de fase a barra enche sem animar; no resto, desce um segundo por vez.
    barra.style.transition = resta === total ? 'none' : '';
    barra.style.transform = 'scaleX(' + ((resta - 1) / total).toFixed(4) + ')';
  }
  mostrarTempo();

  /* ---------- Pó de giz: no ar o tempo todo, e uma nuvem sai do pote de vez em quando ---------- */
  const tela = $('.po');
  const ctx = tela.getContext('2d');
  const pote = $('.caixa');
  let larg = 0, alt = 0, origem = { x: 0, y: 0 };
  const grao = document.createElement('canvas');
  grao.width = grao.height = 32;
  (() => {
    const g = grao.getContext('2d');
    const rad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    rad.addColorStop(0, 'rgba(240,238,230,1)');
    rad.addColorStop(.35, 'rgba(240,238,230,.55)');
    rad.addColorStop(1, 'rgba(240,238,230,0)');
    g.fillStyle = rad;
    g.fillRect(0, 0, 32, 32);
  })();
  let soltos = []; // pó parado no ar
  let nuvem = []; // pó que sai do pote
  const acaso = (a, b) => a + Math.random() * (b - a);
  function medir() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    const r = abertura.getBoundingClientRect();
    larg = r.width; alt = r.height;
    tela.width = Math.round(larg * dpr); tela.height = Math.round(alt * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const p = pote.getBoundingClientRect();
    origem = { x: p.left - r.left + p.width * 0.5, y: p.top - r.top + p.height * 0.08 };
    const quantos = mmCelular.matches ? 26 : 64;
    soltos = Array.from({ length: quantos }, () => ({
      x: acaso(0, larg), y: acaso(0, alt), r: acaso(1, 3.4), a: acaso(.08, .34),
      vy: acaso(-9, -3), fase: acaso(0, 6.28), amp: acaso(6, 18)
    }));
  }
  function soprar(n) {
    for (let i = 0; i < n; i++) {
      nuvem.push({
        x: origem.x + acaso(-22, 22), y: origem.y + acaso(-4, 4), vx: acaso(-26, 26), vy: acaso(-70, -24),
        r: acaso(2, 5), cresce: acaso(4, 10), vida: 0, dura: acaso(1.8, 3.2), a: acaso(.25, .55)
      });
    }
  }
  function desenhar(t, dt) {
    ctx.clearRect(0, 0, larg, alt);
    for (const p of soltos) {
      p.y += p.vy * dt;
      if (p.y < -10) { p.y = alt + 10; p.x = acaso(0, larg); }
      const x = p.x + Math.sin(t * 0.0004 + p.fase) * p.amp;
      ctx.globalAlpha = p.a;
      ctx.drawImage(grao, x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }
    for (const p of nuvem) {
      p.vida += dt;
      p.vy *= 1 - 0.9 * dt; p.vx *= 1 - 0.8 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const k = p.vida / p.dura;
      const r = p.r + p.cresce * k;
      ctx.globalAlpha = p.a * (1 - k) * Math.min(1, p.vida * 6);
      ctx.drawImage(grao, p.x - r, p.y - r, r * 2, r * 2);
    }
    nuvem = nuvem.filter((p) => p.vida < p.dura);
    ctx.globalAlpha = 1;
  }
  let laco = 0, antes = 0, proximoSopro = 0;
  function quadro(t) {
    const dt = Math.min(0.05, (t - (antes || t)) / 1000);
    antes = t;
    if (t > proximoSopro) { soprar(mmCelular.matches ? 10 : 18); proximoSopro = t + acaso(2400, 3600); }
    desenhar(t, dt);
    laco = requestAnimationFrame(quadro);
  }
  // Movimento desligado: um quadro só, com a nuvem já no ar sobre o pote.
  function quadroParado() {
    nuvem = [];
    soprar(16);
    nuvem.forEach((p) => { p.vida = p.dura * acaso(.15, .45); p.x += p.vx * 0.9; p.y += p.vy * 0.9; });
    desenhar(0, 0);
  }
  ligadas.set(abertura, (sim) => {
    if (sim && !laco) {
      antes = 0; laco = requestAnimationFrame(quadro);
      relogio = setInterval(() => { segundo++; mostrarTempo(); }, 1000);
    } else if (!sim && laco) {
      cancelAnimationFrame(laco); laco = 0;
      clearInterval(relogio);
    }
    if (!sim && mmReduz.matches) quadroParado();
  });
  medir();
  if (mmReduz.matches) quadroParado();
  let esperaMedir = 0;
  addEventListener('resize', () => {
    clearTimeout(esperaMedir);
    esperaMedir = setTimeout(() => { medir(); if (mmReduz.matches) quadroParado(); }, 150);
  });
  document.fonts && document.fonts.ready.then(() => { medir(); if (mmReduz.matches) quadroParado(); });

  /* ---------- Monte a sua semana: dias, hora do dia e tipo acendem a grade ---------- */
  const HORAS = [['6h', 'manha'], ['7h', 'manha'], ['9h', 'manha'], ['12h', 'almoco'], ['18h', 'noite'], ['19h', 'noite'], ['20h', 'noite']];
  const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  // Uma linha por horário, uma letra por dia (seg a sáb): F força, M mobilidade, C circuito, - sem turma.
  const GRADE = ['CFCFM-', 'FCMCFM', '-----F', 'MFCFC-', 'FMFCF-', 'CFCMC-', 'MCFF--'];
  const TIPOS = { F: 'Força', M: 'Mobilidade', C: 'Circuito' };
  const PERIODOS = { manha: 'manhã', almoco: 'almoço', noite: 'noite' };
  const VISTO = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2l2.3 2.3 4.7-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const corpo = $('[data-grade]');
  const celulas = [];
  corpo.innerHTML = HORAS.map(([hora, periodo], h) => '<tr><th scope="row">' + hora + '</th>' +
    [...GRADE[h]].map((letra, d) => {
      if (letra === '-') return '<td><span class="aula aula-vazia"><span aria-hidden="true">·</span><span class="so-leitor">sem turma</span></span></td>';
      return '<td><span class="aula" data-dia="' + d + '" data-periodo="' + periodo + '" data-tipo="' + letra + '">' +
        VISTO + '<span>' + TIPOS[letra] + '</span><span class="so-leitor" data-estado></span></span></td>';
    }).join('') + '</tr>').join('');
  $$('.aula[data-tipo]', corpo).forEach((el) => celulas.push(el));

  const cabecasDias = $$('.tabela thead th').slice(1);
  const escolha = { dias: new Set(), periodos: new Set(), tipos: new Set() };
  $$('[data-grupo]').forEach((grupo) => {
    const chave = grupo.dataset.grupo;
    $$('button', grupo).forEach((b) => {
      if (b.getAttribute('aria-pressed') === 'true') escolha[chave].add(b.dataset.valor);
      b.addEventListener('click', () => {
        const sim = b.getAttribute('aria-pressed') !== 'true';
        b.setAttribute('aria-pressed', String(sim));
        escolha[chave][sim ? 'add' : 'delete'](b.dataset.valor);
        acender();
      });
    });
  });

  const total = $('[data-total]');
  const totalRotulo = $('[data-total-rotulo]');
  const resumo = $('[data-resumo]');
  const juntar = (itens) => itens.length < 2 ? itens.join('') : itens.slice(0, -1).join(', ') + ' e ' + itens[itens.length - 1];
  let primeira = true;
  function acender() {
    let n = 0;
    celulas.forEach((el) => {
      const noDia = escolha.dias.has(el.dataset.dia) && escolha.periodos.has(el.dataset.periodo);
      const acesa = noDia && escolha.tipos.has(el.dataset.tipo);
      const estava = el.classList.contains('acesa');
      el.classList.toggle('no-dia', noDia && !acesa);
      el.classList.toggle('acesa', acesa);
      $('[data-estado]', el).textContent = acesa ? ', encaixa na sua semana' : '';
      if (acesa) {
        el.style.setProperty('--i', n);
        n++;
        if (!estava && !primeira) { el.classList.remove('acendeu'); void el.offsetWidth; el.classList.add('acendeu'); }
      }
    });
    if (String(n) !== total.textContent) { total.classList.remove('mudou'); void total.offsetWidth; total.classList.add('mudou'); }
    total.textContent = n;
    totalRotulo.textContent = n === 0 ? 'turmas nesse encaixe' : n === 1 ? 'turma encaixa na sua semana' : 'turmas encaixam na sua semana';
    cabecasDias.forEach((th, i) => th.classList.toggle('escolhido', escolha.dias.has(String(i))));
    const dias = DIAS.filter((_, i) => escolha.dias.has(String(i)));
    const periodos = Object.keys(PERIODOS).filter((p) => escolha.periodos.has(p)).map((p) => PERIODOS[p]);
    if (n === 0) {
      resumo.textContent = !dias.length ? 'Marque pelo menos um dia.' : !periodos.length ? 'Marque uma hora do dia.' : !escolha.tipos.size ? 'Marque um tipo de aula.' : 'Tente outro dia ou outra hora do dia.';
    } else {
      const texto = juntar(dias) + ' · ' + juntar(periodos);
      resumo.textContent = texto.charAt(0).toUpperCase() + texto.slice(1);
    }
    primeira = false;
  }
  acender();

  /* ---------- Agendar fixo no celular: aparece depois da abertura e some no fechamento ---------- */
  const fixo = $('.fixo');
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
