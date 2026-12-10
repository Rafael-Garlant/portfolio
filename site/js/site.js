/* O CONFIG (número, perfil, mensagem, Umami e Web3Forms) fica em js/config.js, carregado antes deste. */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
  const mmReduz = matchMedia('(prefers-reduced-motion: reduce)');
  let reduz = mmReduz.matches;

  /* ---------- Dados estruturados para o Google (JSON-LD) ---------- */
  // Montados do CONFIG e do cabeçalho para não repetir o contato nem o texto. Person, e não ProfessionalService: este pede endereço, que não há.
  (() => {
    const dados = {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: 'Rafael Garlant',
      url: $('link[rel="canonical"]').href,
      description: $('meta[name="description"]').content,
      sameAs: ['https://www.instagram.com/' + CONFIG.INSTAGRAM + '/'],
      makesOffer: ['Landing pages', 'Sites com mais páginas', 'Identidade visual'].map((nome) => ({
        '@type': 'Offer', itemOffered: { '@type': 'Service', name: nome }
      }))
    };
    if (/^\d+$/.test(CONFIG.WHATSAPP)) dados.telephone = '+' + CONFIG.WHATSAPP;
    const s = document.createElement('script');
    s.type = 'application/ld+json';
    s.textContent = JSON.stringify(dados);
    document.head.append(s);
  })();

  /* ---------- Medição de visitas e cliques (Umami, sem cookie) ---------- */
  // Os cliques medidos são os elementos com data-umami-event no HTML.
  if (CONFIG.UMAMI) {
    const s = document.createElement('script');
    s.defer = true;
    s.src = 'https://cloud.umami.is/script.js';
    s.dataset.websiteId = CONFIG.UMAMI;
    document.head.append(s);
  }
  const registrar = (evento) => { if (window.umami) window.umami.track(evento); };

  /* ---------- Topo e menu do celular ---------- */
  const topo = $('#topo');
  const menuBotao = $('.menu-botao');
  const menuRotulo = $('.menu-rotulo');
  function menu(abrir, devolverFoco) {
    topo.classList.toggle('aberto', abrir);
    menuBotao.setAttribute('aria-expanded', abrir ? 'true' : 'false');
    menuRotulo.textContent = abrir ? 'Fechar' : 'Menu';
    if (!abrir && devolverFoco) menuBotao.focus();
  }
  menuBotao.addEventListener('click', () => menu(!topo.classList.contains('aberto')));
  $$('#nav a').forEach((a) => a.addEventListener('click', () => menu(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && topo.classList.contains('aberto')) menu(false, true);
  });
  matchMedia('(min-width: 761px)').addEventListener('change', (e) => { if (e.matches) menu(false); });

  /* ---------- Globo de partículas da abertura ---------- */
  const abertura = $('.abertura');
  const globo = (() => {
    const canvas = $('.globo');
    const ctx = canvas.getContext('2d');
    const brilho = $('.brilho');
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 48;
    const sctx = sprite.getContext('2d');
    const g = sctx.createRadialGradient(24, 24, 0, 24, 24, 24);
    g.addColorStop(0, 'rgba(226,234,241,1)');
    g.addColorStop(0.28, 'rgba(226,234,241,.85)');
    g.addColorStop(1, 'rgba(226,234,241,0)');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 48, 48);

    // Aparelho fraco ou celular começa na versão leve; se os quadros caírem durante o uso, desce mais um nível.
    const fraco = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
    const toque = matchMedia('(pointer: coarse)').matches;
    // No toque o globo gira a 30 quadros por segundo: a velocidade vem do relógio, então o olho não vê a diferença e a bateria agradece.
    const passoMin = toque ? 29 : 0;
    let nivel = fraco || toque || innerWidth < 760 ? 'leve' : 'cheio';

    let W = 0, H = 0, R = 0, cx = 0, cy = 0, dpr = 1;
    let pts = [], anel = [];
    let giro = 0.6, inclX = 0, inclY = 0, alvoX = 0, alvoY = 0;
    let rodando = false, ultimo = 0, quadro = 0, visivel = true;
    let contagem = 0, inicioContagem = 0;
    const ponteiro = { x: 0, y: 0, dentro: false };
    const brilhoPos = { x: 0, y: 0 };

    function gerar() {
      const area = W * H;
      const n = nivel === 'cheio' ? limitar(Math.round(area / 620), 400, 1400) : toque ? limitar(Math.round(area / 950), 300, 480) : limitar(Math.round(area / 800), 320, 600);
      const ouro = Math.PI * (3 - Math.sqrt(5));
      pts = new Array(n);
      for (let i = 0; i < n; i++) {
        const y = 1 - ((i + 0.5) / n) * 2;
        const r = Math.sqrt(1 - y * y);
        const t = i * ouro;
        const k = 1 + (Math.random() - 0.5) * 0.05;
        pts[i] = { x: Math.cos(t) * r * k, y: y * k, z: Math.sin(t) * r * k, s: 0.7 + Math.random() * 0.6 };
      }
      const m = nivel === 'cheio' ? Math.round(n * 0.16) : 0;
      anel = new Array(m);
      for (let i = 0; i < m; i++) {
        anel[i] = { a: Math.random() * Math.PI * 2, d: 1.42 + Math.pow(Math.random(), 1.6) * 0.42, h: (Math.random() - 0.5) * 0.05, s: 0.5 + Math.random() * 0.6 };
      }
    }

    function medir() {
      W = abertura.clientWidth; H = abertura.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, nivel === 'cheio' ? 2 : 1.5);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (W <= 760) { R = Math.min(W * 0.38, 200); cx = W * 0.6; cy = Math.min(H * 0.27, 240); }
      else { R = Math.min(H * 0.36, W * 0.24); cx = W * 0.72; cy = H * 0.5; }
      gerar();
    }

    function desenhar(t) {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      const D = 3.2;
      const ay = giro + inclY, ax = -0.28 + inclX;
      const cY = Math.cos(ay), sY = Math.sin(ay), cX = Math.cos(ax), sX = Math.sin(ax);
      const base = Math.max(W <= 760 ? 2.3 : 1.9, R / 70);
      const resp = rodando ? Math.sin(t * 0.0006) * 0.012 : 0;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const x1 = p.x * cY - p.z * sY;
        const z1 = p.x * sY + p.z * cY;
        const y2 = p.y * cX - z1 * sX;
        const z2 = p.y * sX + z1 * cX;
        const esc = (D / (D - z2)) * (1 + resp);
        const prof = (z2 + 1) * 0.5;
        const tam = base * p.s * (0.55 + prof * 1.05) * esc;
        ctx.globalAlpha = 0.1 + Math.pow(prof, 1.7) * 0.85;
        ctx.drawImage(sprite, cx + x1 * R * esc - tam / 2, cy + y2 * R * esc - tam / 2, tam, tam);
      }
      // Anel em outro plano, girando ao contrário, para dar profundidade.
      const ga = -giro * 1.7, iA = 1.18 + inclX * 0.6;
      const cA = Math.cos(iA), sA = Math.sin(iA), cG = Math.cos(inclY), sG = Math.sin(inclY);
      for (let i = 0; i < anel.length; i++) {
        const q = anel[i];
        const a = q.a + ga;
        const x = Math.cos(a) * q.d, z = Math.sin(a) * q.d, y = q.h;
        const y2 = y * cA - z * sA;
        let z2 = y * sA + z * cA;
        const x2 = x * cG - z2 * sG;
        z2 = x * sG + z2 * cG;
        const esc = D / (D - z2 * 0.8);
        const prof = limitar((z2 + 1.9) / 3.8, 0, 1);
        const tam = base * q.s * (0.5 + prof) * esc;
        ctx.globalAlpha = 0.06 + prof * 0.5;
        ctx.drawImage(sprite, cx + x2 * R * esc - tam / 2, cy + y2 * R * esc - tam / 2, tam, tam);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    function conferirQuadros(t) {
      if (!inicioContagem) { inicioContagem = t + 800; contagem = 0; return; }
      if (t < inicioContagem) return;
      contagem++;
      if (t - inicioContagem < 2000) return;
      const fps = (contagem * 1000) / (t - inicioContagem);
      inicioContagem = t; contagem = 0;
      if (nivel === 'cheio' && fps < 45) { nivel = 'leve'; medir(); }
      else if (nivel === 'leve' && fps < (toque ? 20 : 26)) { nivel = 'parado'; ligar(); desenhar(0); }
    }

    function passo(t) {
      if (!rodando) return;
      if (passoMin && ultimo && t - ultimo < passoMin) { quadro = requestAnimationFrame(passo); return; }
      const dt = Math.min(0.05, (t - (ultimo || t)) / 1000);
      ultimo = t;
      giro += dt * 0.13;
      const k = 1 - Math.pow(0.04, dt);
      inclX += (alvoX - inclX) * k;
      inclY += (alvoY - inclY) * k;
      desenhar(t);
      if (ponteiro.dentro) {
        const kb = 1 - Math.pow(0.002, dt);
        brilhoPos.x += (ponteiro.x - brilhoPos.x) * kb; brilhoPos.y += (ponteiro.y - brilhoPos.y) * kb;
        brilho.style.transform = 'translate3d(' + (brilhoPos.x - 280).toFixed(1) + 'px,' + (brilhoPos.y - 280).toFixed(1) + 'px,0)';
      }
      conferirQuadros(t);
      quadro = requestAnimationFrame(passo);
    }

    function ligar() {
      const deve = !reduz && nivel !== 'parado' && visivel && !document.hidden;
      if (deve && !rodando) { rodando = true; ultimo = 0; inicioContagem = 0; quadro = requestAnimationFrame(passo); }
      else if (!deve && rodando) { rodando = false; cancelAnimationFrame(quadro); desenhar(0); }
    }

    abertura.addEventListener('pointermove', (e) => {
      const r = abertura.getBoundingClientRect();
      ponteiro.x = e.clientX - r.left; ponteiro.y = e.clientY - r.top;
      const mouse = e.pointerType === 'mouse';
      if (mouse && !ponteiro.dentro && !reduz) {
        brilhoPos.x = ponteiro.x; brilhoPos.y = ponteiro.y;
        abertura.classList.add('mouse-dentro');
      }
      ponteiro.dentro = mouse;
      // Mouse ou dedo inclinam o globo na direção do ponteiro.
      alvoY = ((ponteiro.x - cx) / W) * 0.9;
      alvoX = -((ponteiro.y - cy) / H) * 0.7;
    });
    const sair = () => { ponteiro.dentro = false; alvoX = alvoY = 0; abertura.classList.remove('mouse-dentro'); };
    abertura.addEventListener('pointerleave', sair);
    abertura.addEventListener('pointercancel', sair);
    abertura.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') sair(); });

    new IntersectionObserver((ent) => { visivel = ent[ent.length - 1].isIntersecting; ligar(); }).observe(abertura);
    document.addEventListener('visibilitychange', ligar);
    let espera = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(espera);
      espera = requestAnimationFrame(() => { medir(); if (!rodando) desenhar(0); });
    }).observe(abertura);

    medir();
    desenhar(0);
    return { ligar };
  })();

  /* ---------- Botão que puxa o mouse ---------- */
  $$('[data-ima]').forEach((area) => {
    const botao = $('.botao', area);
    const rotulo = $('.botao-rotulo', area);
    const secao = area.closest('section');
    const alvo = { x: 0, y: 0 }, pos = { x: 0, y: 0 };
    let rodando = false, ultimo = 0;
    function passo(t) {
      const dt = Math.min(0.05, (t - (ultimo || t)) / 1000);
      ultimo = t;
      const k = 1 - Math.pow(0.0008, dt);
      pos.x += (alvo.x - pos.x) * k; pos.y += (alvo.y - pos.y) * k;
      const parado = Math.abs(alvo.x - pos.x) < 0.05 && Math.abs(alvo.y - pos.y) < 0.05;
      if (parado) { pos.x = alvo.x; pos.y = alvo.y; }
      botao.style.transform = pos.x || pos.y ? 'translate3d(' + pos.x.toFixed(2) + 'px,' + pos.y.toFixed(2) + 'px,0)' : '';
      rotulo.style.transform = pos.x || pos.y ? 'translate3d(' + (pos.x * 0.35).toFixed(2) + 'px,' + (pos.y * 0.35).toFixed(2) + 'px,0)' : '';
      if (parado) { rodando = false; return; }
      requestAnimationFrame(passo);
    }
    const mover = () => { if (!rodando) { rodando = true; ultimo = 0; requestAnimationFrame(passo); } };
    secao.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || reduz) return;
      const r = area.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const perto = Math.hypot(dx, dy) < Math.max(130, r.width * 0.9);
      alvo.x = perto ? dx * 0.3 : 0; alvo.y = perto ? dy * 0.4 : 0;
      mover();
    });
    secao.addEventListener('pointerleave', () => { alvo.x = alvo.y = 0; mover(); });
  });

  /* ---------- Para quem: um painel aberto por vez ---------- */
  (() => {
    const paineis = $$('.publico');
    const botoes = paineis.map((p) => $('.publico-botao', p));
    const celular = matchMedia('(max-width: 760px)');
    let aberto = -1, espera = 0, ajuste = 0;
    function abrir(k) {
      if (k === aberto) return;
      aberto = k;
      paineis.forEach((p, i) => {
        p.classList.toggle('aberto', i === k);
        botoes[i].setAttribute('aria-expanded', i === k ? 'true' : 'false');
      });
    }
    paineis.forEach((p, i) => {
      botoes[i].addEventListener('click', () => {
        abrir(i);
        if (!celular.matches) return;
        // No celular o painel de cima fecha e empurra este para o alto; se o nome sair da tela, a página volta até ele.
        clearTimeout(ajuste);
        ajuste = setTimeout(() => {
          if (p.getBoundingClientRect().top < topo.offsetHeight) p.scrollIntoView({ block: 'start', behavior: reduz ? 'auto' : 'smooth' });
        }, reduz ? 0 : 420);
      });
      // Uma pausa curta antes de abrir: passar o mouse de um lado ao outro não abre cada painel do caminho.
      p.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse' || celular.matches) return;
        clearTimeout(espera);
        espera = setTimeout(() => abrir(i), 120);
      });
      p.addEventListener('pointerleave', () => clearTimeout(espera));
    });
    abrir(Math.max(0, paineis.findIndex((p) => p.classList.contains('aberto'))));
  })();

  /* ---------- O que entra: blocos que aparecem e luz que segue o mouse ---------- */
  (() => {
    const secao = $('.entra');
    const blocos = $$('.item', secao);
    const vigia = new IntersectionObserver((ent) => {
      ent.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visto'); vigia.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px' });
    blocos.forEach((b) => vigia.observe(b));

    // Uma luz só: dois discos (fundo e borda) que andam por transform, recortados no formato dos blocos.
    // O recorte é calculado quando a seção muda de tamanho, nunca a cada movimento do mouse.
    const miolo = $('.miolo', secao);
    const camada = (classe, lado) => {
      const c = document.createElement('div'), d = document.createElement('i');
      c.className = 'luz ' + classe; d.style.width = d.style.height = lado + 'px';
      c.appendChild(d); c.setAttribute('aria-hidden', 'true'); miolo.appendChild(c);
      return { c, d, meio: lado / 2 };
    };
    const luzFundo = camada('luz-fundo', 680), luzBorda = camada('luz-borda', 520);
    const retangulo = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
    const recortar = () => {
      const raio = parseFloat(getComputedStyle(blocos[0]).borderTopLeftRadius) || 18;
      const base = miolo.getBoundingClientRect();
      let fundo = '', borda = '';
      blocos.forEach((b) => {
        // Na horizontal o navegador arredonda a borda ao pixel e na vertical não; o anel de 1px imita isso; sai o transform de entrada, que ainda pode estar rodando.
        const r = b.getBoundingClientRect(), t = new DOMMatrix(getComputedStyle(b).transform);
        const x = Math.round(r.left - t.m41) - Math.round(base.left), y = r.top - t.m42 - base.top;
        const w = Math.round(r.right - t.m41) - Math.round(r.left - t.m41), h = r.height;
        fundo += retangulo(x, y, w, h, raio);
        borda += retangulo(x, y, w, h, raio) + retangulo(x + 1, y + 1, w - 2, h - 2, raio - 1);
      });
      luzFundo.c.style.clipPath = `path('${fundo}')`;
      luzBorda.c.style.clipPath = `path(evenodd, '${borda}')`;
    };
    new ResizeObserver(recortar).observe(miolo);

    let pedidoLuz = 0, ex = 0, ey = 0;
    const luz = () => {
      pedidoLuz = 0;
      const r = miolo.getBoundingClientRect();
      [luzFundo, luzBorda].forEach((l) => {
        l.d.style.transform = `translate3d(${(ex - r.left - l.meio).toFixed(0)}px, ${(ey - r.top - l.meio).toFixed(0)}px, 0)`;
      });
    };
    secao.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || reduz) return;
      ex = e.clientX; ey = e.clientY;
      // Na primeira entrada a luz já nasce no cursor: a posição e a classe entram no mesmo quadro.
      secao.classList.add('luz-dentro');
      if (!pedidoLuz) pedidoLuz = requestAnimationFrame(luz);
    });
    secao.addEventListener('pointerleave', () => secao.classList.remove('luz-dentro'));
    // Rolar com o mouse parado move os blocos sob o cursor.
    addEventListener('scroll', () => {
      if (secao.classList.contains('luz-dentro') && !pedidoLuz) pedidoLuz = requestAnimationFrame(luz);
    }, { passive: true });
  })();

  /* ---------- Trabalhos: galeria presa à rolagem e a página que desce na janela ---------- */
  const trabalhos = (() => {
    const secao = $('.trabalhos');
    const miolo = $('.trabalhos-miolo', secao);
    const trilho = $('.trabalhos-trilho', secao);
    const lista = $('.lista-trabalhos', secao);
    const itens = $$('.trabalho', lista);

    const progresso = document.createElement('div');
    progresso.className = 'trabalhos-progresso';
    progresso.setAttribute('aria-hidden', 'true');
    progresso.innerHTML = '<span class="trabalhos-barra">' + '<i><em></em></i>'.repeat(itens.length) + '</span>';
    miolo.append(progresso);
    const barras = $$('em', progresso);

    const paginas = itens.map((li) => ({
      img: $('.janela-pagina', li), tela: $('.janela-tela', li), polegar: $('.janela-rolagem i', li),
      pos: 0, vel: 0, fase: 'espera', relogio: 0
    }));
    let modo = '', distancia = 0, centros = [], naTela = false;
    let posicao = 0, sobMouse = -1, comFoco = -1, ativo = -1;
    let rodando = false, ultimo = 0, quadro = 0;

    function medir() {
      centros = itens.map((li) => li.offsetLeft + li.offsetWidth / 2);
      if (modo !== 'presa') { distancia = 0; secao.style.height = ''; return; }
      distancia = Math.max(0, trilho.scrollWidth - miolo.clientWidth);
      secao.style.height = innerHeight + distancia + 'px';
    }

    // O ponto de foco anda do primeiro ao último cartão junto com o progresso; vale o cartão mais perto dele.
    function seguir(p) {
      const alvo = centros[0] + p * (centros[centros.length - 1] - centros[0]);
      let k = 0;
      centros.forEach((c, i) => { if (Math.abs(c - alvo) < Math.abs(centros[k] - alvo)) k = i; });
      barras.forEach((b, i) => { b.style.transform = 'scaleX(' + limitar(p * itens.length - i, 0, 1).toFixed(3) + ')'; });
      if (k !== posicao) posicao = k;
      marcar();
    }

    function rolar() {
      if (modo !== 'presa') return;
      const r = secao.getBoundingClientRect();
      if (r.bottom <= 0 || r.top >= innerHeight) return;
      const p = limitar(-r.top / Math.max(1, secao.offsetHeight - innerHeight), 0, 1);
      trilho.style.transform = 'translate3d(' + (-p * distancia).toFixed(1) + 'px,0,0)';
      seguir(p);
    }

    const progressoLado = () => limitar(lista.scrollLeft / Math.max(1, lista.scrollWidth - lista.clientWidth), 0, 1);
    let pedidoLado = 0;
    lista.addEventListener('scroll', () => {
      if (modo !== 'lado' || pedidoLado) return;
      pedidoLado = requestAnimationFrame(() => { pedidoLado = 0; seguir(progressoLado()); });
    }, { passive: true });

    function marcar() {
      const k = modo ? (comFoco >= 0 ? comFoco : sobMouse >= 0 ? sobMouse : posicao) : -1;
      if (k === ativo) return;
      ativo = k;
      itens.forEach((li, i) => li.classList.toggle('ativo', i === k));
      if (k >= 0) {
        const g = paginas[k]; g.fase = g.pos > 0 ? 'volta' : 'espera'; g.relogio = 0; g.vel = 0;
        carregar(k); carregar(k + 1);
      }
      ligar();
    }

    const deveDescer = () => ativo >= 0 && naTela && !document.hidden;
    const voltar = (g, dt) => { g.pos -= g.pos * (1 - Math.pow(0.015, dt)); if (g.pos < 0.5) g.pos = 0; };

    function pintar(g, curso) {
      g.img.style.transform = g.pos ? 'translate3d(0,' + (-g.pos).toFixed(1) + 'px,0)' : '';
      const fatia = Math.min(1, g.tela.clientHeight / Math.max(1, g.img.offsetHeight));
      g.polegar.style.height = (fatia * 100).toFixed(2) + '%';
      g.polegar.style.transform = 'translate3d(0,' + (curso ? (g.pos / curso) * ((1 - fatia) / fatia) * 100 : 0).toFixed(2) + '%,0)';
    }

    // Desce devagar até o fim da página, para um pouco, volta ao topo e recomeça.
    function passo(t) {
      const dt = Math.min(0.05, (t - (ultimo || t)) / 1000);
      ultimo = t;
      let segue = false;
      paginas.forEach((g, i) => {
        const curso = Math.max(0, g.img.offsetHeight - g.tela.clientHeight);
        if (i === ativo && deveDescer()) {
          segue = true;
          if (g.fase === 'espera') { g.relogio += dt; if (g.relogio > 0.8) { g.fase = 'desce'; g.vel = 0; } }
          else if (g.fase === 'desce') {
            const maxima = Math.max(150, curso / 12);
            g.vel = Math.min(maxima, g.vel + maxima * 1.5 * dt);
            g.pos = Math.min(curso, g.pos + g.vel * dt);
            if (g.pos >= curso) { g.fase = 'fim'; g.relogio = 0; }
          } else if (g.fase === 'fim') { g.relogio += dt; if (g.relogio > 1.6) g.fase = 'volta'; }
          else { voltar(g, dt); if (!g.pos) { g.fase = 'espera'; g.relogio = 0; } }
        } else if (g.pos) {
          voltar(g, dt);
          segue = true;
        } else return;
        pintar(g, curso);
      });
      if (segue) quadro = requestAnimationFrame(passo);
      else rodando = false;
    }

    function ligar() {
      if (rodando || !(deveDescer() || paginas.some((g) => g.pos))) return;
      rodando = true; ultimo = 0; quadro = requestAnimationFrame(passo);
    }

    function modos() {
      modo = reduz ? '' : innerWidth > 760 && innerHeight >= 560 ? 'presa' : 'lado';
      secao.classList.toggle('presa', modo === 'presa');
      secao.classList.toggle('lado', modo === 'lado');
      trilho.style.transform = '';
      if (!modo) {
        cancelAnimationFrame(quadro); rodando = false;
        paginas.forEach((g) => { g.pos = 0; pintar(g, 0); });
      }
      medir();
      posicao = -1; ativo = -2;
      if (modo === 'lado') seguir(progressoLado());
      else if (modo === 'presa') { seguir(0); rolar(); }
      else marcar();
    }

    itens.forEach((li, i) => {
      li.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { sobMouse = i; marcar(); } });
      li.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { sobMouse = -1; marcar(); } });
    });
    lista.addEventListener('focusin', (e) => {
      const i = itens.indexOf(e.target.closest('.trabalho'));
      if (i < 0) return;
      comFoco = i; marcar();
      if (modo !== 'presa') return;
      // Depois do foco, a página rola até o ponto em que esse cartão fica no meio da galeria.
      requestAnimationFrame(() => {
        const x = limitar(centros[i] - miolo.offsetLeft - miolo.clientWidth / 2, 0, distancia);
        const inicio = secao.getBoundingClientRect().top + scrollY;
        scrollTo({ top: inicio + (distancia ? x / distancia : 0) * (secao.offsetHeight - innerHeight), behavior: reduz ? 'auto' : 'smooth' });
      });
    });
    lista.addEventListener('focusout', (e) => { if (!lista.contains(e.relatedTarget)) { comFoco = -1; marcar(); } });

    // As janelas à direita, fora da tela, só carregariam ao entrar. Perto da seção carregam as duas primeiras;
    // as outras vêm quando o cartão anterior fica em foco (ver marcar).
    let perto = false;
    const carregar = (i) => { if (perto && paginas[i] && paginas[i].img.loading !== 'eager') paginas[i].img.loading = 'eager'; };
    new IntersectionObserver((ent, vigia) => {
      if (!ent[ent.length - 1].isIntersecting) return;
      perto = true;
      carregar(0); carregar(1); carregar(ativo + 1);
      vigia.disconnect();
    }, { rootMargin: '100% 0px' }).observe(secao);
    new IntersectionObserver((ent) => { naTela = ent[ent.length - 1].isIntersecting; ligar(); }).observe(secao);
    document.addEventListener('visibilitychange', ligar);
    let espera = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(espera);
      espera = requestAnimationFrame(() => { medir(); rolar(); });
    }).observe(lista);

    return { modos, rolar };
  })();

  /* ---------- Faixa do Para quem: corre sozinha, e a rolagem dá um empurrão ---------- */
  const faixa = (() => {
    const caixa = $('.faixa');
    const trilho = $('.faixa-trilho', caixa);
    const pecas = trilho.children;
    let ciclo = 0, x = 0, empurrao = 0, rolagem = scrollY, naTela = false, rodando = false, ultimo = 0, quadro = 0;
    // O trilho tem os nomes duas vezes: andar a distância entre a primeira peça e a sua cópia fecha o laço sem emenda.
    const medir = () => { ciclo = pecas[pecas.length / 2].getBoundingClientRect().left - pecas[0].getBoundingClientRect().left; };
    function passo(t) {
      const dt = Math.min(0.05, (t - (ultimo || t)) / 1000);
      ultimo = t;
      x += ((innerWidth > 760 ? 46 : 26) + empurrao) * dt;
      empurrao *= Math.pow(0.06, dt);
      if (ciclo) x = ((x % ciclo) + ciclo) % ciclo;
      trilho.style.transform = 'translate3d(' + (-x).toFixed(1) + 'px,0,0)';
      quadro = requestAnimationFrame(passo);
    }
    function ligar() {
      const deve = !reduz && naTela && !document.hidden;
      if (deve && !rodando) { rodando = true; ultimo = 0; quadro = requestAnimationFrame(passo); }
      else if (!deve && rodando) { rodando = false; cancelAnimationFrame(quadro); }
      if (reduz) { x = empurrao = 0; trilho.style.transform = ''; }
    }
    addEventListener('scroll', () => {
      const dy = scrollY - rolagem;
      rolagem = scrollY;
      if (rodando) empurrao = limitar(empurrao + dy * 1.2, -900, 1400);
    }, { passive: true });
    new IntersectionObserver((ent) => { naTela = ent[ent.length - 1].isIntersecting; ligar(); }).observe(caixa);
    document.addEventListener('visibilitychange', ligar);
    // A Archivo chega depois do primeiro desenho e muda a largura dos nomes.
    new ResizeObserver(medir).observe(trilho);
    medir();
    return { ligar };
  })();

  /* ---------- Efeitos ligados à rolagem: virada, Trabalhos e Como funciona ---------- */
  const virada = $('.virada');
  const palavras = [];
  // Cada palavra da virada vira um span; a versão acesa fica por cima e só muda de opacidade.
  $$('h2, p', $('[data-revela]')).forEach((bloco) => {
    const partes = bloco.textContent.trim().split(/\s+/);
    bloco.textContent = '';
    partes.forEach((p, i) => {
      const s = document.createElement('span');
      s.className = 'vp'; s.dataset.w = p; s.textContent = p;
      bloco.append(s);
      if (i < partes.length - 1) bloco.append(' ');
      palavras.push(s);
    });
  });
  let acesas = -1;

  const como = $('.como');
  const passos = $$('.passo', como);
  const marcas = $$('.trilha span', como);
  const barras = $$('.trilha em', como);
  let passoAtual = -1;

  let rolagemLigada = false;
  function aplicarModos() {
    const comoLigado = !reduz && innerWidth > 760 && innerHeight >= 560;
    rolagemLigada = !reduz;
    virada.classList.toggle('rolagem', !reduz);
    como.classList.toggle('rolagem', comoLigado);
    faixa.ligar();
    passoAtual = -1; acesas = -1;
    if (!comoLigado) passos.forEach((p) => p.classList.remove('ativo', 'passou'));
    trabalhos.modos();
    atualizar();
  }

  function atualizar() {
    pedido = 0;
    const vh = innerHeight;
    topo.classList.toggle('rolou', scrollY > 24);
    if (!rolagemLigada) return;

    const rv = virada.getBoundingClientRect();
    if (rv.bottom > 0 && rv.top < vh) {
      const p = limitar(-rv.top / Math.max(1, virada.offsetHeight - vh) * 1.3, 0, 1);
      const n = Math.round(p * palavras.length);
      if (n !== acesas) {
        // Só as palavras entre o índice anterior e o novo mudam de estado; sem índice anterior (acesas < 0), todas.
        const de = acesas < 0 ? 0 : Math.min(acesas, n), ate = acesas < 0 ? palavras.length : Math.max(acesas, n);
        for (let i = de; i < ate; i++) palavras[i].classList.toggle('aceso', i < n);
        acesas = n;
      }
    }

    trabalhos.rolar();

    if (como.classList.contains('rolagem')) {
      const rc = como.getBoundingClientRect();
      if (rc.bottom > 0 && rc.top < vh) {
        const p = limitar(-rc.top / Math.max(1, como.offsetHeight - vh), 0, 1);
        const k = Math.min(passos.length - 1, Math.floor(p * passos.length));
        barras.forEach((b, i) => { b.style.transform = 'scaleX(' + limitar(p * passos.length - i, 0, 1).toFixed(3) + ')'; });
        if (k !== passoAtual) {
          passoAtual = k;
          passos.forEach((el, i) => { el.classList.toggle('ativo', i === k); el.classList.toggle('passou', i < k); });
          marcas.forEach((el, i) => el.classList.toggle('ativo', i === k));
        }
      }
    }
  }
  let pedido = 0;
  const pedir = () => { if (!pedido) pedido = requestAnimationFrame(atualizar); };
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', () => { cancelAnimationFrame(pedido); pedido = 0; aplicarModos(); });
  aplicarModos();

  mmReduz.addEventListener('change', (e) => {
    reduz = e.matches;
    aplicarModos();
    globo.ligar();
  });
  globo.ligar();

  /* ---------- Perguntas: a resposta chega como mensagem, uma troca por vez ---------- */
  (() => {
    const secao = $('.perguntas');
    const trocas = $$('.troca', secao);
    const convite = $('.conversa-convite', secao);
    const aviso = document.createElement('p');
    aviso.className = 'so-leitor';
    aviso.setAttribute('role', 'status');
    const digitando = document.createElement('span');
    digitando.className = 'digitando';
    digitando.setAttribute('aria-hidden', 'true');
    digitando.innerHTML = '<i></i><i></i><i></i>';
    const lista = document.createElement('ul');
    lista.className = 'perguntas-prontas';
    lista.setAttribute('aria-label', 'Perguntas');
    let atual = 0, espera = 0;

    const botoes = trocas.map((troca, i) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pergunta-pronta';
      b.innerHTML = '<span class="marca-estado" aria-hidden="true"></span>';
      b.append($('.troca-pergunta', troca).textContent);
      b.addEventListener('click', () => escolher(i));
      if (troca.hasAttribute('data-subpergunta')) b.classList.add('pergunta-sub');
      li.append(b);
      lista.append(li);
      return b;
    });

    // A subpergunta continua a conversa de cima: a troca anterior reaparece parada, e só a pergunta nova chega.
    trocas.forEach((troca, i) => {
      if (!i || !troca.hasAttribute('data-subpergunta')) return;
      const contexto = document.createElement('div');
      contexto.className = 'troca-contexto';
      contexto.setAttribute('aria-hidden', 'true');
      for (const classe of ['troca-pergunta', 'troca-resposta']) {
        const p = document.createElement('p');
        p.className = classe;
        p.textContent = trocas[i - 1].querySelector(':scope > .' + classe).textContent;
        contexto.append(p);
      }
      troca.prepend(contexto);
      troca.classList.add('troca-seguida');
    });

    function marcar(i) {
      botoes.forEach((b, k) => {
        b.setAttribute('aria-pressed', k === i ? 'true' : 'false');
        $('.marca-estado', b).classList.toggle('acesa', k === i);
      });
    }

    function escolher(i) {
      if (i === atual) return;
      clearTimeout(espera);
      const troca = trocas[i];
      const contexto = $('.troca-contexto', troca);
      // Vindo da pergunta de cima, guarda onde a troca dela estava: o contexto sobe dali em vez de pular.
      const deCima = contexto && atual === i - 1;
      const antes = deCima ? trocas[atual].querySelector(':scope > .troca-pergunta').getBoundingClientRect().top : 0;
      const conviteAntes = convite.getBoundingClientRect().top;
      trocas[atual].classList.remove('ativa', 'chegou', 'esperando', 'respondeu');
      atual = i;
      marcar(i);
      // No celular as perguntas rolam de lado: a escolhida fica inteira à vista.
      botoes[i].scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduz ? 'auto' : 'smooth' });
      // O desenho dentro da resposta é aria-hidden: o leitor de tela ouve só o texto.
      const corpo = troca.querySelector(':scope > .troca-resposta').cloneNode(true);
      $$('[aria-hidden="true"]', corpo).forEach((el) => el.remove());
      const resposta = corpo.textContent.trim();
      troca.classList.add('ativa');
      if (reduz) { aviso.textContent = resposta; return; }
      aviso.textContent = '';
      // O quadro muda de altura quando a subpergunta abre ou fecha: o convite do fim desliza até o lugar novo.
      const desce = conviteAntes - convite.getBoundingClientRect().top;
      if (Math.abs(desce) > 1) {
        convite.animate([{ transform: `translate3d(0, ${desce}px, 0)` }, { transform: 'none' }], { duration: 760, easing: 'cubic-bezier(.33, 1, .68, 1)' });
      }
      if (contexto) {
        const quadros = deCima
          ? [{ transform: `translate3d(0, ${antes - contexto.getBoundingClientRect().top}px, 0)` }, { transform: 'none' }]
          : [{ opacity: 0 }, { opacity: 1 }];
        // Curva mais mansa que a do resto do site: o contexto percorre centenas de pixels e não pode dar tranco.
        contexto.animate(quadros, { duration: deCima ? 760 : 320, easing: 'cubic-bezier(.33, 1, .68, 1)' });
      }
      troca.append(digitando);
      troca.classList.add('chegou', 'esperando');
      // A subpergunta espera o contexto assentar antes de responder.
      espera = setTimeout(() => {
        troca.classList.remove('esperando');
        troca.classList.add('respondeu');
        aviso.textContent = resposta;
      }, contexto ? 950 : 400);
    }

    trocas[0].classList.add('ativa');
    marcar(0);
    secao.querySelector('.cabeca').after(lista);

    // No celular a fileira passa da tela: borda esmaecida, um aviso e um empurrão de leve mostram que ela arrasta.
    const dica = document.createElement('p');
    dica.className = 'perguntas-dica';
    dica.setAttribute('aria-hidden', 'true');
    dica.innerHTML = 'Arraste para ver as outras perguntas<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
    lista.after(dica);
    let empurrando = false;
    function bordas() {
      const fim = lista.scrollWidth - lista.clientWidth;
      secao.classList.toggle('fileira-rola', fim > 4);
      lista.classList.toggle('mais-antes', lista.scrollLeft > 4);
      lista.classList.toggle('mais-depois', lista.scrollLeft < fim - 4);
    }
    lista.addEventListener('scroll', () => {
      bordas();
      if (!empurrando && lista.scrollLeft > 8) secao.classList.add('arrastou');
    }, { passive: true });
    addEventListener('resize', bordas, { passive: true });
    bordas();
    new IntersectionObserver((ent, vigia) => {
      if (!ent[ent.length - 1].isIntersecting) return;
      vigia.disconnect();
      if (reduz || !secao.classList.contains('fileira-rola') || lista.scrollLeft > 0) return;
      empurrando = true;
      lista.scrollBy({ left: 72, behavior: 'smooth' });
      setTimeout(() => lista.scrollBy({ left: -72, behavior: 'smooth' }), 600);
      setTimeout(() => { empurrando = false; }, 1400);
    }, { rootMargin: '0px 0px -30% 0px' }).observe(lista);
    $('.conversa', secao).append(aviso);
    secao.classList.add('conversa-viva');
  })();

  /* ---------- Formulário: valida e abre o WhatsApp com tudo preenchido ---------- */
  const form = $('#formulario');
  const retorno = $('#formulario-retorno');
  if (CONFIG.WEB3FORMS) $('[data-nota-envio]').textContent = 'O WhatsApp abre com a sua mensagem pronta, e ela também chega no meu e-mail.';

  // Cópia por e-mail: o contato chega mesmo se a pessoa abrir o WhatsApp e desistir de enviar.
  // keepalive deixa o envio terminar mesmo se a pessoa sair da página.
  function enviarEmail() {
    if (form.elements.botcheck.checked) return;
    fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: CONFIG.WEB3FORMS,
        subject: 'Novo contato pelo site: ' + v('nome'),
        from_name: 'Site Rafael Garlant',
        Nome: v('nome'), WhatsApp: v('whatsapp'), 'Tipo de negócio': v('tipo'), Mensagem: v('mensagem')
      }),
      keepalive: true
    })
      .then((r) => r.json())
      .then((d) => { if (d.success) retorno.append('. Uma cópia também chegou no meu e-mail.'); })
      .catch(() => {});
  }
  const regras = {
    nome: (v) => v.trim().length >= 2 ? '' : 'Escreva o seu nome.',
    whatsapp: (v) => { const d = v.replace(/\D/g, ''); return d.length >= 10 && d.length <= 13 ? '' : 'Escreva o WhatsApp com DDD, só com números ou no formato (11) 9XXXX-XXXX.'; },
    tipo: (v) => v ? '' : 'Escolha o tipo de negócio.',
    mensagem: (v) => v.trim().length >= 3 ? '' : 'Escreva em poucas palavras o que você precisa.'
  };
  const v = (n) => form.elements[n].value.trim();
  // O tipo é um grupo de radios: form.elements devolve a lista, não um campo.
  const controles = (n) => { const c = form.elements[n]; return c.tagName ? [c] : [...c]; };
  function conferir(n) {
    const msg = regras[n](form.elements[n].value);
    const lista = controles(n);
    lista.forEach((c) => c.setAttribute('aria-invalid', msg ? 'true' : 'false'));
    $('#' + lista[0].getAttribute('aria-describedby')).textContent = msg;
    return !msg;
  }
  const campos = Object.keys(regras);

  // Uma montagem só: o envio junta os pedaços em texto e a prévia desenha os mesmos pedaços.
  const pedacos = () => [
    CONFIG.MENSAGEM + '\n\nNome: ', { campo: 'nome' },
    '\nWhatsApp: ', { campo: 'whatsapp' },
    '\nTipo de negócio: ', { campo: 'tipo' },
    '\nMensagem: ', { campo: 'mensagem' }
  ];
  const montarMensagem = () => pedacos().map((p) => typeof p === 'string' ? p : v(p.campo)).join('');

  const previa = $('.previa', form);
  const previaTexto = $('[data-previa]', form);
  const vazios = { nome: 'seu nome', whatsapp: 'seu número com DDD', tipo: 'sua escolha', mensagem: 'o que você precisa' };
  function desenharPrevia() {
    previaTexto.replaceChildren(...pedacos().map((p) => {
      if (typeof p === 'string') return p;
      const s = document.createElement('span');
      s.dataset.campo = p.campo;
      s.textContent = v(p.campo) || vazios[p.campo];
      s.className = v(p.campo) ? 'previa-valor' : 'previa-vazio';
      return s;
    }));
  }
  previa.hidden = false;
  desenharPrevia();
  // Marca na prévia a linha do campo em uso, para ligar o que se digita ao que vai chegar.
  form.addEventListener('focusin', (e) => { if (regras[e.target.name]) previa.dataset.ativo = e.target.name; });
  form.addEventListener('focusout', () => { delete previa.dataset.ativo; });

  form.addEventListener('input', (e) => {
    const n = e.target.name;
    if (regras[n] && e.target.getAttribute('aria-invalid') === 'true') conferir(n);
    desenharPrevia();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const invalidos = campos.filter((n) => !conferir(n));
    retorno.className = 'formulario-retorno';
    if (invalidos.length) {
      retorno.classList.add('problema');
      retorno.textContent = invalidos.length === 1 ? 'Falta corrigir 1 campo.' : 'Faltam corrigir ' + invalidos.length + ' campos.';
      controles(invalidos[0])[0].focus();
      return;
    }
    const url = linkWhats(montarMensagem());
    const janela = window.open(url, '_blank');
    if (janela) janela.opener = null;
    retorno.classList.add('ok');
    retorno.textContent = janela
      ? 'Pronto. O WhatsApp abriu em outra aba com a sua mensagem; falta só tocar em enviar. Não abriu? '
      : 'O navegador bloqueou a nova aba. ';
    const a = document.createElement('a');
    a.href = url; a.target = '_blank'; a.rel = 'noopener';
    a.textContent = 'Abrir o WhatsApp com a mensagem';
    retorno.append(a);
    retorno.focus();
    registrar('Formulário enviado');
    if (CONFIG.WEB3FORMS) enviarEmail();
  });
})();
