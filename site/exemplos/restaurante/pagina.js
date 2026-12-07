(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const mmReduz = matchMedia('(prefers-reduced-motion: reduce)');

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
      // Esvazia antes para o leitor de tela repetir o aviso a cada clique.
      fala.textContent = '';
      setTimeout(() => { fala.textContent = aviso.textContent; }, 60);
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

  /* ---------- Movimento contínuo: para fora da tela e com a aba escondida ---------- */
  const olho = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => e.target.classList.toggle('parado', !e.isIntersecting));
  });
  $$('[data-anima]').forEach((el) => olho.observe(el));
  const aba = () => document.documentElement.classList.toggle('aba-oculta', document.hidden);
  document.addEventListener('visibilitychange', aba);
  aba();

  /* ---------- Monte o seu prato ---------- */
  const MASSAS = {
    espaguete: { nome: 'Espaguete', texto: 'Fio fino, cortado na máquina quando o pedido chega.', tempo: 3 },
    fettuccine: { nome: 'Fettuccine', texto: 'Fita larga, aberta no rolo e cortada à faca.', tempo: 3 },
    penne: { nome: 'Penne', texto: 'Tubo cortado na diagonal, que guarda o molho por dentro.', tempo: 5 },
    ravioli: { nome: 'Ravióli', texto: 'Recheado de ricota e limão, fechado à mão.', tempo: 4 },
  };
  const MOLHOS = {
    pomodoro: { nome: 'ao pomodoro', texto: 'Tomate cozido devagar desde cedo, manjericão e azeite.', claro: '#F2B577', escuro: '#B4532C' },
    pesto: { nome: 'ao pesto', texto: 'Manjericão, castanha, queijo e azeite, batidos no pilão.', claro: '#DCD47E', escuro: '#6E7B2A' },
    manteiga: { nome: 'na manteiga e sálvia', texto: 'Manteiga dourada na frigideira, folhas de sálvia e pimenta-do-reino.', claro: '#F6DA90', escuro: '#BB8532' },
  };
  const C = 260; // centro do prato
  const f = (n) => Math.round(n * 10) / 10;
  let semente = 1;
  const rnd = () => { semente = (semente * 16807) % 2147483647; return (semente - 1) / 2147483646; };
  const entre = (a, b) => a + rnd() * (b - a);
  const polar = (r, a) => [C + r * Math.cos(a), C + r * Math.sin(a)];

  function mancha(cx, cy, R, ondas, cor, extra = '') {
    const fase = rnd() * 6.28, pts = [];
    for (let k = 0; k < 24; k++) {
      const a = k / 24 * 6.283;
      const r = R * (1 + 0.08 * Math.sin(ondas * a + fase) + 0.05 * Math.sin((ondas + 4) * a));
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    // Curva pelos pontos médios: a borda sai redonda, sem quina.
    const meio = (i) => { const p = pts[i % 24], q = pts[(i + 1) % 24]; return f((p[0] + q[0]) / 2) + ' ' + f((p[1] + q[1]) / 2); };
    let d = 'M' + meio(23);
    pts.forEach((p, i) => { d += 'Q' + f(p[0]) + ' ' + f(p[1]) + ' ' + meio(i); });
    return `<path d="${d}Z" fill="${cor}"${extra}/>`;
  }

  function fios(m, n, rMin, rMax, larg) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const r0 = entre(rMin, rMax), a0 = rnd() * 6.283, giro = entre(2.2, 4.6) * (rnd() < 0.5 ? -1 : 1);
      const amp = entre(3, 9), k = 2 + Math.floor(rnd() * 3), fase = rnd() * 6.28, pts = [];
      for (let p = 0; p <= 46; p++) {
        const a = a0 + giro * p / 46;
        const r = r0 + amp * Math.sin(k * a + fase) + (p / 46) * entre(-2, 2);
        pts.push(polar(r, a).map(f).join(' '));
      }
      const d = 'M' + pts.join('L');
      s += `<path d="${d}" stroke="${m.escuro}" stroke-width="${larg + 3}"/><path d="${d}" stroke="${m.claro}" stroke-width="${larg}"/>`;
      if (i % 3 === 0) s += `<path d="${d}" stroke="#FFF6DC" stroke-opacity=".55" stroke-width="${Math.max(1, larg / 4)}" stroke-dasharray="18 40"/>`;
    }
    return `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${s}</g>`;
  }

  const MONTA = {
    espaguete: (m) => fios(m, 36, 12, 100, 4.4),
    fettuccine: (m) => fios(m, 15, 22, 96, 12),
    penne(m) {
      const pecas = [];
      for (let i = 0; i < 32; i++) {
        const [x, y] = polar(Math.sqrt(rnd()) * 96, rnd() * 6.283);
        pecas.push({ x, y, a: entre(0, 360), e: entre(0.9, 1.12) });
      }
      pecas.sort((p, q) => p.y - q.y);
      return pecas.map(({ x, y, a, e }) =>
        `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)}) scale(${f(e)})">` +
        `<path d="M-22 -8L18 -8L25 8L-15 8Z" fill="${m.claro}" stroke="${m.escuro}" stroke-width="2" stroke-linejoin="round"/>` +
        `<path d="M-17 -3.5H19M-16 0H21M-15 3.5H22" stroke="${m.escuro}" stroke-opacity=".45" stroke-width="1.1"/>` +
        `<ellipse cx="21.5" cy="0" rx="2.6" ry="7.4" transform="rotate(-24 21.5 0)" fill="${m.escuro}" opacity=".8"/></g>`
      ).join('');
    },
    ravioli(m) {
      const pos = [[0, 0]];
      for (let i = 0; i < 6; i++) pos.push(polar(66, i / 6 * 6.283 + 0.3).map((v) => v - C));
      return pos.map(([x, y]) => {
        const a = entre(-22, 22);
        return `<g transform="translate(${f(C + x)} ${f(C + y)}) rotate(${f(a)})">` +
          `<rect x="-26" y="-24" width="54" height="54" rx="6" fill="#000" opacity=".14"/>` +
          `<rect x="-28" y="-28" width="56" height="56" rx="6" fill="${m.claro}" stroke="${m.escuro}" stroke-width="1.6"/>` +
          `<rect x="-24" y="-24" width="48" height="48" rx="4" fill="none" stroke="${m.escuro}" stroke-opacity=".6" stroke-width="2.2" stroke-dasharray="1.6 3.2"/>` +
          `<rect x="-16" y="-16" width="32" height="32" rx="13" fill="#FFF3D2" opacity=".55"/>` +
          `<path d="M-10 -9Q-4 -14 6 -12" stroke="#FFFFFF" stroke-opacity=".7" stroke-width="3" stroke-linecap="round" fill="none"/></g>`;
      }).join('');
    },
  };

  const folha = (x, y, a, e, cor, veia) =>
    `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)}) scale(${f(e)})"><path d="M0 0C9 -13 30 -13 40 0C30 13 9 13 0 0Z" fill="${cor}"/><path d="M3 0Q20 -2 37 0" stroke="${veia}" stroke-width="1.4" fill="none"/></g>`;
  const salvia = (x, y, a) =>
    `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"><path d="M0 0C12 -9 40 -9 56 0C40 9 12 9 0 0Z" fill="#7C8C5A" stroke="#5C5326" stroke-width="1.6"/><path d="M4 0H50M16 0l6 -5M28 0l6 -5M16 0l6 5M28 0l6 5" stroke="#A7B585" stroke-width="1.1" fill="none"/></g>`;
  function queijo(n) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const [x, y] = polar(Math.sqrt(rnd()) * 90, rnd() * 6.283), a = rnd() * 180;
      s += `<path transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})" d="M-4 -2L4 -3L5 2L-3 3Z" fill="#F8EDCB" stroke="#E0C98E" stroke-width=".6"/>`;
    }
    return s;
  }
  function pontos(n, rMax, rMin, rMx, cor) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const [x, y] = polar(Math.sqrt(rnd()) * rMax, rnd() * 6.283);
      s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(entre(rMin, rMx))}" fill="${cor}"/>`;
    }
    return s;
  }

  const MOLHO = {
    pomodoro: {
      baixo: () => mancha(C, C, 106, 5, '#A82A15', ' opacity=".92"'),
      cima() {
        let s = '';
        for (let i = 0; i < 7; i++) {
          const [x, y] = polar(Math.sqrt(rnd()) * 66, rnd() * 6.283), r = entre(13, 24);
          s += mancha(x, y, r, 4, '#C23A22') + `<ellipse cx="${f(x - r * 0.3)}" cy="${f(y - r * 0.35)}" rx="${f(r * 0.38)}" ry="${f(r * 0.2)}" fill="#F58C6E" opacity=".7"/>`;
        }
        s += pontos(14, 80, 1.6, 3.2, '#8A2210');
        s += queijo(12);
        s += folha(C - 6, C - 14, -40, 1.1, '#3E7A2A', '#2A5A1A') + folha(C + 4, C - 10, 30, 0.95, '#4C8F33', '#2F6A1F') + folha(C - 70, C + 46, 160, 0.8, '#3E7A2A', '#2A5A1A');
        return s;
      },
    },
    pesto: {
      baixo: () => mancha(C, C, 104, 6, '#557A22', ' opacity=".9"'),
      cima() {
        let s = '';
        for (let i = 0; i < 8; i++) {
          const [x, y] = polar(Math.sqrt(rnd()) * 72, rnd() * 6.283);
          s += mancha(x, y, entre(9, 17), 5, '#6E9B2F');
        }
        s += pontos(36, 88, 1, 2.4, '#34501A');
        for (let i = 0; i < 8; i++) {
          const [x, y] = polar(Math.sqrt(rnd()) * 80, rnd() * 6.283);
          s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="6" ry="3.4" transform="rotate(${f(rnd() * 180)} ${f(x)} ${f(y)})" fill="#F3E2B6" stroke="#C9A86A" stroke-width="1"/>`;
        }
        s += queijo(10);
        s += folha(C - 8, C - 6, -60, 1, '#3E7A2A', '#2A5A1A') + folha(C + 2, C - 4, 10, 0.85, '#4C8F33', '#2F6A1F');
        return s;
      },
    },
    manteiga: {
      baixo: () => mancha(C, C, 110, 5, '#E2B04A', ' opacity=".5"'),
      cima() {
        let s = '';
        for (let i = 0; i < 9; i++) {
          const [x, y] = polar(Math.sqrt(rnd()) * 80, rnd() * 6.283);
          s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(entre(5, 11))}" ry="${f(entre(2, 4))}" transform="rotate(${f(rnd() * 180)} ${f(x)} ${f(y)})" fill="#FFFFFF" opacity=".42"/>`;
        }
        s += pontos(30, 90, 0.9, 1.6, '#2A1E15');
        s += queijo(9);
        s += salvia(C - 30, C - 18, -24) + salvia(C + 8, C + 2, 38) + salvia(C - 46, C + 38, 196) + salvia(C + 44, C - 52, 110) + salvia(C + 30, C + 60, 250);
        return s;
      },
    },
  };

  const comida = $('[data-prato-comida]');
  const desc = $('[data-prato-desc]');
  const resultado = $('.resultado');
  const nome = $('[data-prato-nome]');
  const texto = $('[data-prato-texto]');
  const tempo = $('[data-prato-tempo]');
  const CHAVES_MASSA = Object.keys(MASSAS), CHAVES_MOLHO = Object.keys(MOLHOS);

  function servir(animar) {
    const massa = $('input[name="massa"]:checked').value;
    const molho = $('input[name="molho"]:checked').value;
    const m = MOLHOS[molho];
    // Mesma combinação, mesmo desenho.
    semente = 1 + CHAVES_MASSA.indexOf(massa) * 31 + CHAVES_MOLHO.indexOf(molho) * 7;
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 'camada');
    g.innerHTML = MOLHO[molho].baixo() + MONTA[massa](m) + MOLHO[molho].cima();
    $$('.camada', comida).forEach((velha) => {
      if (!animar || mmReduz.matches) { velha.remove(); return; }
      velha.classList.add('sai');
      setTimeout(() => velha.remove(), 300);
    });
    if (animar && !mmReduz.matches) g.classList.add('entra');
    comida.appendChild(g);

    const prato = MASSAS[massa].nome + ' ' + m.nome;
    nome.textContent = prato;
    texto.textContent = MASSAS[massa].texto + ' ' + m.texto;
    tempo.textContent = 'Cozinha em ' + MASSAS[massa].tempo + ' minutos';
    desc.textContent = 'Prato visto de cima, com ' + prato.toLowerCase() + '.';
    if (animar) { resultado.classList.remove('troca'); void resultado.offsetWidth; resultado.classList.add('troca'); }
  }
  $$('.escolha input').forEach((el) => el.addEventListener('change', () => servir(true)));
  servir(false);

  /* ---------- Reserva fixa no celular: aparece depois da abertura e some no fechamento ---------- */
  const fixo = $('.fixo');
  const acoes = $('.abertura-acoes');
  const fecho = $('#reservar');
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
