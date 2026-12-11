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

  /* ---------- Pontos de luz: o globo, a virada e o fechamento usam o mesmo ponto e o mesmo risco ---------- */
  const sprite = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    // Miolo firme com borda definida e um brilho curto em volta: o degradê até a borda deixava o ponto borrado.
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(236,242,247,1)');
    g.addColorStop(0.3, 'rgba(236,242,247,1)');
    g.addColorStop(0.4, 'rgba(226,234,241,.7)');
    g.addColorStop(0.55, 'rgba(226,234,241,.18)');
    g.addColorStop(0.78, 'rgba(226,234,241,.04)');
    g.addColorStop(1, 'rgba(226,234,241,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return c;
  })();
  const toque = matchMedia('(pointer: coarse)').matches;
  // No celular, núcleos e memória enganam: o Safari do iPhone informa no máximo 4 núcleos e o Chrome arredonda 6 GB
  // para 4, e os dois casos travavam aparelhos bons a 20 quadros. Ali só é fraco o que informa menos de 4 GB.
  const fraco = toque ? (navigator.deviceMemory || 8) < 4
    : (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  // Teto de quadros no toque, que o globo baixa conforme mede o aparelho: 0 fica em 60 por segundo (a tela de 120 Hz
  // não ganha nada visível com o dobro), 1 em 30, 2 em 20 com o globo parado (30 virando página).
  // No computador não há teto. Os pontos do contato seguem o mesmo teto.
  let teto = toque && fraco ? 2 : 0;
  const passoTeto = () => !toque ? 0 : [10, 29, 45][teto];
  // Densidade até 2: com 1,5 o celular de tela 3x via os pontos com metade da nitidez. Aparelho fraco fica em 1,5,
  // porque o 2 quase dobra os pixels a pintar e o celular lento simulado passou a engasgar.
  const densidade = () => Math.min(window.devicePixelRatio || 1, fraco || teto ? 1.5 : 2);
  const tela = { x: 0, y: 0 };
  const suave = (q) => q * q * (3 - 2 * q);

  // Traça o caminho entre as frações de e ate; pos(s) põe em tela o ponto do caminho na fração s.
  function tracar(ctx, pos, de, ate, passos) {
    ctx.beginPath();
    for (let j = 0; j <= passos; j++) {
      pos(de + ((ate - de) * j) / passos);
      if (j) ctx.lineTo(tela.x, tela.y); else ctx.moveTo(tela.x, tela.y);
    }
    ctx.stroke();
  }

  // Uma mensagem a caminho, com u indo de 0 (saiu) a 1 (chegou): o caminho percorrido marcado de leve, que se apaga
  // depois da chegada, e o risco com cauda que afina para trás e cabeça acesa. Devolve se já chegou.
  function riscoDeLuz(ctx, pos, u, f, cabeca) {
    const s = u < 1 ? (1 - Math.cos(Math.PI * u)) / 2 : 1;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.24 * (u < 1 ? 1 : 1 - (u - 1) / 0.6) * f;
    tracar(ctx, pos, 0, s, 32);
    if (u >= 1) return true;
    const de = Math.max(0, s - 0.38), N = 12;
    for (let j = 0; j < N; j++) {
      const g = (j + 1) / N;
      ctx.globalAlpha = g * g * f;
      ctx.lineWidth = 0.6 + g * 2.2;
      tracar(ctx, pos, de + ((s - de) * j) / N, de + (s - de) * g, 2);
    }
    pos(s);
    ctx.globalAlpha = f;
    ctx.drawImage(sprite, tela.x - cabeca / 2, tela.y - cabeca / 2, cabeca, cabeca);
    return false;
  }

  /* ---------- Globo de partículas da abertura ---------- */
  const abertura = $('.abertura');
  const palco = $('.abertura-palco', abertura);
  const globo = (() => {
    const canvas = $('.globo');
    const ctx = canvas.getContext('2d');
    const brilho = $('.brilho');

    // Aparelho fraco ou celular começa na versão leve; se os quadros caírem durante o uso, desce mais um nível.
    // A velocidade vem do relógio: com teto, o giro só anda em passos maiores. Parado, 20 bastam no celular fraco
    // (o giro anda 1 px por quadro) e aliviam o processador; virando página, 30.
    const passoMin = () => teto === 2 && morf !== alvoMorf ? 29 : passoTeto();
    let nivel = fraco || toque || innerWidth < 760 ? 'leve' : 'cheio';

    const D = 3.2;
    let W = 0, H = 0, R = 0, cx = 0, cy = 0, dpr = 1, resp = 0;
    let pts = [], anel = [];
    // Mensagens chegando: um risco de luz sai de um ponto do globo e chega ao ponto aceso, que pulsa ao receber.
    // O ponto aceso fica parado diante de quem olha e o globo gira por baixo dele, para ele nunca passar para trás.
    // Um pouco à esquerda e abaixo do centro: longe do título e da borda, onde o arco pareceria órbita.
    const destino = unitario([-0.15, 0.2, 0.97]);
    let msgs = [], pulsos = [], proxima = 0, acesoEm = -1e9;
    let pulsosCel = [], proximaCel = 0, acesoCelEm = -1e9;
    const rot = [0, 0, 0];
    // Sem animação, três caminhos fixos contam a mesma história.
    const origensFixas = [[0.55, -0.35, 0.76], [0.62, 0.35, 0.7], [0.05, -0.7, 0.71]].map(unitario);
    let giro = 0.6, inclX = 0, inclY = 0, alvoX = 0, alvoY = 0;
    let rodando = false, ultimo = 0, quadro = 0, visivel = true;
    let contagem = 0, inicioContagem = 0, lentas = 0, custo = 0;
    const ponteiro = { x: 0, y: 0, dentro: false };
    const brilhoPos = { x: 0, y: 0 };
    // O globo vira a página: ao rolar, cada ponto sai do globo para o seu lugar no desenho de um celular, e volta ao subir.
    let morf = 0, alvoMorf = 0, alvos = [];
    const celular = { x: 0, y: 0, l: 0, a: 0, botao: null };
    // Os pontos fogem do mouse e voltam devagar: fx e fy guardam o quanto cada um está afastado do seu lugar.
    let fx = new Float32Array(0), fy = new Float32Array(0), restoFuga = false, kSai = 0, kVolta = 0;

    // O desenho, em pixels a partir do canto de cima do aparelho: contorno, menu, título, texto, botão, imagem e mais texto.
    function gerarAlvos(n) {
      const l = celular.l, a = celular.a, m = l * 0.12, u = l - 2 * m;
      const formas = [];
      const traco = (p, peso, luz) => formas.push({ p, peso, luz });
      const seg = (x0, y0, x1, y1, peso, luz) => traco([[x0, y0], [x1, y1]], peso, luz);
      const caixa = (x0, y0, x1, y1, r, peso, luz) => {
        const p = [];
        [[x1 - r, y0 + r], [x1 - r, y1 - r], [x0 + r, y1 - r], [x0 + r, y0 + r]].forEach(([qx, qy], c) => {
          for (let k = 0; k <= 6; k++) { const t = (c - 1 + k / 6) * Math.PI / 2; p.push([qx + Math.cos(t) * r, qy + Math.sin(t) * r]); }
        });
        p.push(p[0]);
        traco(p, peso, luz);
      };
      caixa(0, 0, l, a, l * 0.17, 1, 0.95);
      seg(l * 0.4, a * 0.04, l * 0.6, a * 0.04, 1, 0.8);
      seg(m, a * 0.1, m + l * 0.2, a * 0.1, 0.8, 0.8);
      seg(l - m - l * 0.14, a * 0.1, l - m, a * 0.1, 0.8, 0.6);
      [0.78, 0.7, 0.46].forEach((w, i) => {
        const y = a * (0.19 + i * 0.05);
        seg(m, y, m + u * w, y, 1, 0.95);
        seg(m, y + a * 0.012, m + u * w, y + a * 0.012, 1, 0.95);
      });
      [0.72, 0.5].forEach((w, i) => seg(m, a * (0.37 + i * 0.025), m + u * w, a * (0.37 + i * 0.025), 0.6, 0.5));
      const b = { x: m, y: a * 0.45, l: u * 0.55, a: a * 0.056 };
      caixa(b.x, b.y, b.x + b.l, b.y + b.a, b.a / 2, 1.3, 1);
      celular.botao = b;
      caixa(m, a * 0.57, l - m, a * 0.8, l * 0.05, 0.8, 0.55);
      traco([[m + u * 0.08, a * 0.78], [m + u * 0.36, a * 0.66], [m + u * 0.55, a * 0.73], [m + u * 0.7, a * 0.68], [l - m - u * 0.06, a * 0.78]], 0.6, 0.45);
      [0.8, 0.7, 0.45].forEach((w, i) => seg(m, a * (0.85 + i * 0.026), m + u * w, a * (0.85 + i * 0.026), 0.5, 0.4));
      seg(l * 0.38, a * 0.965, l * 0.62, a * 0.965, 1, 0.7);

      const pedacos = [];
      let total = 0;
      formas.forEach((f) => {
        for (let k = 1; k < f.p.length; k++) {
          const [x0, y0] = f.p[k - 1], [x1, y1] = f.p[k];
          const c = Math.hypot(x1 - x0, y1 - y0) * f.peso;
          if (c) { pedacos.push({ x0, y0, x1, y1, c, luz: f.luz }); total += c; }
        }
      });
      const lista = new Array(n);
      for (let i = 0, j = 0, acum = 0; i < n; i++) {
        const alvo = ((i + 0.5) / n) * total;
        while (j < pedacos.length - 1 && acum + pedacos[j].c < alvo) { acum += pedacos[j].c; j++; }
        const pd = pedacos[j], f = limitar((alvo - acum) / pd.c, 0, 1);
        const x = pd.x0 + (pd.x1 - pd.x0) * f, y = pd.y0 + (pd.y1 - pd.y0) * f, ang = Math.random() * Math.PI * 2;
        lista[i] = {
          x: x - l / 2, y: y - a / 2, luz: pd.luz, ordem: y + (Math.random() - 0.5) * a * 0.08,
          // O alto se forma primeiro; no meio do caminho cada ponto se desvia um pouco, para parecer que se soltou.
          d: 0.22 * (y / a) + Math.random() * 0.12, amp: R * (0.06 + Math.random() * 0.2), ox: Math.cos(ang), oy: Math.sin(ang),
        };
      }
      // Os pontos do globo vêm de baixo para cima; os alvos na mesma ordem, e o globo parece se desenrolar em página.
      return lista.sort((p, q) => q.ordem - p.ordem);
    }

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
      alvos = gerarAlvos(n);
      fx = new Float32Array(n); fy = new Float32Array(n); restoFuga = false;
      msgs = [];
    }

    function unitario(v) {
      const l = Math.hypot(v[0], v[1], v[2]);
      return [v[0] / l, v[1] / l, v[2] / l];
    }

    function projetar(x, y, z) {
      const esc = (D / (D - z)) * (1 + resp);
      tela.x = cx + x * R * esc; tela.y = cy + y * R * esc;
    }

    // Caminho de a até o ponto aceso pela superfície, erguido no meio como um arco.
    function arco(a, m) {
      const w = Math.acos(limitar(a[0] * destino[0] + a[1] * destino[1] + a[2] * destino[2], -1, 1));
      m.a = a; m.w = w; m.sw = Math.sin(w); m.alt = 0.08 + w * 0.13;
      return m;
    }

    function noArco(m, s) {
      const ka = Math.sin((1 - s) * m.w) / m.sw, kb = Math.sin(s * m.w) / m.sw, h = 1 + m.alt * Math.sin(Math.PI * s);
      projetar((m.a[0] * ka + destino[0] * kb) * h, (m.a[1] * ka + destino[1] * kb) * h, (m.a[2] * ka + destino[2] * kb) * h);
    }

    // Ponto da mensagem na fração s do caminho: no globo, o arco até o ponto aceso; no celular, uma curva até o botão.
    function posicao(m, s) {
      if (!m.cel) { noArco(m, s); return; }
      const a = (1 - s) * (1 - s), b = 2 * (1 - s) * s, c = s * s;
      tela.x = a * m.ox + b * m.qx + c * m.tx; tela.y = a * m.oy + b * m.qy + c * m.ty;
    }

    function linha(m, de, ate, passos) { tracar(ctx, (s) => posicao(m, s), de, ate, passos); }

    function girar(p, cY, sY, cX, sX) {
      const z1 = p.x * sY + p.z * cY;
      rot[0] = p.x * cY - p.z * sY; rot[1] = p.y * cX - z1 * sX; rot[2] = p.y * sX + z1 * cX;
      return unitario(rot);
    }

    function lancar(t, cY, sY, cX, sX) {
      proxima = t + 1100 + Math.random() * 1700;
      for (let tentativa = 0; tentativa < 16; tentativa++) {
        const i = (Math.random() * pts.length) | 0;
        const a = girar(pts[i], cY, sY, cX, sX);
        // Sai da face do globo, pela direita, a uma distância média do ponto aceso: perto da borda o arco parece órbita,
        // e pela esquerda passaria embaixo do título.
        const d = a[0] * destino[0] + a[1] * destino[1] + a[2] * destino[2];
        if (a[2] < 0.55 || a[0] < -0.3 || d > 0.82 || d < 0.2) continue;
        msgs.push({ o: i, ini: t, dur: 1400 + Math.acos(d) * 500, chegou: false });
        return;
      }
    }

    // No celular formado, a mensagem vem de fora do aparelho, dentro da tela; no computador, nunca do lado do título.
    function lancarCelular(t) {
      proximaCel = t + 1300 + Math.random() * 1400;
      const b = celular.botao, tx = celular.x - celular.l / 2 + b.x + b.l / 2, ty = celular.y - celular.a / 2 + b.y + b.a / 2;
      for (let tentativa = 0; tentativa < 20; tentativa++) {
        const ang = Math.random() * Math.PI * 2, dist = celular.a * (0.45 + Math.random() * 0.3);
        const ox = tx + Math.cos(ang) * dist, oy = ty + Math.sin(ang) * dist;
        if (Math.abs(ox - celular.x) < celular.l / 2 + 24 && Math.abs(oy - celular.y) < celular.a / 2 + 24) continue;
        if (ox < 16 || ox > W - 16 || oy < 80 || oy > H - 16 || (W > 760 && ox < celular.x - celular.l / 2)) continue;
        const lado = Math.random() < 0.5 ? -0.3 : 0.3;
        msgs.push({ cel: true, ox, oy, tx, ty, qx: (ox + tx) / 2 - (ty - oy) * lado, qy: (oy + ty) / 2 + (tx - ox) * lado, ini: t, dur: 1200 + dist * 1.2, chegou: false });
        return;
      }
    }

    function mensagens(t, cY, sY, cX, sX, base) {
      ctx.strokeStyle = ctx.fillStyle = 'rgb(236,242,247)';
      ctx.lineCap = 'round';
      // Quando o globo começa a virar página, as mensagens do globo somem logo no começo da rolagem; as do celular
      // só aparecem com ele formado.
      const f = 1 - limitar(morf * 4, 0, 1), fc = limitar((morf - 0.9) / 0.08, 0, 1);
      if (!rodando) {
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.24 * f;
        if (f > 0) for (let i = 0; i < origensFixas.length; i++) linha(arco(origensFixas[i], {}), 0, 1, 40);
      } else {
        if (morf) proxima = t + 900;
        else if (t >= proxima && msgs.length < (nivel === 'cheio' ? 3 : 2)) lancar(t, cY, sY, cX, sX);
        if (morf < 0.98) proximaCel = t + 700;
        else if (t >= proximaCel && msgs.length < 2) lancarCelular(t);
        for (let i = msgs.length - 1; i >= 0; i--) {
          const m = msgs[i];
          const u = (t - m.ini) / m.dur, fm = m.cel ? fc : f;
          if (u > 1.6 || fm <= 0) { msgs.splice(i, 1); continue; }
          if (!m.cel) arco(girar(pts[m.o], cY, sY, cX, sX), m);
          if (riscoDeLuz(ctx, (s) => posicao(m, s), u, fm, base * 3.2) && !m.chegou) {
            m.chegou = true;
            if (m.cel) { acesoCelEm = t; pulsosCel.push(t); } else { acesoEm = t; pulsos.push(t); }
          }
        }
      }
      // O ponto aceso, com o anel fino que o separa dos outros pontos mesmo parado. Na página, ele vira o botão.
      projetar(destino[0], destino[1], destino[2]);
      const b = celular.botao, vb = suave(limitar((morf - 0.15) / 0.6, 0, 1));
      const lx = tela.x + (celular.x - celular.l / 2 + b.x + b.l / 2 - tela.x) * vb;
      const ly = tela.y + (celular.y - celular.a / 2 + b.y + b.a / 2 - tela.y) * vb;
      const k = rodando ? Math.max(0, 1 - (t - acesoEm) / 700) : 0;
      const tp = base * (4 + 2.5 * k) * (1 - vb * 0.5);
      ctx.globalAlpha = 0.9 * (1 - vb);
      ctx.drawImage(sprite, lx - tp / 2, ly - tp / 2, tp, tp);
      ctx.lineWidth = 1;
      ctx.globalAlpha = (0.4 + 0.4 * k) * f;
      ctx.beginPath(); ctx.arc(lx, ly, base * 3.4, 0, Math.PI * 2); ctx.stroke();
      for (let i = pulsos.length - 1; i >= 0; i--) {
        const p = (t - pulsos[i]) / 1000;
        if (!rodando || p >= 1) { pulsos.splice(i, 1); continue; }
        const e = 1 - Math.pow(1 - p, 3);
        ctx.globalAlpha = 0.6 * Math.pow(1 - p, 1.5) * f;
        ctx.beginPath(); ctx.arc(lx, ly, base * (3.4 + 7 * e), 0, Math.PI * 2); ctx.stroke();
      }
      // O botão só se preenche quando os pontos dele já chegaram; antes disso o preenchimento era uma mancha solta.
      const vf = limitar((morf - 0.7) / 0.3, 0, 1);
      if (vf > 0 && ctx.roundRect) {
        // Ao receber uma mensagem, o botão acende e solta um contorno que se abre e some, como o ponto aceso no globo.
        const kc = rodando ? Math.max(0, 1 - (t - acesoCelEm) / 700) : 0;
        const bx = celular.x - celular.l / 2 + b.x, by = celular.y - celular.a / 2 + b.y;
        ctx.globalAlpha = (0.16 + 0.24 * kc) * vf * vf;
        ctx.beginPath(); ctx.roundRect(bx, by, b.l, b.a, b.a / 2); ctx.fill();
        ctx.lineWidth = 1;
        for (let i = pulsosCel.length - 1; i >= 0; i--) {
          const p = (t - pulsosCel[i]) / 1000;
          if (!rodando || p >= 1) { pulsosCel.splice(i, 1); continue; }
          const e = (1 - Math.pow(1 - p, 3)) * base * 3.5;
          ctx.globalAlpha = 0.6 * Math.pow(1 - p, 1.5) * vf;
          ctx.beginPath(); ctx.roundRect(bx - e, by - e, b.l + 2 * e, b.a + 2 * e, b.a / 2 + e); ctx.stroke();
        }
      }
    }

    function rolar(p) {
      alvoMorf = p;
      if (!rodando) { morf = p; desenhar(0); }
    }

    function medir() {
      W = palco.clientWidth; H = palco.clientHeight;
      dpr = densidade();
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // No celular o texto sai de cena e o desenho fica no meio da tela; no computador, no lugar do globo.
      if (W <= 760) {
        R = Math.min(W * 0.38, 200); cx = W * 0.6; cy = Math.min(H * 0.27, 240);
        celular.a = Math.min(H * 0.64, W * 1.3); celular.x = W / 2; celular.y = H * 0.5;
      } else {
        R = Math.min(H * 0.36, W * 0.24); cx = W * 0.72; cy = H * 0.5;
        celular.a = Math.min(H * 0.7, R * 2.2); celular.x = cx; celular.y = H * 0.48;
      }
      celular.l = celular.a * 0.48;
      gerar();
    }

    function desenhar(t) {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      const ay = giro + inclY, ax = -0.28 + inclX;
      const cY = Math.cos(ay), sY = Math.sin(ay), cX = Math.cos(ax), sX = Math.sin(ax);
      const base = Math.max(W <= 760 ? 2.3 : 1.9, R / 70);
      const tamCelular = Math.max(3.8, base * 0.95);
      resp = rodando ? Math.sin(t * 0.0006) * 0.012 : 0;
      const fuga = rodando && (ponteiro.dentro || restoFuga);
      // Abre um círculo em volta do cursor; no desenho do celular, menor, para as linhas só se curvarem.
      const raio = R * (0.3 - 0.1 * morf), raio2 = raio * raio;
      let maiorFuga = 0;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const x1 = p.x * cY - p.z * sY;
        const z1 = p.x * sY + p.z * cY;
        const y2 = p.y * cX - z1 * sX;
        const z2 = p.y * sX + z1 * cX;
        const esc = (D / (D - z2)) * (1 + resp);
        const prof = (z2 + 1) * 0.5;
        let x = cx + x1 * R * esc, y = cy + y2 * R * esc;
        let tam = base * p.s * (0.55 + prof * 1.05) * esc;
        let alfa = 0.1 + Math.pow(prof, 1.7) * 0.85;
        if (morf > 0) {
          const a = alvos[i];
          const q = limitar((morf - a.d) / 0.66, 0, 1);
          if (q > 0) {
            const e = suave(q), o = Math.sin(Math.PI * e) * a.amp;
            x += (celular.x + a.x - x) * e + a.ox * o;
            y += (celular.y + a.y - y) * e + a.oy * o;
            tam += (tamCelular - tam) * e;
            alfa += (a.luz - alfa) * e;
          }
        }
        if (fuga) {
          let ax = 0, ay = 0;
          if (ponteiro.dentro) {
            const dx = x - ponteiro.x, dy = y - ponteiro.y, d2 = dx * dx + dy * dy;
            if (d2 < raio2 && d2 > 0.01) {
              const d = Math.sqrt(d2), e = ((raio - d) * 0.75) / d;
              ax = dx * e; ay = dy * e;
            }
          }
          // Foge rápido e volta devagar.
          const k = ax * ax + ay * ay > fx[i] * fx[i] + fy[i] * fy[i] ? kSai : kVolta;
          fx[i] += (ax - fx[i]) * k; fy[i] += (ay - fy[i]) * k;
          x += fx[i]; y += fy[i];
          maiorFuga = Math.max(maiorFuga, Math.abs(fx[i]) + Math.abs(fy[i]));
        }
        ctx.globalAlpha = alfa;
        ctx.drawImage(sprite, x - tam / 2, y - tam / 2, tam, tam);
      }
      // Anel em outro plano, girando ao contrário, para dar profundidade. Na página, ele se apaga.
      const ga = -giro * 1.7, iA = 1.18 + inclX * 0.6;
      const cA = Math.cos(iA), sA = Math.sin(iA), cG = Math.cos(inclY), sG = Math.sin(inclY);
      if (fuga) restoFuga = maiorFuga > 0.05;
      const fica = 1 - limitar(morf * 2, 0, 1);
      for (let i = 0; fica > 0 && i < anel.length; i++) {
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
        ctx.globalAlpha = (0.06 + prof * 0.5) * fica;
        ctx.drawImage(sprite, cx + x2 * R * esc - tam / 2, cy + y2 * R * esc - tam / 2, tam, tam);
      }
      mensagens(t, cY, sY, cX, sX, base);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    function conferirQuadros(t) {
      if (!inicioContagem) { inicioContagem = t + 800; contagem = 0; custo = 0; return; }
      if (t < inicioContagem) { custo = 0; return; }
      contagem++;
      if (t - inicioContagem < 2000) return;
      const fps = (contagem * 1000) / (t - inicioContagem), parte = custo / (t - inicioContagem);
      inicioContagem = t; contagem = 0; custo = 0;
      // Só rebaixa com duas medições lentas seguidas: uma engasgada (outra aba, um carregamento) não tira o anel para sempre.
      // No toque, lento é ficar abaixo de dois terços do ritmo pretendido; com o teto de 60, abaixo de 45.
      // Também é lento o desenho que passa de 25% do tempo a 60 quadros (18% a 30): o celular aguenta os quadros, mas o
      // processador inteiro fica perto do dobro disso, ele esquenta e a rolagem perde folga.
      lentas = fps < (nivel === 'cheio' || (toque && !teto) ? 45 : toque ? (teto === 2 ? 14 : 20) : 26)
        || (toque && teto < 2 && parte > (teto ? 0.18 : 0.25)) ? lentas + 1 : 0;
      if (lentas < 2) return;
      lentas = 0;
      // No toque, antes de parar, o teto desce: 30 quadros com menos pixels, depois 20.
      if (toque && teto < 2) { teto++; if (teto === 1) medir(); }
      else if (nivel === 'cheio') { nivel = 'leve'; medir(); }
      else if (nivel === 'leve') { nivel = 'parado'; ligar(); desenhar(0); }
    }

    function passo(t) {
      if (!rodando) return;
      const minimo = passoMin();
      if (minimo && ultimo && t - ultimo < minimo) { quadro = requestAnimationFrame(passo); return; }
      const dt = Math.min(0.05, (t - (ultimo || t)) / 1000);
      ultimo = t;
      giro += dt * 0.13;
      const k = 1 - Math.pow(0.04, dt);
      inclX += (alvoX - inclX) * k;
      inclY += (alvoY - inclY) * k;
      // A rolagem do mouse anda aos saltos; o desenho alcança a rolagem em pouco mais de um décimo de segundo.
      morf += (alvoMorf - morf) * (1 - Math.pow(0.0004, dt));
      if (Math.abs(alvoMorf - morf) < 0.001) morf = alvoMorf;
      kSai = 1 - Math.pow(0.00005, dt); kVolta = 1 - Math.pow(0.03, dt);
      const antes = performance.now();
      desenhar(t);
      custo += performance.now() - antes;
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
      if (deve && !rodando) { rodando = true; ultimo = 0; inicioContagem = 0; proxima = performance.now() + 900; quadro = requestAnimationFrame(passo); }
      else if (!deve && rodando) { rodando = false; cancelAnimationFrame(quadro); desenhar(0); }
    }

    palco.addEventListener('pointermove', (e) => {
      const r = palco.getBoundingClientRect();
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
    palco.addEventListener('pointerleave', sair);
    palco.addEventListener('pointercancel', sair);
    palco.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') sair(); });

    new IntersectionObserver((ent) => { visivel = ent[ent.length - 1].isIntersecting; ligar(); }).observe(palco);
    document.addEventListener('visibilitychange', ligar);
    let espera = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(espera);
      espera = requestAnimationFrame(() => { medir(); if (!rodando) desenhar(0); });
    }).observe(palco);

    // Onde o celular está na tela agora, para os pontos da virada saírem dele.
    function celularNaTela() {
      if (!abertura.classList.contains('rolagem')) return null;
      const r = palco.getBoundingClientRect();
      return { x: r.left + celular.x - celular.l / 2, y: r.top + celular.y - celular.a / 2, l: celular.l, a: celular.a };
    }

    medir();
    desenhar(0);
    return { ligar, rolar, celularNaTela };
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
      curso: 0, fatia: 1, alturaPolegar: '', ciclo: null, volta: null
    }));
    // Altura da página e da janela, medidas só quando mudam: lidas a cada quadro, faziam o navegador recalcular a página.
    function medirJanela(g) {
      const alta = Math.max(1, g.img.offsetHeight), tela = g.tela.clientHeight;
      const curso = Math.max(0, alta - tela);
      g.fatia = Math.min(1, tela / alta);
      const h = (g.fatia * 100).toFixed(2) + '%';
      if (h !== g.alturaPolegar) g.polegar.style.height = g.alturaPolegar = h;
      if (Math.abs(curso - g.curso) < 1) return;
      g.curso = curso;
      // Mudou no meio da descida: volta ao topo e recomeça com a medida nova. Sem medida antes, a descida não tinha começado.
      if (g.ciclo) devolver(g);
      else if (g === paginas[ativo]) ligar();
    }
    paginas.forEach((g) => g.img.addEventListener('load', () => medirJanela(g)));
    let modo = '', distancia = 0, centros = [], naTela = false;
    let posicao = 0, sobMouse = -1, comFoco = -1, ativo = -1;

    function medir() {
      paginas.forEach(medirJanela);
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
      const antes = paginas[ativo];
      ativo = k;
      itens.forEach((li, i) => li.classList.toggle('ativo', i === k));
      if (antes) devolver(antes);
      if (k >= 0) { carregar(k); carregar(k + 1); }
      ligar();
    }

    const deveDescer = () => ativo >= 0 && naTela && !document.hidden;
    const imgEm = (pos) => 'translate3d(0,' + (-pos).toFixed(1) + 'px,0)';
    const polegarEm = (g, pos) => 'translate3d(0,' + (g.curso ? (pos / g.curso) * ((1 - g.fatia) / g.fatia) * 100 : 0).toFixed(2) + '%,0)';
    // Onde a página está agora: quem a move é o navegador, e o JavaScript pergunta a ele.
    const posAtual = (g) => { const m = getComputedStyle(g.img).transform; return m && m !== 'none' ? -new DOMMatrixReadOnly(m).m42 : 0; };
    function parar(g) {
      for (const par of [g.ciclo, g.volta]) if (par) par.forEach((a) => a.cancel());
      g.ciclo = g.volta = null;
    }
    // A página que sai de foco volta ao topo, rápida no começo e mansa no fim.
    function devolver(g) {
      const pos = posAtual(g);
      parar(g);
      if (pos < 0.5) return;
      const opc = { duration: 1400, easing: 'cubic-bezier(.16,1,.3,1)' };
      g.volta = [g.img.animate([{ transform: imgEm(pos) }, { transform: imgEm(0) }], opc), g.polegar.animate([{ transform: polegarEm(g, pos) }, { transform: polegarEm(g, 0) }], opc)];
      g.volta[0].onfinish = () => { g.volta = null; ligar(); };
    }

    // Desce devagar até o fim da página, para um pouco, volta ao topo e recomeça. É uma animação do próprio
    // navegador: movida pelo JavaScript a cada quadro, ocupava metade do celular fraco.
    function comecar(g) {
      const c = g.curso;
      if (!c) return;
      // Acelera até a velocidade máxima em 2/3 de segundo (a curva t² é a do movimento acelerado) e segue nela.
      const maxima = Math.max(150, c / 12), acel = maxima * 1.5;
      const dAcel = Math.min(c, maxima * maxima / acel / 2), tAcel = Math.sqrt(2 * dAcel / acel), tReta = (c - dAcel) / maxima;
      const espera = 0.8, fim = 1.6, volta = 1.4, total = espera + tAcel + tReta + fim + volta;
      const quadros = (em) => [
        { offset: 0, transform: em(0) },
        { offset: espera / total, transform: em(0), easing: 'cubic-bezier(.333,0,.667,.333)' },
        { offset: (espera + tAcel) / total, transform: em(dAcel) },
        { offset: (espera + tAcel + tReta) / total, transform: em(c) },
        { offset: (espera + tAcel + tReta + fim) / total, transform: em(c), easing: 'cubic-bezier(.16,1,.3,1)' },
        { offset: 1, transform: em(0) }
      ];
      const opc = { duration: total * 1000, iterations: Infinity };
      g.ciclo = [g.img.animate(quadros(imgEm), opc), g.polegar.animate(quadros((pos) => polegarEm(g, pos)), opc)];
    }

    // Fora da tela ou com a aba escondida, a descida pausa onde está.
    function ligar() {
      const g = paginas[ativo];
      if (!g) return;
      if (!deveDescer()) { if (g.ciclo) g.ciclo.forEach((a) => a.pause()); return; }
      if (g.ciclo) g.ciclo.forEach((a) => a.play());
      else if (!g.volta) comecar(g);
    }

    function modos() {
      modo = reduz ? '' : innerWidth > 760 && innerHeight >= 560 ? 'presa' : 'lado';
      secao.classList.toggle('presa', modo === 'presa');
      secao.classList.toggle('lado', modo === 'lado');
      trilho.style.transform = '';
      paginas.forEach((g) => { if (modo) { if (g.ciclo) devolver(g); } else parar(g); });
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
  // A corrida é uma animação do próprio navegador: movida pelo JavaScript a cada quadro, ela ocupava o celular fraco
  // tanto quanto o globo. O JavaScript só entra durante o empurrão, mudando a velocidade.
  const faixa = (() => {
    const caixa = $('.faixa');
    const trilho = $('.faixa-trilho', caixa);
    const pecas = trilho.children;
    let ciclo = 0, vel = 0, anim = null, empurrao = 0, rolagem = scrollY, naTela = false, ultimo = 0, quadro = 0;
    // O trilho tem os nomes duas vezes: andar a distância entre a primeira peça e a sua cópia fecha o laço sem emenda.
    function montar() {
      if (reduz) return;
      const c = pecas[pecas.length / 2].getBoundingClientRect().left - pecas[0].getBoundingClientRect().left;
      const v = innerWidth > 760 ? 46 : 26;
      if (!c || (anim && Math.abs(c - ciclo) < 0.5 && v === vel)) return;
      // Recomeça do mesmo ponto: a fonte que chega ou a tela que gira não dão salto.
      const fase = anim ? (anim.currentTime % (ciclo / vel * 1000)) / (ciclo / vel * 1000) : 0;
      if (anim) anim.cancel();
      ciclo = c; vel = v;
      const dur = ciclo / vel * 1000;
      anim = trilho.animate([{ transform: 'translate3d(0,0,0)' }, { transform: 'translate3d(' + (-ciclo) + 'px,0,0)' }], { duration: dur, iterations: Infinity });
      // Mil voltas adiante: o empurrão para trás, da rolagem para cima, nunca chega ao começo da animação.
      anim.currentTime = (1000 + fase) * dur;
      ligar();
    }
    function soltar(t) {
      const dt = Math.min(0.05, (t - (ultimo || t)) / 1000);
      ultimo = t;
      empurrao *= Math.pow(0.06, dt);
      if (Math.abs(empurrao) < 1) empurrao = 0;
      anim.updatePlaybackRate((vel + empurrao) / vel);
      quadro = empurrao ? requestAnimationFrame(soltar) : 0;
    }
    function ligar() {
      if (reduz) {
        if (anim) { anim.cancel(); anim = null; }
        cancelAnimationFrame(quadro); quadro = 0; empurrao = 0;
        return;
      }
      if (!anim) return montar();
      if (naTela && !document.hidden) anim.play(); else anim.pause();
    }
    addEventListener('scroll', () => {
      const dy = scrollY - rolagem;
      rolagem = scrollY;
      if (!anim || anim.playState !== 'running') return;
      empurrao = limitar(empurrao + dy * 1.2, -900, 1400);
      if (!quadro) { ultimo = 0; quadro = requestAnimationFrame(soltar); }
    }, { passive: true });
    new IntersectionObserver((ent) => { naTela = ent[ent.length - 1].isIntersecting; ligar(); }).observe(caixa);
    document.addEventListener('visibilitychange', ligar);
    // A Archivo chega depois do primeiro desenho e muda a largura dos nomes; a tela que passa de 760 muda a velocidade.
    new ResizeObserver(montar).observe(trilho);
    addEventListener('resize', montar);
    montar();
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

  /* ---------- Virada: os pontos saem do celular e pousam em cada palavra quando ela acende ---------- */
  // Tudo depende só de P, a rolagem medida em palavras: a palavra i acende em P = i + 0,5. Antes da virada prender,
  // P vem de -3 a 0, e é aí que os primeiros pontos saem do celular que está subindo.
  const pontosVirada = (() => {
    const canvas = $('.pontos-virada', virada);
    const ctx = canvas.getContext('2d');
    const palcoVirada = $('.virada-palco', virada);
    const porPalavra = toque || innerWidth <= 760 ? 5 : 7;
    const pontos = [];
    palavras.forEach((_, i) => {
      for (let j = 0; j < porPalavra; j++) {
        // Onde pousa dentro da palavra, de onde sai no celular, um atraso próprio e para que lado a curva abre.
        pontos.push({ i, px: Math.random(), py: 0.3 + Math.random() * 0.45, sx: Math.random(), sy: Math.random(), d: Math.random() * 0.5 - 0.35, lado: (Math.random() - 0.5) * 220 });
      }
    });
    let caixas = [], W = 0, H = 0, P = -9, alvoP = -9, quadro = 0, ultimo = 0, rodando = false;

    function medir() {
      const pr = palcoVirada.getBoundingClientRect();
      caixas = palavras.map((w) => { const r = w.getBoundingClientRect(); return { x: r.left - pr.left, y: r.top - pr.top, w: r.width, h: r.height }; });
      const dpr = densidade();
      W = innerWidth; H = innerHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function desenhar() {
      ctx.clearRect(0, 0, W, H);
      const pr = palcoVirada.getBoundingClientRect(), cel = globo.celularNaTela();
      const tam = toque || W <= 760 ? 3.8 : 4.4, rastro = Math.min(0.08, Math.abs(alvoP - P) * 0.12);
      ctx.strokeStyle = 'rgb(236,242,247)';
      ctx.lineCap = 'round';
      ctx.lineWidth = 1;
      for (let k = 0; k < pontos.length; k++) {
        // Desce durante duas palavras e meia de rolagem, pousa na palavra ainda apagada e fica até ela acender;
        // aí se apaga, e a luz passa a ser a da palavra.
        const q = pontos[k], pouso = q.i - 0.4 + q.d, acende = q.i + 0.5;
        const v = limitar((P - pouso) / 2.5 + 1, 0, 1);
        if (v <= 0) continue;
        const alfa = v < 1 ? Math.min(1, v * 5) : 1 - limitar((P - acende) / 0.8, 0, 1);
        if (alfa <= 0) continue;
        const c = caixas[q.i];
        const lx = pr.left + c.x + q.px * c.w, ly = pr.top + c.y + q.py * c.h;
        let sx, sy;
        if (cel) { sx = cel.x + q.sx * cel.l; sy = Math.max(cel.y + q.sy * cel.a, -40 - q.sy * 160); }
        else { sx = lx + q.lado; sy = -40 - q.sy * 160; }
        const qx = (sx + lx) / 2 + q.lado * 0.5, qy = (sy + ly) / 2;
        const pos = (s) => { const a = (1 - s) * (1 - s), b = 2 * (1 - s) * s, e = s * s; tela.x = a * sx + b * qx + e * lx; tela.y = a * sy + b * qy + e * ly; };
        const s = suave(v);
        if (v < 1 && rastro > 0.002) {
          // Rastro só em movimento: com a rolagem parada ele ficava congelado no ar como um risco.
          ctx.globalAlpha = 0.3 * alfa;
          tracar(ctx, pos, suave(Math.max(0, v - rastro)), s, 4);
        }
        pos(s);
        ctx.globalAlpha = 0.95 * alfa;
        ctx.drawImage(sprite, tela.x - tam / 2, tela.y - tam / 2, tam, tam);
        if (v >= 1) {
          // Pousado: um brilho em volta, para se ver sobre a palavra cinza.
          const t2 = tam * 3.2;
          ctx.globalAlpha = 0.28 * alfa;
          ctx.drawImage(sprite, tela.x - t2 / 2, tela.y - t2 / 2, t2, t2);
        }
      }
      ctx.globalAlpha = 1;
    }

    function passo(t) {
      const dt = Math.min(0.05, (t - (ultimo || t)) / 1000);
      ultimo = t;
      // A rolagem do mouse anda aos saltos; os pontos alcançam a rolagem em pouco mais de um décimo de segundo.
      P += (alvoP - P) * (1 - Math.pow(0.0008, dt));
      if (Math.abs(alvoP - P) < 0.002) P = alvoP;
      desenhar();
      if (P !== alvoP) quadro = requestAnimationFrame(passo);
      else rodando = false;
    }

    // Chamada a cada rolagem: só trabalha com a virada na tela e a rolagem ligada.
    function rolar() {
      const vh = innerHeight, rv = virada.getBoundingClientRect();
      const ativo = virada.classList.contains('rolagem') && rv.top < vh && rv.bottom > 0;
      canvas.hidden = !ativo;
      if (!ativo) { cancelAnimationFrame(quadro); rodando = false; return; }
      if (!caixas.length) medir();
      const e = limitar(1 - rv.top / vh, 0, 1);
      const p = Math.min(1.3, Math.max(0, -rv.top / Math.max(1, virada.offsetHeight - vh) * 1.3));
      alvoP = p * palavras.length + (e - 1) * 3;
      if (P < -8) P = alvoP;
      if (!rodando) { rodando = true; ultimo = 0; quadro = requestAnimationFrame(passo); }
    }

    // Tamanho da tela ou das palavras mudou (fonte carregada, giro do celular, rolagem ligada ou desligada).
    function remedir() { caixas = []; rolar(); }
    addEventListener('resize', remedir);
    if (document.fonts) document.fonts.ready.then(remedir);
    return { rolar, remedir };
  })();

  /* ---------- Fechamento: pontos espalhados mandam mensagens para o botão do WhatsApp ---------- */
  const pontosFim = (() => {
    const secao = $('.fim');
    const canvas = $('.fim-pontos', secao);
    const ctx = canvas.getContext('2d');
    const botao = $('.botao-grande', secao);
    const formulario = $('.formulario', secao);
    // O botão e o link do Instagram contam um por um: no celular, o vão ao lado deles é o único lugar perto do botão.
    const textos = [$('h2', secao), $('.fim-chamada > p', secao), $('.fim-acoes .link-seco', secao)];
    const evitar = [...textos, botao];
    let W = 0, H = 0, pts = [], msgs = [], pulsos = [], proxima = 0, acesoEm = -1e9, alvo = null, letras = [];
    let naTela = false, rodando = false, ultimo = 0, quadro = 0;

    function medir() {
      const sr = secao.getBoundingClientRect(), b = botao.getBoundingClientRect();
      alvo = { x: b.left - sr.left, y: b.top - sr.top, l: b.width, a: b.height };
      // Só até o formulário: ali estão o título e o botão, e o desenho não precisa cobrir a seção inteira.
      const w = secao.clientWidth, h = Math.round(formulario.getBoundingClientRect().top - sr.top);
      // A prévia da mensagem aumenta a seção embaixo; sem mudar o tamanho daqui, os pontos ficam onde estão.
      if (w === W && h === H) return;
      W = w; H = h;
      const dpr = densidade();
      canvas.style.height = H + 'px';
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Os pontos ficam nos espaços vazios, longe do título, do texto e dos botões.
      const caixa = (el, f) => { const r = el.getBoundingClientRect(); return { x0: r.left - sr.left - f, y0: r.top - sr.top - f, x1: r.right - sr.left + f, y1: r.bottom - sr.top + f }; };
      const fora = evitar.map((el) => caixa(el, 28));
      letras = textos.map((el) => caixa(el, 8));
      const n = W <= 760 ? 34 : 64;
      pts = [];
      for (let tentativa = 0; pts.length < n && tentativa < n * 30; tentativa++) {
        const x = 16 + Math.random() * (W - 32), y = 24 + Math.random() * (H - 48);
        if (fora.some((c) => x > c.x0 && x < c.x1 && y > c.y0 && y < c.y1)) continue;
        pts.push({ x, y, s: 0.6 + Math.random() * 0.7, f: Math.random() * Math.PI * 2, brilhou: -1e9 });
      }
      // Os mais perto do botão vêm primeiro: as mensagens saem deles, e os de longe cruzariam o título.
      const bx = alvo.x + alvo.l / 2, by = alvo.y + alvo.a / 2;
      pts.sort((p, q) => Math.hypot(p.x - bx, p.y - by) - Math.hypot(q.x - bx, q.y - by));
      msgs = [];
    }

    // Caminho de um ponto até a borda do botão mais perto dele: o botão fica por cima do desenho, e o risco entra nele.
    function caminho(q, lado) {
      const tx = limitar(q.x, alvo.x + alvo.a / 2, alvo.x + alvo.l - alvo.a / 2), ty = limitar(q.y, alvo.y, alvo.y + alvo.a);
      return { ox: q.x, oy: q.y, tx, ty, qx: (q.x + tx) / 2 - (ty - q.y) * lado, qy: (q.y + ty) / 2 + (tx - q.x) * lado, d: Math.hypot(tx - q.x, ty - q.y) };
    }
    const posicao = (m) => (s) => {
      const a = (1 - s) * (1 - s), b = 2 * (1 - s) * s, c = s * s;
      tela.x = a * m.ox + b * m.qx + c * m.tx; tela.y = a * m.oy + b * m.qy + c * m.ty;
    };
    // Risco que passa por cima do título, da frase ou do link do Instagram atrapalha a leitura, e o que sai do desenho
    // some atrás do formulário: esses não saem.
    function livre(m) {
      const pos = posicao(m);
      for (let s = 0; s <= 1; s += 1 / 24) {
        pos(s);
        if (tela.x < 4 || tela.x > W - 4 || tela.y < 4 || tela.y > H - 4) return false;
        if (letras.some((c) => tela.x > c.x0 && tela.x < c.x1 && tela.y > c.y0 && tela.y < c.y1)) return false;
      }
      return true;
    }

    function lancar(t) {
      proxima = t + 1500 + Math.random() * 1500;
      for (let tentativa = 0; tentativa < 6; tentativa++) {
        const q = pts[(Math.random() * Math.ceil(pts.length * 0.45)) | 0];
        if (!q) return;
        const m = caminho(q, Math.random() < 0.5 ? -0.25 : 0.25);
        if (m.d < (W <= 760 ? 40 : 60) || !livre(m)) continue;
        q.brilhou = t;
        m.ini = t; m.dur = 1100 + m.d * 1.1; m.chegou = false;
        msgs.push(m);
        return;
      }
    }

    function desenhar(t) {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgb(236,242,247)';
      ctx.lineCap = 'round';
      const base = W <= 760 ? 3.4 : 4;
      for (let i = 0; i < pts.length; i++) {
        // Cintila devagar; quem acabou de mandar mensagem acende.
        const q = pts[i], k = Math.max(0, 1 - (t - q.brilhou) / 900), tam = base * q.s * (1 + k * 0.8);
        ctx.globalAlpha = (rodando ? 0.35 + 0.22 * Math.sin(t * 0.0012 + q.f) : 0.45) + k * 0.4;
        ctx.drawImage(sprite, q.x - tam / 2, q.y - tam / 2, tam, tam);
      }
      if (!rodando) {
        // Sem animação: dois caminhos fixos até o botão contam a mesma história.
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.22;
        let feitos = 0;
        for (let i = 0; i < pts.length && feitos < 2; i++) {
          const m = caminho(pts[i], 0.25);
          if (m.d >= (W <= 760 ? 60 : 110) && livre(m)) { tracar(ctx, posicao(m), 0, 1, 32); feitos++; }
        }
      }
      for (let i = msgs.length - 1; i >= 0; i--) {
        const m = msgs[i], u = (t - m.ini) / m.dur;
        if (u > 1.6) { msgs.splice(i, 1); continue; }
        if (riscoDeLuz(ctx, posicao(m), u, 1, base * 3) && !m.chegou) { m.chegou = true; acesoEm = t; pulsos.push(t); }
      }
      // O botão recebe: um brilho em volta e um contorno que se abre e some.
      const kb = rodando ? Math.max(0, 1 - (t - acesoEm) / 800) : 0;
      if (kb > 0) {
        ctx.globalAlpha = 0.5 * kb;
        ctx.drawImage(sprite, alvo.x - alvo.l / 2, alvo.y - alvo.a / 2, alvo.l * 2, alvo.a * 2);
      }
      ctx.lineWidth = 1;
      for (let i = pulsos.length - 1; i >= 0; i--) {
        const p = (t - pulsos[i]) / 1000;
        if (!rodando || p >= 1) { pulsos.splice(i, 1); continue; }
        if (!ctx.roundRect) continue;
        const e = (1 - Math.pow(1 - p, 3)) * 18;
        ctx.globalAlpha = 0.55 * Math.pow(1 - p, 1.5);
        ctx.beginPath(); ctx.roundRect(alvo.x - e, alvo.y - e, alvo.l + 2 * e, alvo.a + 2 * e, alvo.a / 2 + e); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    function passo(t) {
      if (!rodando) return;
      // O mesmo teto do globo, lido a cada quadro porque o globo pode tê-lo baixado.
      const minimo = passoTeto();
      if (minimo && ultimo && t - ultimo < minimo) { quadro = requestAnimationFrame(passo); return; }
      ultimo = t;
      if (t >= proxima && msgs.length < 2) lancar(t);
      desenhar(t);
      quadro = requestAnimationFrame(passo);
    }

    function ligar() {
      const deve = !reduz && naTela && !document.hidden;
      if (deve && !rodando) { rodando = true; ultimo = 0; proxima = performance.now() + 700; quadro = requestAnimationFrame(passo); }
      else if (!deve && rodando) { rodando = false; cancelAnimationFrame(quadro); }
      if (!rodando) desenhar(0);
    }

    new IntersectionObserver((ent) => { naTela = ent[ent.length - 1].isIntersecting; ligar(); }).observe(canvas);
    document.addEventListener('visibilitychange', ligar);
    let espera = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(espera);
      espera = requestAnimationFrame(() => { medir(); if (!rodando) desenhar(0); });
    }).observe(secao);
    medir();
    // Os pontos que seguem a página, ao chegar no botão, acendem o mesmo brilho e o mesmo contorno das mensagens.
    function receber() {
      if (!rodando) return;
      acesoEm = performance.now(); pulsos.push(acesoEm);
    }
    return { ligar, receber };
  })();

  /* ---------- Depois da virada: pontos que pousam na borda do que se lê e levam ao WhatsApp ---------- */
  // Nascem da última palavra da virada e pousam no fim de título, no canto de cartão e na ponta de botão. Pousados,
  // são elementos da página e rolam junto sem custo; só o voo de um lugar ao outro é desenhado, com o risco de luz,
  // e o desenho para quando o último chega. Com a rolagem parada, nada roda.
  const pontosPagina = (() => {
    const N = toque || innerWidth <= 760 ? 6 : 7;
    const camada = document.createElement('div');
    camada.className = 'pontos-pagina';
    const canvas = document.createElement('canvas');
    canvas.className = 'riscos-pagina';
    canvas.hidden = true;
    [camada, canvas].forEach((el) => { el.setAttribute('aria-hidden', 'true'); document.body.append(el); });
    const ctx = canvas.getContext('2d');
    const final = $('.fim .botao-grande');
    const secoes = $$('main > section');
    const faixaEl = $('.faixa');
    const titulos = $$('main h2');
    // O passo de Como funciona não tem caixa, só a linha de baixo: o canto dele era um ponto solto na ponta da linha.
    const linhas = $$('.virada-texto p, .virada-nota, .publico-frase, .fim-chamada > p, .passo h3, .passo-texto p');
    const cartoes = $$('.publico, .janela, .item, .conversa');
    const botoes = $$('main .botao, .conversa-convite, .botao-form');
    const JUNTA = '.publico, .trabalho, .item, .conversa, main .botao, .conversa-convite';
    const pts = Array.from({ length: N }, () => {
      const el = document.createElement('span');
      el.className = 'pp'; el.hidden = true;
      camada.append(el);
      return { el, casa: camada, x: 0, y: 0, voo: null, sumindo: null };
    });
    let ativo = false, modo = 'pousado', foco = null, espera = 0, soltar = 0, rolouEm = 0, largura = innerWidth, tocando = false;
    let voos = [], quadro = 0, W = 0, H = 0, textos = [];

    const T = (x, y, k) => 'translate(' + x.toFixed(1) + 'px, ' + y.toFixed(1) + 'px)' + (k ? ' scale(' + k + ')' : '');
    const caixa = (el) => el.getBoundingClientRect();
    const raio = (el) => parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    // Pousado, o ponto mora na peça que se move com o que ele marca: o cartão ou o trilho da galeria, o palco preso
    // da seção, ou a camada da página. Assim nem o palco preso nem a galeria passam por baixo dele.
    function casaDe(el) {
      const t = el.closest('.trabalho, .trabalhos-trilho');
      if (t) return t;
      const palco = el.closest('.virada-palco, .trabalhos-palco, .como-palco');
      return palco && getComputedStyle(palco).position === 'sticky' ? palco : camada;
    }

    // As linhas de texto perto da tela, para nenhum ponto pousar nem riscar em cima delas.
    const intervalo = document.createRange();
    function medirTextos() {
      const vh = innerHeight;
      textos = [];
      for (const secao of secoes) {
        const r = caixa(secao);
        if (r.bottom < -vh / 2 || r.top > vh * 1.5) continue;
        const andar = document.createTreeWalker(secao, NodeFilter.SHOW_TEXT);
        while (andar.nextNode()) {
          if (!andar.currentNode.data.trim()) continue;
          intervalo.selectNodeContents(andar.currentNode);
          for (const c of intervalo.getClientRects()) if (c.width > 0 && c.bottom > -vh / 2 && c.top < vh * 1.5) textos.push(c);
        }
      }
      // A faixa corre de lado: a caixa inteira conta como texto.
      if (faixaEl) textos.push(caixa(faixaEl));
    }
    const sobreTexto = (x, y, f) => textos.some((c) => x > c.left - f && x < c.right + f && y > c.top - f && y < c.bottom + f);

    // Logo depois da última letra do texto, na altura de um ponto final. Só a última linha: no meio do parágrafo, o
    // ponto parecia pontuação fora do lugar.
    function fimDoTexto(el) {
      intervalo.selectNodeContents(el);
      const ls = [];
      for (const r of intervalo.getClientRects()) {
        if (r.width < 1) continue;
        const l = ls.find((o) => r.top < o.bottom - 2 && r.bottom > o.top + 2);
        if (l) { l.right = Math.max(l.right, r.right); l.top = Math.min(l.top, r.top); l.bottom = Math.max(l.bottom, r.bottom); }
        else ls.push({ top: r.top, bottom: r.bottom, right: r.right });
      }
      if (!ls.length) return [];
      const l = ls.reduce((a, b) => (b.top > a.top ? b : a)), alt = l.bottom - l.top;
      // Colado como um ponto final; texto que encosta na borda da tela fica sem ponto.
      return [{ x: l.right + Math.max(9, alt * 0.13), y: l.top + alt * 0.64 }];
    }
    // Contorno de um retângulo de cantos redondos, afastado o; devolve o ponto na fração u, no sentido do relógio.
    function contorno(r, raioR, o) {
      const x = r.left - o, y = r.top - o, l = r.width + 2 * o, a = r.height + 2 * o, R = Math.min(raioR + o, l / 2, a / 2);
      const sl = l - 2 * R, sa = a - 2 * R, q = (Math.PI * R) / 2, total = 2 * sl + 2 * sa + 4 * q;
      return (u) => {
        let d = (((u % 1) + 1) % 1) * total, t;
        if (d < sl) return { x: x + R + d, y }; d -= sl;
        if (d < q) { t = d / R; return { x: x + l - R + R * Math.sin(t), y: y + R - R * Math.cos(t) }; } d -= q;
        if (d < sa) return { x: x + l, y: y + R + d }; d -= sa;
        if (d < q) { t = d / R; return { x: x + l - R + R * Math.cos(t), y: y + a - R + R * Math.sin(t) }; } d -= q;
        if (d < sl) return { x: x + l - R - d, y: y + a }; d -= sl;
        if (d < q) { t = d / R; return { x: x + R - R * Math.sin(t), y: y + a - R + R * Math.cos(t) }; } d -= q;
        if (d < sa) return { x, y: y + a - R - d }; d -= sa;
        t = d / R; return { x: x + R - R * Math.cos(t), y: y + R - R * Math.sin(t) };
      };
    }

    // Todos os lugares bons na tela agora, os mais perto do meio dela primeiro.
    function lugares() {
      const cima = topo.offsetHeight + 14, baixo = innerHeight - 14, L = innerWidth;
      const centro = { x: L / 2, y: innerHeight * 0.48 };
      const cands = [];
      // O bloco que ainda vai aparecer (opacidade a caminho de 1) não recebe ponto: ele mudaria de lugar ao surgir.
      const visivel = (el) => { const r = caixa(el); return r.width && r.bottom > cima && r.top < baixo && +getComputedStyle(el).opacity > 0.98 ? r : null; };
      // Painel fechado e passo que ainda não é o da vez estão na página, mas não à vista.
      const escondido = (el) => el.closest('.publico:not(.aberto)') || (el.closest('.como.rolagem') && !el.closest('.passo.ativo'));
      const por = (el, lista, peso) => { const casa = casaDe(el); lista.forEach((c) => cands.push({ ...c, casa, peso })); };
      titulos.forEach((el) => { if (visivel(el)) por(el, fimDoTexto(el), 0); });
      linhas.forEach((el) => { if (!escondido(el) && visivel(el)) por(el, fimDoTexto(el), 1.6); });
      botoes.forEach((el) => {
        const r = visivel(el), y = r && r.top + r.height / 2;
        if (r) { por(el, [{ x: r.right, y }], 0.6); por(el, [{ x: r.left, y }], 0.8); por(el, [{ x: r.left + r.width / 2, y: r.top }], 1.2); }
      });
      cartoes.forEach((el) => {
        if (escondido(el)) return;
        const r = visivel(el);
        if (!r) return;
        const k = raio(el) * (1 - Math.SQRT1_2);
        por(el, [{ x: r.right - k, y: r.top + k }], 1); por(el, [{ x: r.left + k, y: r.top + k }], 1.3);
        por(el, [{ x: r.right - k, y: r.bottom - k }], 1.6); por(el, [{ x: r.left + k, y: r.bottom - k }], 1.8);
      });
      return cands.filter((c) => c.y > cima && c.y < baixo && c.x > 12 && c.x < L - 12 && !sobreTexto(c.x, c.y, 8))
        .map((c) => ({ ...c, nota: Math.hypot(c.x - centro.x, (c.y - centro.y) * 1.3) + c.peso * 140 }))
        .sort((a, b) => a.nota - b.nota);
    }
    // Dos lugares bons, n longe dos que já têm ponto (fixos) e longe uns dos outros.
    function vagas(bons, fixos, n) {
      const longe = (c, lista, d) => lista.every((o) => Math.hypot(o.x - c.x, o.y - c.y) > d);
      const escolhidas = [], espaco = innerWidth <= 760 ? 44 : 56;
      for (const c of bons) {
        if (!longe(c, fixos, 40)) continue;
        if (escolhidas.length === n) break;
        if (longe(c, escolhidas, espaco)) escolhidas.push(c);
      }
      // Faltou lugar, os que sobram esperam fora da tela: amontoados, três pontos depois de uma frase viravam reticências.
      return escolhidas;
    }

    // Caminho do voo, refeito a cada quadro a partir das peças de saída e de chegada: a página pode rolar no meio.
    function caminho(v) {
      const a = caixa(v.de.casa), b = caixa(v.para.casa);
      const ox = a.left + v.de.x, oy = a.top + v.de.y, tx = b.left + v.para.x, ty = b.top + v.para.y;
      const qx = (ox + tx) / 2 - (ty - oy) * v.lado, qy = (oy + ty) / 2 + (tx - ox) * v.lado;
      return (s) => {
        const a2 = (1 - s) * (1 - s), b2 = 2 * (1 - s) * s, c2 = s * s;
        tela.x = a2 * ox + b2 * qx + c2 * tx; tela.y = a2 * oy + b2 * qy + c2 * ty;
      };
    }
    // Onde o ponto está na tela agora; no meio do voo, a cabeça do risco.
    function ondeEsta(p) {
      const v = p.voo;
      if (v && v.saiu) {
        const u = Math.min(1, (performance.now() - v.ini) / v.dur);
        caminho(v)((1 - Math.cos(Math.PI * u)) / 2);
        return { x: tela.x, y: tela.y };
      }
      const r = caixa(p.casa);
      return { x: r.left + p.x, y: r.top + p.y };
    }
    // Para onde ele vai, ou onde está se não está voando.
    function destino(p) {
      if (!p.voo) return ondeEsta(p);
      const r = caixa(p.voo.para.casa);
      return { x: r.left + p.voo.para.x, y: r.top + p.voo.para.y, casa: p.voo.para.casa };
    }
    // A abertura da curva que menos cruza texto.
    function curvaLivre(o, x, y) {
      const sinal = Math.random() < 0.5 ? 1 : -1;
      let melhor = 0, menor = Infinity;
      for (const lado of [0.2, -0.2, 0.1, -0.1, 0.32, -0.32, 0]) {
        const qx = (o.x + x) / 2 - (y - o.y) * lado * sinal, qy = (o.y + y) / 2 + (x - o.x) * lado * sinal;
        let n = 0;
        for (let s = 0.1; s < 0.92; s += 0.08) {
          const a = (1 - s) * (1 - s), b = 2 * (1 - s) * s, c = s * s;
          if (sobreTexto(a * o.x + b * qx + c * x, a * o.y + b * qy + c * y, 2)) n++;
        }
        if (n < menor) { menor = n; melhor = lado * sinal; }
        if (!n) break;
      }
      return melhor;
    }

    function pousar(p, casa, x, y) {
      if (p.casa !== casa) { casa.append(p.el); p.casa = casa; }
      p.x = x; p.y = y;
      p.el.style.transform = T(x, y);
      p.el.hidden = false;
    }
    function tirar(v) {
      const i = voos.indexOf(v);
      if (i >= 0) voos.splice(i, 1);
      if (v.p.voo === v) v.p.voo = null;
    }
    // Voa da peça onde está até o lugar (x, y) da tela, que passa a ser medido a partir da casa.
    function voar(p, casa, x, y, atraso, aoChegar) {
      // Apagando, ele sai de onde estava, já escondido.
      if (p.sumindo) { p.sumindo.cancel(); p.sumindo = null; p.el.hidden = true; }
      let o = ondeEsta(p), de;
      const vh = innerHeight, vw = innerWidth;
      const solto = (p.voo && p.voo.saiu) || o.y < -40 || o.y > vh + 40 || o.x < -40 || o.x > vw + 40;
      if (solto) {
        // Quem ficou longe entra pela borda da tela, em vez de cruzar a página inteira.
        o = { x: limitar(o.x, -30, vw + 30), y: limitar(o.y, -30, vh + 30) };
        const rc = caixa(camada);
        de = { casa: camada, x: o.x - rc.left, y: o.y - rc.top };
      } else de = { casa: p.casa, x: p.x, y: p.y };
      if (p.voo) tirar(p.voo);
      const rc = caixa(casa), para = { casa, x: x - rc.left, y: y - rc.top }, d = Math.hypot(x - o.x, y - o.y);
      if (d < 2 && !p.el.hidden) { pousar(p, casa, para.x, para.y); return; }
      const v = { p, de, para, lado: curvaLivre(o, x, y), ini: performance.now() + (atraso || 0), dur: limitar(300 + d * 0.35, 350, 550), saiu: false, chegou: false, aoChegar };
      p.voo = v;
      voos.push(v);
      girar();
    }
    function chegar(v) {
      const p = v.p;
      v.chegou = true;
      if (p.voo === v) p.voo = null;
      pousar(p, v.para.casa, v.para.x, v.para.y);
      // A chegada acende o ponto: ele cresce e assenta.
      p.el.animate([{ transform: T(p.x, p.y, 0.2), opacity: 0.6 }, { transform: T(p.x, p.y, 1.9), opacity: 1, offset: 0.3 }, { transform: T(p.x, p.y, 1) }],
        { duration: 380, easing: 'cubic-bezier(.16, 1, .3, 1)' });
      if (v.aoChegar) v.aoChegar();
    }

    function girar() {
      if (quadro) return;
      if (W !== innerWidth || H !== innerHeight) {
        W = innerWidth; H = innerHeight;
        const dpr = densidade();
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      canvas.hidden = false;
      quadro = requestAnimationFrame(passo);
    }
    // O mesmo teto do globo e do fechamento, mas a espera fica fora do quadro: pedir quadro a cada 16 ms só para
    // pular acordava o celular fraco durante toda a rolagem.
    function proximo() {
      const minimo = passoTeto();
      quadro = minimo ? setTimeout(() => { quadro = requestAnimationFrame(passo); }, minimo - 14) : requestAnimationFrame(passo);
    }
    function passo() {
      quadro = 0;
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = 'rgb(236,242,247)';
      ctx.lineCap = 'round';
      const agora = performance.now();
      for (let i = voos.length - 1; i >= 0; i--) {
        const v = voos[i], u = (agora - v.ini) / v.dur;
        if (u < 0) continue;
        if (!v.saiu) { v.saiu = true; v.p.el.hidden = true; }
        // O rastro termina de se apagar em 1,6; em 1,45 já quase não se vê, e o desenho para antes.
        if (u > 1.45) { voos.splice(i, 1); continue; }
        if (riscoDeLuz(ctx, caminho(v), u, 1, 14) && !v.chegou) chegar(v);
      }
      ctx.globalAlpha = 1;
      if (voos.length) proximo();
      else { ctx.clearRect(0, 0, W, H); canvas.hidden = true; }
    }

    // Liga cada ponto ao lugar mais perto, um lugar por vez.
    function pares(lista, lugares) {
      const livres = lista.map((p) => ({ p, ...ondeEsta(p) })), res = [];
      for (const l of lugares) {
        if (!livres.length) break;
        let k = 0, dm = Infinity;
        livres.forEach((q, i) => { const d = Math.hypot(q.x - l.x, q.y - l.y); if (d < dm) { dm = d; k = i; } });
        res.push({ p: livres.splice(k, 1)[0].p, l });
      }
      return res;
    }
    // Em volta de uma peça, sem cruzar: ordena pontos e lugares pelo ângulo em volta do centro e acha o melhor giro.
    function distribuir(lugares, centro) {
      const ang = (q) => Math.atan2(q.y - centro.y, q.x - centro.x);
      const ps = pts.map((p) => ({ p, ...ondeEsta(p) })).sort((a, b) => ang(a) - ang(b));
      const ls = [...lugares].sort((a, b) => ang(a) - ang(b));
      let melhor = 0, menor = Infinity;
      for (let g = 0; g < N; g++) {
        let s = 0;
        for (let i = 0; i < N; i++) { const l = ls[(i + g) % N]; s += Math.hypot(l.x - ps[i].x, l.y - ps[i].y); }
        if (s < menor) { menor = s; melhor = g; }
      }
      return ps.map((q, i) => ({ p: q.p, l: ls[(i + melhor) % N] }));
    }

    function juntar(el) {
      foco = el; modo = 'junto';
      medirTextos();
      const alvo = el.matches('.trabalho') ? $('.janela', el) : el;
      const r = caixa(alvo), casa = casaDe(alvo), em = contorno(r, raio(alvo), alvo.matches('.botao, .conversa-convite') ? 9 : 5), fase = Math.random();
      const lugares = Array.from({ length: N }, (_, i) => em(fase + i / N));
      distribuir(lugares, { x: r.left + r.width / 2, y: r.top + r.height / 2 }).forEach(({ p, l }, i) => voar(p, casa, l.x, l.y, i * 20));
    }
    // No fechamento, todos vão para o botão do WhatsApp, um depois do outro, e ele pulsa a cada chegada.
    function irAoFinal() {
      if (modo === 'final') return;
      modo = 'final';
      const r = caixa(final), em = contorno(r, raio(final), 2);
      const lugares = Array.from({ length: N }, (_, i) => em(0.06 + i / N));
      distribuir(lugares, { x: r.left + r.width / 2, y: r.top + r.height / 2 }).forEach(({ p, l }, i) => voar(p, camada, l.x, l.y, i * 80, pontosFim.receber));
    }
    const finalNaTela = () => { const r = caixa(final); return r.top > topo.offsetHeight && r.bottom < innerHeight - 8; };

    // Com a rolagem parada: quem ainda está num lugar bom fica, e os outros voam, de cima para baixo, para os
    // lugares que entraram na tela. É a corrente da página.
    function assentar() {
      espera = 0;
      if (!ativo) return;
      // Dedo parado na tela ainda é rolagem: os pontos esperam ele soltar.
      if (tocando) { adiar(110); return; }
      medirTextos();
      if (foco) { juntar(foco); return; }
      if (finalNaTela()) { irAoFinal(); return; }
      const bons = lugares();
      // Fica quem ainda está num lugar bom. Só não estar em cima de texto não basta: no passo preso de Como funciona
      // o título muda embaixo do ponto, e ele ficava solto no vazio.
      const firme = (p) => {
        if (p.el.hidden && !p.voo) return false;
        const d = destino(p);
        return bons.some((c) => Math.hypot(c.x - d.x, c.y - d.y) < 6);
      };
      const ficam = modo === 'pousado' ? pts.filter(firme) : [];
      modo = 'pousado';
      const vao = pts.filter((p) => !ficam.includes(p));
      if (!vao.length) return;
      const fixos = ficam.map((p) => ({ ...destino(p), casa: (p.voo && p.voo.para.casa) || p.casa }));
      const ida = pares(vao, vagas(bons, fixos, vao.length)).sort((a, b) => a.l.y - b.l.y);
      ida.forEach(({ p, l }, i) => voar(p, l.casa, l.x, l.y, i * 40));
      // Sem lugar bom na tela, o ponto se apaga e espera: parado onde estava, ficava solto num vazio ou meio escondido
      // atrás do topo.
      vao.filter((p) => !ida.some((q) => q.p === p)).forEach((p) => apagar(p, 250));
    }
    function adiar(ms) { clearTimeout(espera); espera = setTimeout(assentar, ms); }

    function nascer() {
      ativo = true; modo = 'pousado'; foco = null;
      // Saem da última palavra, onde os pontos da virada acabaram de pousar; quem chega por um link vem do alto.
      const palavra = palavras[palavras.length - 1], w = caixa(palavra), casa = casaDe(palavra), rc = caixa(casa);
      const ali = w.bottom > 0 && w.top < innerHeight;
      pts.forEach((p, i) => {
        if (p.sumindo) { p.sumindo.cancel(); p.sumindo = null; }
        if (!p.el.hidden) return;
        if (p.casa !== casa) { casa.append(p.el); p.casa = casa; }
        p.x = (ali ? w.left + w.width * (0.2 + (0.6 * i) / N) : innerWidth * (0.2 + (0.6 * i) / N)) - rc.left;
        p.y = (ali ? w.top + w.height * 0.55 : -60) - rc.top;
      });
      clearTimeout(espera);
      assentar();
    }
    // Acima do fim da virada, os pontos se apagam devagar.
    function sumir() {
      ativo = false; foco = null;
      clearTimeout(espera); clearTimeout(soltar);
      voos.slice().forEach(tirar);
      pts.forEach((p) => apagar(p, 450));
    }
    function apagar(p, ms) {
      if (p.voo) tirar(p.voo);
      if (p.el.hidden || p.sumindo) return;
      const o = ondeEsta(p);
      if (reduz || o.y < -30 || o.y > innerHeight + 30 || o.x < -30 || o.x > innerWidth + 30) { p.el.hidden = true; return; }
      const a = p.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-out', fill: 'forwards' });
      p.sumindo = a;
      a.finished.then(() => { p.el.hidden = true; p.sumindo = null; a.cancel(); }).catch(() => {});
    }

    // Chamada a cada rolagem: os pontos existem do fim da virada para baixo.
    function rolar() {
      const vh = innerHeight, rv = caixa(virada);
      const p = limitar((-rv.top / Math.max(1, virada.offsetHeight - vh)) * 1.3, 0, 1);
      const depois = !reduz && virada.classList.contains('rolagem') && Math.round(p * palavras.length) === palavras.length;
      if (depois !== ativo) { if (depois) nascer(); else sumir(); return; }
      if (!ativo) return;
      rolouEm = performance.now();
      foco = null;
      clearTimeout(soltar);
      adiar(110);
    }

    // Mouse em cima de cartão ou botão: os pontos se juntam em volta. O navegador também avisa quando a página
    // rola por baixo do mouse parado; esse aviso não conta.
    document.addEventListener('pointerover', (e) => {
      if (e.pointerType !== 'mouse' || !ativo || performance.now() - rolouEm < 300) return;
      const el = e.target.closest(JUNTA);
      clearTimeout(soltar);
      if (el && el !== foco) juntar(el);
    });
    document.addEventListener('pointerout', (e) => {
      if (e.pointerType !== 'mouse' || !foco) return;
      const el = e.target.closest(JUNTA);
      if (!el || (e.relatedTarget && el.contains(e.relatedTarget))) return;
      clearTimeout(soltar);
      soltar = setTimeout(() => { if (foco === el) { foco = null; assentar(); } }, 280);
    });
    addEventListener('touchstart', () => { tocando = true; }, { passive: true });
    ['touchend', 'touchcancel'].forEach((tipo) => addEventListener(tipo, (e) => { tocando = e.touches.length > 0; }, { passive: true }));
    // No toque, o toque no cartão faz o mesmo, até a próxima rolagem.
    if (toque) document.addEventListener('click', (e) => {
      const el = ativo && e.target.closest(JUNTA);
      if (el && el !== foco) juntar(el);
    });
    // Painel que abre, conversa que cresce, tela que gira: o que estava pousado pode ter ficado fora do lugar, então
    // todos procuram lugar de novo (quem estava junto de um cartão volta para ele).
    const remedir = () => { if (!ativo) return; if (modo !== 'junto') modo = ''; adiar(200); };
    const observador = new ResizeObserver(remedir);
    [$('main'), ...$$('.publico, .item, .conversa')].forEach((el) => observador.observe(el));
    // Só a largura: no celular a altura muda quando a barra do navegador aparece e some durante a rolagem.
    addEventListener('resize', () => { if (innerWidth !== largura) { largura = innerWidth; remedir(); } });
    return { rolar };
  })();

  const como = $('.como');
  const passos = $$('.passo', como);
  const marcas = $$('.trilha span', como);
  const barras = $$('.trilha em', como);
  let passoAtual = -1;

  const conteudoAbertura = $('.abertura-conteudo', abertura);
  const veuAbertura = $('.abertura-veu', abertura);
  const luzAbertura = $('.abertura-luz', abertura);
  let textoAbertura = -1;
  // No celular o texto fica na frente do globo: sai de cena para o desenho da página ocupar a tela. O véu e a luz saem
  // junto: o véu escurecia a metade de baixo do desenho, e sem ele a luz virava uma faixa clara atrás do celular.
  function mostrarTextoAbertura(o) {
    if (o === textoAbertura) return;
    textoAbertura = o;
    conteudoAbertura.style.opacity = veuAbertura.style.opacity = luzAbertura.style.opacity = o < 1 ? o.toFixed(3) : '';
    conteudoAbertura.style.transform = o < 1 ? 'translate3d(0,' + ((o - 1) * 40).toFixed(1) + 'px,0)' : '';
    conteudoAbertura.style.visibility = o > 0 ? '' : 'hidden';
  }

  let rolagemLigada = false;
  function aplicarModos() {
    const comoLigado = !reduz && innerWidth > 760 && innerHeight >= 560;
    // Tela baixa (celular deitado) não prende a abertura: o texto não caberia no palco.
    const aberturaLigada = !reduz && innerHeight >= 560;
    rolagemLigada = !reduz;
    abertura.classList.toggle('rolagem', aberturaLigada);
    if (!aberturaLigada) { globo.rolar(0); mostrarTextoAbertura(1); }
    virada.classList.toggle('rolagem', !reduz);
    como.classList.toggle('rolagem', comoLigado);
    faixa.ligar();
    passoAtual = -1; acesas = -1;
    if (!comoLigado) passos.forEach((p) => p.classList.remove('ativo', 'passou'));
    trabalhos.modos();
    pontosVirada.remedir();
    atualizar();
  }

  function atualizar() {
    pedido = 0;
    const vh = innerHeight;
    topo.classList.toggle('rolou', scrollY > 24);
    if (!rolagemLigada) return;

    if (abertura.classList.contains('rolagem')) {
      const ra = abertura.getBoundingClientRect();
      if (ra.bottom > 0) {
        const p = limitar(-ra.top / Math.max(1, abertura.offsetHeight - vh), 0, 1);
        globo.rolar(limitar((p - 0.04) / 0.74, 0, 1));
        mostrarTextoAbertura(innerWidth <= 760 ? 1 - limitar(p / 0.2, 0, 1) : 1);
      }
    }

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
    pontosVirada.rolar();
    pontosPagina.rolar();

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
    pontosPagina.rolar();
    globo.ligar();
    pontosFim.ligar();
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

  /* ---------- Formulário: valida e envia pelo WhatsApp ou, com o Web3Forms ligado, por e-mail ---------- */
  const form = $('#formulario');
  const retorno = $('#formulario-retorno');
  const botaoForm = $('.botao-form', form);
  const notaEnvio = $('[data-nota-envio]', form);
  // O canal escolhido decide o campo de contato, o texto do botão e por onde a mensagem vai.
  let canal = 'whatsapp', enviando = false;
  const porCanal = {
    whatsapp: { botao: 'Enviar pelo WhatsApp', nota: CONFIG.WEB3FORMS ? 'O WhatsApp abre com a sua mensagem pronta, e ela também chega no meu e-mail.' : 'O WhatsApp abre com a sua mensagem pronta para enviar.' },
    email: { botao: 'Enviar por e-mail', nota: 'A mensagem chega no meu e-mail, e eu respondo no seu.' }
  };

  // Envio pelo Web3Forms. O campo email vira o endereço de resposta; keepalive deixa o envio terminar
  // mesmo se a pessoa sair da página. Erro de servidor e excesso de envios também respondem sem success.
  function postar(dados) {
    return fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ access_key: CONFIG.WEB3FORMS, subject: 'Novo contato pelo site: ' + v('nome'), from_name: 'Site Rafael Garlant', ...dados }),
      keepalive: true
    }).then((r) => r.json()).then((d) => d.success === true);
  }
  // Cópia por e-mail no canal WhatsApp: o contato chega mesmo se a pessoa abrir o WhatsApp e desistir de enviar.
  function enviarCopia() {
    if (form.elements.botcheck.checked) return;
    postar({ Nome: v('nome'), WhatsApp: v('whatsapp'), 'Tipo de negócio': v('tipo'), Mensagem: v('mensagem') })
      .then((ok) => { if (ok) retorno.append('. Uma cópia também chegou no meu e-mail.'); })
      .catch(() => {});
  }
  function enviarPorEmail() {
    enviando = true;
    botaoForm.disabled = true;
    botaoForm.textContent = 'Enviando…';
    // Robô que marcou o campo escondido vê o mesmo retorno, e nada é enviado.
    (form.elements.botcheck.checked ? Promise.resolve(true) : postar({ email: v('email'), Nome: v('nome'), 'Tipo de negócio': v('tipo'), Mensagem: v('mensagem') }))
      .catch(() => false)
      .then((ok) => {
        enviando = false;
        botaoForm.disabled = false;
        botaoForm.textContent = porCanal.email.botao;
        retorno.className = 'formulario-retorno ' + (ok ? 'ok' : 'problema');
        if (ok) {
          retorno.textContent = 'Pronto. A sua mensagem chegou no meu e-mail, e eu respondo em ' + v('email') + '.';
          registrar('Formulário enviado (e-mail)');
        } else {
          retorno.textContent = 'Não deu para enviar agora. Tente de novo em instantes ou ';
          const a = document.createElement('a');
          a.href = linkWhats(CONFIG.MENSAGEM + '\n\n' + montarMensagem()); a.target = '_blank'; a.rel = 'noopener';
          a.textContent = 'chame no WhatsApp';
          retorno.append(a, '.');
        }
        retorno.focus();
      });
  }
  const regras = {
    nome: (v) => v.trim().length >= 2 ? '' : 'Escreva o seu nome.',
    whatsapp: (v) => { const d = v.replace(/\D/g, ''); return d.length >= 10 && d.length <= 13 ? '' : 'Escreva o WhatsApp com DDD, só com números ou no formato (11) 9XXXX-XXXX.'; },
    email: (v) => /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(v.trim()) ? '' : 'Escreva o seu e-mail completo, como nome@exemplo.com.',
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
  // O campo de contato que vale é o do canal: whatsapp ou email.
  const campos = () => ['nome', canal, 'tipo', 'mensagem'];

  // Uma montagem só: o envio junta os pedaços em texto e a prévia desenha os mesmos pedaços. No e-mail chegam
  // só os campos, sem a saudação, que é a abertura da conversa no WhatsApp.
  const pedacos = () => [
    canal === 'email' ? 'Nome: ' : CONFIG.MENSAGEM + '\n\nNome: ', { campo: 'nome' },
    canal === 'email' ? '\nE-mail: ' : '\nWhatsApp: ', { campo: canal },
    '\nTipo de negócio: ', { campo: 'tipo' },
    '\nMensagem: ', { campo: 'mensagem' }
  ];
  const montarMensagem = () => pedacos().map((p) => typeof p === 'string' ? p : v(p.campo)).join('');

  const previa = $('.previa', form);
  const previaTexto = $('[data-previa]', form);
  const vazios = { nome: 'seu nome', whatsapp: 'seu número com DDD', email: 'seu e-mail', tipo: 'sua escolha', mensagem: 'o que você precisa' };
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
  function trocarCanal(novo) {
    canal = novo;
    $$('[data-campo-contato]', form).forEach((campo) => {
      const n = campo.dataset.campoContato;
      campo.hidden = n !== canal;
      // O erro do campo que saiu de cena não fica pendurado.
      if (n !== canal) { form.elements[n].removeAttribute('aria-invalid'); $('#' + form.elements[n].getAttribute('aria-describedby')).textContent = ''; }
    });
    botaoForm.textContent = porCanal[canal].botao;
    notaEnvio.textContent = porCanal[canal].nota;
    retorno.className = 'formulario-retorno'; retorno.textContent = '';
    desenharPrevia();
  }
  if (CONFIG.WEB3FORMS) {
    $('[data-canal]', form).hidden = false;
    form.addEventListener('change', (e) => { if (e.target.name === 'canal') trocarCanal(e.target.value); });
  }
  previa.hidden = false;
  // O navegador pode devolver a escolha de uma visita anterior ao recarregar.
  trocarCanal(CONFIG.WEB3FORMS ? form.elements.canal.value : 'whatsapp');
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
    if (enviando) return;
    const invalidos = campos().filter((n) => !conferir(n));
    retorno.className = 'formulario-retorno';
    if (invalidos.length) {
      retorno.classList.add('problema');
      retorno.textContent = invalidos.length === 1 ? 'Falta corrigir 1 campo.' : 'Faltam corrigir ' + invalidos.length + ' campos.';
      controles(invalidos[0])[0].focus();
      return;
    }
    if (canal === 'email') return enviarPorEmail();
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
    if (CONFIG.WEB3FORMS) enviarCopia();
  });
})();
