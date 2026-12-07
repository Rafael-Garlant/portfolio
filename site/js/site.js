/* Troque aqui o número, o perfil e a mensagem. Todos os links do site são montados a partir disto. */
const CONFIG = {
  WHATSAPP: '55XXXXXXXXXXX', // DDI + DDD + número, só dígitos. Ex.: 55 + 11 + número
  INSTAGRAM: 'rafaelgarlant',   // sem o @
  MENSAGEM: 'Oi, Rafael! Vim pelo seu site e quero uma página para o meu negócio.',
  UMAMI: '',                 // id do site no Umami (umami.is), para medir visitas e cliques; vazio, nada é medido
  WEB3FORMS: ''              // chave do Web3Forms (web3forms.com), feita para ficar à vista; vazio, o formulário só abre o WhatsApp
};

(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
  const mmReduz = matchMedia('(prefers-reduced-motion: reduce)');
  const mmMouse = matchMedia('(hover: hover) and (pointer: fine)');
  let reduz = mmReduz.matches;

  /* ---------- Links e textos a partir do CONFIG ---------- */
  const linkWhats = (texto) => 'https://wa.me/' + CONFIG.WHATSAPP + '?text=' + encodeURIComponent(texto);
  $$('[data-link="whatsapp"]').forEach((a) => { a.href = linkWhats(CONFIG.MENSAGEM); });
  $$('[data-link="instagram"]').forEach((a) => { a.href = 'https://www.instagram.com/' + CONFIG.INSTAGRAM + '/'; });
  $$('[data-texto="instagram"]').forEach((el) => { el.textContent = '@' + CONFIG.INSTAGRAM; });
  $$('[data-ano]').forEach((el) => { el.textContent = new Date().getFullYear(); });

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
      const n = nivel === 'cheio' ? limitar(Math.round(area / 620), 400, 1400) : limitar(Math.round(area / 800), 320, 600);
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
      else if (nivel === 'leve' && fps < 26) { nivel = 'parado'; ligar(); desenhar(0); }
    }

    function passo(t) {
      if (!rodando) return;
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

  /* ---------- Cartões que reagem ao mouse ---------- */
  $$('[data-reage]').forEach((cartao) => {
    const luz = $('.cartao-luz', cartao);
    const alvo = { rx: 0, ry: 0, x: 0, y: 0 }, pos = { rx: 0, ry: 0, x: 0, y: 0 };
    let rodando = false, ultimo = 0, dentro = false;
    function passo(t) {
      if (!dentro) { rodando = false; return; }
      const dt = Math.min(0.05, (t - (ultimo || t)) / 1000);
      ultimo = t;
      const k = 1 - Math.pow(0.002, dt);
      for (const c in pos) pos[c] += (alvo[c] - pos[c]) * k;
      cartao.style.transform = 'perspective(900px) rotateX(' + pos.rx.toFixed(2) + 'deg) rotateY(' + pos.ry.toFixed(2) + 'deg)';
      luz.style.transform = 'translate3d(' + (pos.x - 220).toFixed(1) + 'px,' + (pos.y - 220).toFixed(1) + 'px,0)';
      requestAnimationFrame(passo);
    }
    cartao.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || reduz) return;
      const r = cartao.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      alvo.rx = (0.5 - py) * 7; alvo.ry = (px - 0.5) * 9;
      alvo.x = e.clientX - r.left; alvo.y = e.clientY - r.top;
      if (!dentro) { dentro = true; pos.x = alvo.x; pos.y = alvo.y; cartao.classList.add('ativo'); }
      if (!rodando) { rodando = true; ultimo = 0; requestAnimationFrame(passo); }
    });
    cartao.addEventListener('pointerleave', () => {
      dentro = false;
      pos.rx = pos.ry = 0;
      cartao.classList.remove('ativo');
      cartao.style.transform = '';
    });
  });

  /* ---------- O que entra: blocos que aparecem e luz que segue o mouse ---------- */
  (() => {
    const secao = $('.entra');
    const blocos = $$('.item', secao);
    const vigia = new IntersectionObserver((ent) => {
      ent.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visto'); vigia.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px' });
    blocos.forEach((b) => vigia.observe(b));

    let pedidoLuz = 0, ex = 0, ey = 0;
    const luz = () => {
      pedidoLuz = 0;
      blocos.forEach((b) => {
        const r = b.getBoundingClientRect();
        b.style.setProperty('--mx', (ex - r.left).toFixed(0) + 'px');
        b.style.setProperty('--my', (ey - r.top).toFixed(0) + 'px');
      });
    };
    secao.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || reduz) return;
      ex = e.clientX; ey = e.clientY;
      // Na primeira entrada a luz já nasce no cursor, sem passar pelo centro do bloco.
      if (!secao.classList.contains('luz-dentro')) { luz(); secao.classList.add('luz-dentro'); }
      else if (!pedidoLuz) pedidoLuz = requestAnimationFrame(luz);
    });
    secao.addEventListener('pointerleave', () => secao.classList.remove('luz-dentro'));
    // Rolar com o mouse parado move os blocos sob o cursor.
    addEventListener('scroll', () => {
      if (secao.classList.contains('luz-dentro') && !pedidoLuz) pedidoLuz = requestAnimationFrame(luz);
    }, { passive: true });
  })();

  /* ---------- Trabalhos: imagem que acompanha o mouse ---------- */
  const lista = $('.lista-trabalhos');
  const flutuante = $('.previa-flutuante');
  const previas = $$('[data-previa-img]', flutuante);
  (() => {
    const alvo = { x: 0, y: 0 }, pos = { x: 0, y: 0 };
    let rodando = false, ultimo = 0, atual = '';
    function passo(t) {
      const dt = Math.min(0.05, (t - (ultimo || t)) / 1000);
      ultimo = t;
      const k = 1 - Math.pow(0.001, dt);
      pos.x += (alvo.x - pos.x) * k; pos.y += (alvo.y - pos.y) * k;
      flutuante.style.transform = 'translate3d(' + pos.x.toFixed(1) + 'px,' + pos.y.toFixed(1) + 'px,0)';
      if (flutuante.classList.contains('visivel') || Math.abs(alvo.x - pos.x) > 0.5) requestAnimationFrame(passo);
      else rodando = false;
    }
    lista.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || !mmMouse.matches || reduz) return;
      const item = e.target.closest('.trabalho');
      if (!item) return;
      const w = flutuante.offsetWidth, h = flutuante.offsetHeight;
      // Fica à direita do cursor; perto da borda, passa para a esquerda.
      alvo.x = e.clientX + 32 + w > innerWidth ? e.clientX - w - 32 : e.clientX + 32;
      alvo.y = limitar(e.clientY - h / 2, 80, innerHeight - h - 16);
      if (!flutuante.classList.contains('visivel')) { pos.x = alvo.x; pos.y = alvo.y; flutuante.classList.add('visivel'); }
      if (item.dataset.previa !== atual) {
        atual = item.dataset.previa;
        previas.forEach((p) => p.classList.toggle('ativo', p.dataset.previaImg === atual));
      }
      if (!rodando) { rodando = true; ultimo = 0; requestAnimationFrame(passo); }
    });
    lista.addEventListener('pointerleave', () => { flutuante.classList.remove('visivel'); atual = ''; });
  })();

  /* ---------- Efeitos ligados à rolagem: virada, faixa e Como funciona ---------- */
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

  const trilho = $('.faixa-trilho');
  const faixa = $('.faixa');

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
    if (reduz) { trilho.style.transform = ''; }
    passoAtual = -1; acesas = -1;
    if (!comoLigado) passos.forEach((p) => p.classList.remove('ativo', 'passou'));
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
        acesas = n;
        palavras.forEach((s, i) => s.classList.toggle('aceso', i < n));
      }
    }

    const rf = faixa.getBoundingClientRect();
    if (rf.bottom > 0 && rf.top < vh) {
      trilho.style.transform = 'translate3d(' + (-(vh - rf.top) * 0.35).toFixed(1) + 'px,0,0)';
    }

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
      li.append(b);
      lista.append(li);
      return b;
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
      trocas[atual].classList.remove('ativa', 'chegou', 'esperando', 'respondeu');
      atual = i;
      marcar(i);
      // No celular as perguntas rolam de lado: a escolhida fica inteira à vista.
      botoes[i].scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduz ? 'auto' : 'smooth' });
      const troca = trocas[i];
      const resposta = $('.troca-resposta', troca).textContent;
      troca.classList.add('ativa');
      if (reduz) { aviso.textContent = resposta; return; }
      aviso.textContent = '';
      troca.append(digitando);
      troca.classList.add('chegou', 'esperando');
      espera = setTimeout(() => {
        troca.classList.remove('esperando');
        troca.classList.add('respondeu');
        aviso.textContent = resposta;
      }, 400);
    }

    trocas[0].classList.add('ativa');
    marcar(0);
    secao.querySelector('.cabeca').after(lista);
    $('.conversa', secao).append(aviso);
    secao.classList.add('conversa-viva');
  })();

  /* ---------- Formulário: valida e abre o WhatsApp com tudo preenchido ---------- */
  const form = $('#formulario');
  const retorno = $('#formulario-retorno');
  if (CONFIG.WEB3FORMS) $('[data-nota-envio]').textContent = 'O WhatsApp abre com a sua mensagem pronta, e ela também chega no meu e-mail.';

  // Cópia por e-mail: o contato chega mesmo se a pessoa abrir o WhatsApp e desistir de enviar.
  // keepalive deixa o envio terminar mesmo se a pessoa sair da página.
  function enviarEmail(v) {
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
  function conferir(campo) {
    const msg = regras[campo.name](campo.value);
    campo.setAttribute('aria-invalid', msg ? 'true' : 'false');
    $('#' + campo.id + '-erro').textContent = msg;
    return !msg;
  }
  const campos = Object.keys(regras).map((n) => form.elements[n]);
  campos.forEach((c) => {
    const evento = c.tagName === 'SELECT' ? 'change' : 'input';
    c.addEventListener(evento, () => { if (c.getAttribute('aria-invalid') === 'true') conferir(c); });
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const invalidos = campos.filter((c) => !conferir(c));
    retorno.className = 'formulario-retorno';
    if (invalidos.length) {
      retorno.classList.add('problema');
      retorno.textContent = invalidos.length === 1 ? 'Falta corrigir 1 campo.' : 'Faltam corrigir ' + invalidos.length + ' campos.';
      invalidos[0].focus();
      return;
    }
    const v = (n) => form.elements[n].value.trim();
    const texto = CONFIG.MENSAGEM + '\n\nNome: ' + v('nome') + '\nWhatsApp: ' + v('whatsapp') +
      '\nTipo de negócio: ' + v('tipo') + '\nMensagem: ' + v('mensagem');
    const url = linkWhats(texto);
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
    if (CONFIG.WEB3FORMS) enviarEmail(v);
  });
})();
