(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const mmReduz = matchMedia('(prefers-reduced-motion: reduce)');
  const limita = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const suave = (t) => t * t * (3 - 2 * t);
  const SVG = 'http://www.w3.org/2000/svg';

  /* ---------- Botões: página de exemplo, cada um avisa o que abriria ---------- */
  const fala = $('#fala');
  function falar(texto) {
    // Esvazia antes para o leitor de tela repetir o aviso a cada clique.
    fala.textContent = '';
    setTimeout(() => { fala.textContent = texto; }, 60);
  }
  $$('[data-aviso]').forEach((botao) => {
    let espera = 0;
    botao.addEventListener('click', () => {
      botao.classList.add('avisando');
      falar($('.botao-aviso', botao).textContent);
      clearTimeout(espera);
      espera = setTimeout(() => botao.classList.remove('avisando'), 4000);
    });
  });
  // O reflexo de dentro do botão segue o mouse.
  $$('.botao').forEach((botao) => {
    botao.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = botao.getBoundingClientRect();
      botao.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      botao.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- Abertura: as janelas do prédio acendem uma a uma ---------- */
  const luzes = $('[data-luzes]');
  // Sorteio com semente fixa: as mesmas janelas acendem a cada visita.
  let semente = 7;
  const sorteio = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  const acesas = [];
  for (let andar = 0; andar < 16; andar++) {
    for (let vao = 0; vao < 5; vao++) {
      if (sorteio() > 0.4) continue;
      const r = document.createElementNS(SVG, 'rect');
      r.setAttribute('x', 96 + vao * 44 + 2);
      r.setAttribute('y', 132 + andar * 34);
      r.setAttribute('width', 42);
      r.setAttribute('height', 30);
      r.style.setProperty('--o', (0.4 + sorteio() * 0.45).toFixed(2));
      luzes.appendChild(r);
      acesas.push(r);
    }
  }
  if (mmReduz.matches) acesas.forEach((r) => r.classList.add('acesa'));
  else acesas.forEach((r) => setTimeout(() => r.classList.add('acesa'), 500 + sorteio() * 2600));

  /* ---------- Apartamentos: abas e cômodos que se destacam ---------- */
  const abas = $$('[role="tab"]');
  function escolherAba(aba, focar) {
    abas.forEach((a) => {
      const sim = a === aba;
      a.setAttribute('aria-selected', sim);
      a.tabIndex = sim ? 0 : -1;
      $('#' + a.getAttribute('aria-controls')).hidden = !sim;
    });
    if (focar) aba.focus();
  }
  abas.forEach((aba, i) => {
    aba.addEventListener('click', () => escolherAba(aba));
    aba.addEventListener('keydown', (e) => {
      const passo = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!passo) return;
      e.preventDefault();
      escolherAba(abas[(i + passo + abas.length) % abas.length], true);
    });
  });
  $$('.planta').forEach((planta) => {
    let atual = '';
    const destacar = (nome) => {
      if (nome === atual) return;
      atual = nome;
      $$('[data-comodo]', planta).forEach((el) => el.classList.toggle('ativo', !!nome && el.dataset.comodo === nome));
    };
    planta.addEventListener('pointerover', (e) => {
      const alvo = e.target.closest('[data-comodo]');
      destacar(alvo && alvo.dataset.comodo !== 'corredor' ? alvo.dataset.comodo : '');
    });
    planta.addEventListener('pointerleave', () => destacar(''));
  });

  /* ---------- A vista de cada andar ---------- */
  const vista = $('[data-vista]');
  const camadas = $$('[data-camada]', vista).map((el) => ({ el, f: +el.dataset.fator, b: +(el.dataset.base || 0) }));
  const paradas = $$('[data-ceu]', vista);
  const sol = $('[data-sol]', vista);
  const solBrilho = $('[data-sol-brilho]', vista);
  const nuvens = $('[data-nuvens]', vista);
  const cidadeAcesa = $('[data-acesas]', vista);
  const faixa = $('[data-andar-faixa]', vista);
  const seta = $('[data-andar-seta]', vista);
  const fachada = $('[data-fachada]', vista);
  const barra = $('[data-andar]', vista);
  const placa = $('[data-andar-nome]', vista);
  const titulo = $('[data-vista-titulo]', vista);
  const desc = $('[data-vista-desc]', vista);

  // Quadras vistas de cima: três fileiras de prédios baixos, mais miúdas quanto mais longe.
  const quadras = $('[data-quadras]', vista);
  [[300, 8, 16, '#7E6F8F', '#958499'], [336, 12, 26, '#8D7A90', '#A7929C'], [392, 18, 40, '#9A8489', '#BCA39C']].forEach(([base, lado, alto, cor, teto], fila) => {
    let x = -10 + fila * 7;
    while (x < 810) {
      const w = lado + sorteio() * lado * 1.6;
      const hh = alto * (0.5 + sorteio() * 0.7);
      if (sorteio() < 0.22) {
        const c = document.createElementNS(SVG, 'circle');
        c.setAttribute('cx', x + w / 2); c.setAttribute('cy', base - lado * 0.4); c.setAttribute('r', lado * 0.75);
        c.setAttribute('fill', '#6F8064');
        quadras.appendChild(c);
      } else {
        const corpo = document.createElementNS(SVG, 'rect');
        corpo.setAttribute('x', x.toFixed(1)); corpo.setAttribute('y', (base - hh).toFixed(1));
        corpo.setAttribute('width', w.toFixed(1)); corpo.setAttribute('height', (hh + 60).toFixed(1)); corpo.setAttribute('fill', cor);
        const topo = document.createElementNS(SVG, 'rect');
        topo.setAttribute('x', x.toFixed(1)); topo.setAttribute('y', (base - hh - lado * 0.3).toFixed(1));
        topo.setAttribute('width', w.toFixed(1)); topo.setAttribute('height', (lado * 0.3).toFixed(1)); topo.setAttribute('fill', teto);
        quadras.append(corpo, topo);
      }
      x += w + 2 + sorteio() * lado * 0.6;
    }
  });

  const ULTIMO = 17;
  const nomeDoAndar = (n) => (n === ULTIMO ? 'Último andar' : n + 'º andar');
  const TRECHOS = [
    { ate: 3, t: 'Na altura das copas', d: 'Do 1º ao 3º andar, a janela fica entre as copas das árvores da calçada: verde na frente e sombra na varanda à tarde.' },
    { ate: 7, t: 'Por cima das árvores', d: 'Do 4º ao 7º, aparecem os telhados das casas e o verde do parque, a duas quadras.' },
    { ate: 12, t: 'A cidade se abre', d: 'Do 8º ao 12º, os telhados ficam lá embaixo e a vista vai até os morros.' },
    { ate: 16, t: 'O horizonte inteiro', d: 'Do 13º ao 16º, o céu toma a janela. No fim da tarde, o arrebol: o vermelho do céu que dá nome ao prédio.' },
    { ate: 17, t: 'A piscina no último andar', d: 'O último andar é de todos os moradores: piscina, deck e a mesma vista do 16º.' }
  ];
  // Céu de dia nos andares baixos; no alto, o fim da tarde.
  const DIA = [[0x8F, 0xB4, 0xD3], [0xBF, 0xD3, 0xDF], [0xEE, 0xE3, 0xCF]];
  const TARDE = [[0x2C, 0x33, 0x61], [0x9B, 0x5C, 0x7A], [0xF3, 0xA6, 0x6F]];
  const mistura = (a, b, t) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',') + ')';

  let pos = 1, alvo = 1, trechoAtual = -1, andarAtual = 0;
  function desenhar() {
    const h = (pos - 1) / (ULTIMO - 1);
    camadas.forEach(({ el, f, b }) => el.setAttribute('transform', 'translate(0 ' + (b + f * h).toFixed(1) + ')'));
    const t = suave(limita((h - 0.1) / 0.9));
    paradas.forEach((p, i) => p.setAttribute('stop-color', mistura(DIA[i], TARDE[i], t)));
    sol.setAttribute('opacity', (0.45 + 0.55 * t).toFixed(2));
    solBrilho.setAttribute('opacity', (0.3 + 0.7 * t).toFixed(2));
    nuvens.setAttribute('opacity', (0.45 - 0.1 * t).toFixed(2));
    nuvens.setAttribute('fill', mistura([255, 255, 255], [0xF7, 0xB4, 0x9A], t));
    cidadeAcesa.setAttribute('opacity', limita((h - 0.45) * 2.2).toFixed(2));
    const y = 550 - pos * 30;
    faixa.setAttribute('y', y.toFixed(1));
    seta.setAttribute('transform', 'translate(0 ' + (y - 250).toFixed(1) + ')');

    const n = Math.round(pos);
    if (n !== andarAtual) {
      andarAtual = n;
      placa.textContent = nomeDoAndar(n);
    }
    const k = TRECHOS.findIndex((tr) => n <= tr.ate);
    if (k !== trechoAtual) {
      trechoAtual = k;
      titulo.textContent = TRECHOS[k].t;
      desc.textContent = TRECHOS[k].d;
    }
  }

  function marcarBarra(n) {
    barra.value = n;
    barra.setAttribute('aria-valuetext', nomeDoAndar(n));
  }

  let rodando = false, ultimo = 0, passeio = null;
  function passo(agora) {
    const dt = Math.min(0.05, (agora - (ultimo || agora)) / 1000);
    ultimo = agora;
    if (passeio) {
      // A primeira subida é um passeio de elevador: devagar e com hora para acabar.
      const p = limita((agora - passeio.inicio) / passeio.duracao);
      alvo = passeio.de + (passeio.ate - passeio.de) * suave(p);
      pos = alvo;
      if (p >= 1) passeio = null;
    } else {
      pos += (alvo - pos) * (1 - Math.pow(0.0004, dt));
      if (Math.abs(alvo - pos) < 0.002) pos = alvo;
    }
    marcarBarra(Math.round(pos));
    desenhar();
    if (passeio || pos !== alvo) requestAnimationFrame(passo);
    else rodando = false;
  }
  function irPara(valor) {
    passeio = null;
    alvo = limita(valor, 1, ULTIMO);
    if (mmReduz.matches) { pos = alvo; marcarBarra(Math.round(pos)); desenhar(); return; }
    if (!rodando) { rodando = true; ultimo = 0; requestAnimationFrame(passo); }
  }

  let mexeu = false;
  barra.addEventListener('input', () => { mexeu = true; irPara(+barra.value); });
  const andarNoPonteiro = (e) => {
    const r = fachada.getBoundingClientRect();
    const y = ((e.clientY - r.top) / r.height) * 620;
    return (565 - y) / 30;
  };
  fachada.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    mexeu = true;
    irPara(andarNoPonteiro(e));
  });
  fachada.addEventListener('pointerdown', (e) => { mexeu = true; irPara(Math.round(andarNoPonteiro(e))); });
  // Ao soltar o mouse, a vista assenta no andar inteiro mais perto.
  fachada.addEventListener('pointerleave', () => irPara(Math.round(alvo)));

  if (mmReduz.matches) {
    pos = alvo = 11;
    marcarBarra(11);
    desenhar();
  } else {
    desenhar();
    // Na primeira vez que a janela aparece, o elevador sobe sozinho até o 11º.
    const olho = new IntersectionObserver((entradas) => {
      if (!entradas[0].isIntersecting) return;
      olho.disconnect();
      if (mexeu || mmReduz.matches) return;
      passeio = { de: pos, ate: 11, inicio: performance.now(), duracao: 2800 };
      if (!rodando) { rodando = true; ultimo = 0; requestAnimationFrame(passo); }
    }, { threshold: 0.6 });
    olho.observe($('.janela', vista));
  }

  /* ---------- O prédio: o grupo e a parte do corte se acendem juntos ---------- */
  const predio = $('[data-predio]');
  const zonas = $$('[data-zona]', predio).filter((el) => el.classList.contains('zona'));
  const grupos = $$('[data-zona-alvo]', predio);
  function acender(nome) {
    if (nome) predio.dataset.zona = nome; else delete predio.dataset.zona;
    zonas.forEach((z) => z.classList.toggle('ativa', z.dataset.zona === nome));
    grupos.forEach((g) => g.classList.toggle('ativo', g.dataset.zonaAlvo === nome));
  }
  predio.addEventListener('pointerover', (e) => {
    const grupo = e.target.closest('[data-zona-alvo]');
    const zona = e.target.closest('.zona');
    if (grupo) acender(grupo.dataset.zonaAlvo);
    else if (zona) acender(zona.dataset.zona);
  });
  predio.addEventListener('pointerleave', () => acender(''));

  /* ---------- Formulário de interesse: confere os campos e não envia nada ---------- */
  const form = $('[data-formulario]');
  const aviso = $('[data-form-aviso]', form);
  const nome = $('#f-nome');
  const whats = $('#f-whats');
  const quartos = $$('input[name="quartos"]', form);
  const erro = (id, texto) => { $('#' + id).textContent = texto; };

  // Formata enquanto digita: (00) 00000-0000.
  whats.addEventListener('input', () => {
    const d = whats.value.replace(/\D/g, '').slice(0, 11);
    let v = d;
    if (d.length > 2) v = '(' + d.slice(0, 2) + ') ' + d.slice(2);
    if (d.length > 7) v = '(' + d.slice(0, 2) + ') ' + d.slice(2, d.length - 4) + '-' + d.slice(-4);
    whats.value = v;
  });
  [nome, whats].forEach((campo) => campo.addEventListener('input', () => {
    campo.removeAttribute('aria-invalid');
    erro(campo.getAttribute('aria-describedby'), '');
  }));
  quartos.forEach((q) => q.addEventListener('change', () => erro('f-quartos-erro', '')));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    aviso.textContent = '';
    const problemas = [];
    if (nome.value.trim().length < 2) {
      nome.setAttribute('aria-invalid', 'true');
      erro('f-nome-erro', 'Escreva o seu nome.');
      problemas.push(nome);
    }
    const digitos = whats.value.replace(/\D/g, '').length;
    if (digitos < 10 || digitos > 11) {
      whats.setAttribute('aria-invalid', 'true');
      erro('f-whats-erro', 'Escreva o WhatsApp com DDD, como (00) 00000-0000.');
      problemas.push(whats);
    }
    if (!quartos.some((q) => q.checked)) {
      erro('f-quartos-erro', 'Escolha uma das opções.');
      problemas.push(quartos[0]);
    }
    if (problemas.length) { problemas[0].focus(); return; }
    setTimeout(() => { aviso.textContent = 'Exemplo: aqui o seu contato iria para o corretor'; }, 60);
  });

  /* ---------- Agendar fixo no celular: aparece depois da abertura e some na chamada final ---------- */
  const fixo = $('.fixo');
  const acoes = $('.abertura-acoes');
  const chamada = $('#interesse');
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
