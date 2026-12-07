(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const mmReduz = matchMedia('(prefers-reduced-motion: reduce)');
  const mmMouse = matchMedia('(hover: hover) and (pointer: fine)');
  const mmCelular = matchMedia('(max-width: 820px)');
  const agora = () => performance.now() / 1000;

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

  /* ---------- O banho do seu pet: banheira, espuma e enxágue ---------- */
  const PETS = {
    pequeno: {
      nome: 'cachorro pequeno', zona: { x: 320, y: 236, rx: 70, ry: 62 }, coroa: { x: 320, y: 180, rx: 42 },
      porte: 'até 10 kg', banho: 'cerca de 1h', secagem: 'toalha e secador morno', tosa: 'higiênica ou na tesoura',
      nota: 'Cachorro pequeno sai no primeiro leva e traz da manhã.',
    },
    medio: {
      nome: 'cachorro médio', zona: { x: 320, y: 222, rx: 84, ry: 72 }, coroa: { x: 320, y: 164, rx: 46 },
      porte: 'de 10 a 25 kg', banho: 'cerca de 1h30', secagem: 'secador morno e escova', tosa: 'higiênica ou completa',
      nota: 'Escova antes do banho, para soltar o pelo que já caiu.',
    },
    grande: {
      nome: 'cachorro grande', zona: { x: 320, y: 202, rx: 106, ry: 92 }, coroa: { x: 320, y: 126, rx: 58 },
      porte: 'acima de 25 kg', banho: 'cerca de 2h', secagem: 'dois secadores ao mesmo tempo', tosa: 'higiênica ou completa',
      nota: 'Banheira baixa, com rampa: ele entra andando.',
    },
    gato: {
      nome: 'gato', zona: { x: 320, y: 232, rx: 82, ry: 66 }, coroa: { x: 320, y: 178, rx: 44 },
      porte: 'qualquer tamanho', banho: 'cerca de 1h, com hora marcada', secagem: 'toalha e secador baixinho', tosa: 'só a higiênica',
      nota: 'Gato toma banho em sala separada, sem cachorro por perto.',
    },
  };
  const W = 640, H = 480;
  const CHEIO = 0.85; // fração da cabeça coberta que conta como 100% de espuma

  const banho = $('.banho');
  const banheira = $('.banheira');
  const tela = $('canvas', banheira);
  const ctx = tela.getContext('2d');
  const esponja = $('.esponja', banheira);
  const barra = $('[data-barra]');
  const valor = $('[data-valor]');
  const estado = $('[data-estado]');
  const botaoEnxaguar = $('[data-enxaguar]');
  const rotuloAgendar = $('[data-rotulo-agendar]');
  const textoBanho = $('.banho-texto');

  const poucos = () => mmCelular.matches;
  const espuma = [], soltas = [], gotas = [];
  let pet = 'pequeno';
  let grade = null;
  let enxague = null, demo = null, demoFeita = false, interagiu = false, esfregou = false;
  let proximaSolta = 0, proximaGota = 0, ultimoPonto = null, avisouPronto = false;

  // Sorteio com semente: a espuma inicial sai sempre igual, também no quadro parado.
  let semente = 11;
  const sorteio = () => { semente = (semente * 16807) % 2147483647; return (semente - 1) / 2147483646; };

  function fazSprite(desenho) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    desenho(c.getContext('2d'));
    return c;
  }
  const spriteEspuma = fazSprite((g) => {
    const gr = g.createRadialGradient(54, 50, 6, 64, 64, 60);
    gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(0.7, '#F8FFFC'); gr.addColorStop(1, '#CDEEE2');
    g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2); g.fill();
    g.lineWidth = 4; g.strokeStyle = 'rgba(63, 168, 138, .4)'; g.stroke();
    g.fillStyle = '#FFFFFF'; g.beginPath(); g.ellipse(44, 40, 13, 9, -0.6, 0, Math.PI * 2); g.fill();
  });
  const spriteBolha = fazSprite((g) => {
    const gr = g.createRadialGradient(64, 64, 30, 64, 64, 60);
    gr.addColorStop(0, 'rgba(255, 255, 255, .06)'); gr.addColorStop(0.7, 'rgba(168, 230, 207, .45)');
    gr.addColorStop(0.88, 'rgba(255, 196, 163, .6)'); gr.addColorStop(1, 'rgba(255, 255, 255, .95)');
    g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2); g.fill();
    g.lineWidth = 3; g.strokeStyle = 'rgba(63, 168, 138, .5)'; g.stroke();
    g.fillStyle = 'rgba(255, 255, 255, .95)'; g.beginPath(); g.ellipse(44, 40, 11, 7, -0.6, 0, Math.PI * 2); g.fill();
  });

  /* Grade sobre a cabeça do pet: diz quanto dela já tem espuma. */
  function montarGrade() {
    const z = PETS[pet].zona, n = 12;
    const cw = (2 * z.rx) / n, ch = (2 * z.ry) / n;
    const dentro = new Set();
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const dx = (z.x - z.rx + (i + 0.5) * cw - z.x) / z.rx, dy = (z.y - z.ry + (j + 0.5) * ch - z.y) / z.ry;
      if (dx * dx + dy * dy <= 1) dentro.add(j * n + i);
    }
    grade = { z, n, cw, ch, dentro, cobertas: new Set() };
  }
  function marcar(b) {
    const g = grade, x0 = g.z.x - g.z.rx, y0 = g.z.y - g.z.ry, nucleo = b.r * 0.75;
    for (let i = Math.floor((b.x - nucleo - x0) / g.cw); i <= Math.floor((b.x + nucleo - x0) / g.cw); i++) {
      for (let j = Math.floor((b.y - nucleo - y0) / g.ch); j <= Math.floor((b.y + nucleo - y0) / g.ch); j++) {
        const k = j * g.n + i;
        if (i >= 0 && j >= 0 && i < g.n && j < g.n && g.dentro.has(k)) g.cobertas.add(k);
      }
    }
  }

  let ultimoEstado = '';
  function dizer(texto) {
    if (texto === ultimoEstado) return;
    ultimoEstado = texto;
    estado.textContent = texto;
  }
  function mostrarCobertura() {
    const p = Math.min(1, grade.cobertas.size / grade.dentro.size / CHEIO);
    const pct = Math.round(p * 100);
    barra.style.transform = 'scaleX(' + p.toFixed(3) + ')';
    valor.textContent = pct + '%';
    if (enxague) return;
    if (pct >= 75) {
      botaoEnxaguar.classList.add('pronto');
      if (!avisouPronto) { avisouPronto = true; dizer('Bem ensaboado. Agora é só enxaguar.'); }
    } else if (esfregou && pct > 0) dizer('Esfregue mais um pouco.');
  }

  function aparar() {
    const limite = poucos() ? 170 : 320;
    let vivas = 0;
    for (const b of espuma) if (!b.fim) vivas++;
    for (let i = 0; vivas > limite && i < espuma.length; i++) {
      if (!espuma[i].fim) { espuma[i].fim = agora(); espuma[i].dur = 0.25; vivas--; }
    }
  }
  function soltar(x, y, r) {
    if (mmReduz.matches || soltas.length > (poucos() ? 10 : 18)) return;
    soltas.push({ x, y, r: r || 5 + Math.random() * 8, vy: -(28 + Math.random() * 30), f: Math.random() * 6.3, t0: agora(), vida: 3 + Math.random() * 3 });
  }
  function bolhaDeEspuma(x, y, r, quando, conta = true) {
    if (y > 372 || x < 70 || x > 570) return;
    const b = { x, y, r, f: Math.random() * 6.3, t0: quando, fim: 0, dur: 0.3, vy: 0 };
    espuma.push(b);
    if (conta) marcar(b);
  }
  function espumar(x, y, quantos, espalha) {
    const t = agora();
    for (let k = 0; k < quantos; k++) {
      bolhaDeEspuma(x + (Math.random() - 0.5) * espalha * 2, y + (Math.random() - 0.5) * espalha * 1.6, 8 + Math.random() * 12, t);
      if (Math.random() < 0.06) soltar(x, y - 10);
    }
    aparar();
    mostrarCobertura();
    acordar();
  }
  // A espuma que o pet já tem na cabeça quando entra na banheira.
  function coroa() {
    const c = PETS[pet].coroa, t = mmReduz.matches ? 0 : agora();
    semente = 11;
    for (let k = 0; k < 18; k++) {
      const u = sorteio() * 2 - 1;
      bolhaDeEspuma(c.x + u * c.rx, c.y - sorteio() * 16 + Math.abs(u) * 14, 9 + sorteio() * 9 + (1 - Math.abs(u)) * 5, t + k * 0.03, false);
    }
    mostrarCobertura();
    acordar();
  }
  function estourarTudo(dur) {
    const t = agora();
    for (const b of espuma) if (!b.fim) { b.fim = t + Math.random() * 0.15; b.dur = dur; }
    if (mmReduz.matches) espuma.length = 0;
  }
  function zerar() {
    montarGrade();
    avisouPronto = false;
    esfregou = false;
    botaoEnxaguar.classList.remove('pronto');
    mostrarCobertura();
  }

  /* Esponja: segue o mouse em cima da banheira. */
  let esponjaX = 0;
  function moverEsponja(px, py, inclina) {
    const w = banheira.clientWidth * 0.1, h = w * 44 / 64; // largura da esponja no CSS: 10% da banheira
    esponja.style.transform = 'translate3d(' + (px - w / 2).toFixed(1) + 'px,' + (py - h / 2).toFixed(1) + 'px,0) rotate(' + inclina.toFixed(1) + 'deg)';
  }
  function ponto(e) {
    const r = banheira.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H, px: e.clientX - r.left, py: e.clientY - r.top };
  }
  function esfregar(p) {
    if (enxague) return;
    interagiu = esfregou = true;
    if (demo) pararDemo();
    if (!ultimoPonto) { ultimoPonto = p; espumar(p.x, p.y, 2, 10); return; }
    const d = Math.hypot(p.x - ultimoPonto.x, p.y - ultimoPonto.y);
    if (d < 6) return;
    const passos = Math.min(6, Math.ceil(d / 10));
    for (let s = 1; s <= passos; s++) {
      const a = s / passos;
      espumar(ultimoPonto.x + (p.x - ultimoPonto.x) * a, ultimoPonto.y + (p.y - ultimoPonto.y) * a, 1, 12);
    }
    ultimoPonto = p;
  }
  banheira.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') banheira.setPointerCapture(e.pointerId);
    ultimoPonto = null;
    esfregar(ponto(e));
  });
  banheira.addEventListener('pointermove', (e) => {
    const p = ponto(e);
    if (e.pointerType === 'mouse' && mmMouse.matches) {
      esponja.classList.add('ativa');
      const inclina = Math.max(-16, Math.min(16, (p.px - esponjaX) * 0.8));
      esponjaX = p.px;
      moverEsponja(p.px, p.py, mmReduz.matches ? 0 : inclina);
    } else if (!e.buttons) return;
    esfregar(p);
  });
  banheira.addEventListener('pointerleave', () => { ultimoPonto = null; if (!demo) esponja.classList.remove('ativa'); });
  banheira.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') ultimoPonto = null; });

  // Para quem usa teclado ou prefere botão: uma porção de espuma sobre a cabeça do pet.
  $('[data-ensaboar]').addEventListener('click', () => {
    if (enxague) return;
    interagiu = esfregou = true;
    if (demo) pararDemo();
    const z = PETS[pet].zona;
    for (let k = 0; k < 28; k++) {
      const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random());
      espumar(z.x + Math.cos(a) * d * z.rx * 0.95, z.y + Math.sin(a) * d * z.ry * 0.95, 1, 4);
    }
  });

  botaoEnxaguar.addEventListener('click', () => {
    if (enxague) return;
    if (!espuma.some((b) => !b.fim)) { dizer('Primeiro a espuma: passe o mouse ou o dedo na banheira.'); return; }
    interagiu = true;
    if (demo) pararDemo();
    botaoEnxaguar.classList.remove('pronto');
    if (mmReduz.matches) {
      espuma.length = 0;
      zerar();
      dizer('Banho tomado. Escolha outro pet ou faça espuma de novo.');
      desenhar(0);
      return;
    }
    const t = agora();
    enxague = { t0: t, sacudiu: false };
    for (const b of espuma) if (!b.fim) { b.fim = t + 0.15 + Math.random() * 0.8; b.dur = 0.55; b.vy = 20; }
    dizer('Enxaguando...');
    acordar();
  });

  $$('input[name="pet"]').forEach((entrada) => entrada.addEventListener('change', () => {
    if (!entrada.checked) return;
    pet = entrada.value;
    const d = PETS[pet];
    enxague = null;
    if (demo) pararDemo();
    banheira.classList.remove('sacode');
    estourarTudo(0.3);
    banheira.dataset.atual = pet;
    zerar();
    textoBanho.classList.add('trocando');
    setTimeout(() => {
      $$('[data-campo]', textoBanho).forEach((el) => { el.textContent = d[el.dataset.campo]; });
      rotuloAgendar.textContent = 'Agendar banho do ' + d.nome;
      textoBanho.classList.remove('trocando');
    }, mmReduz.matches ? 0 : 180);
    dizer('Passe o mouse ou o dedo sobre a banheira.');
    setTimeout(coroa, mmReduz.matches ? 0 : 750);
  }));

  /* Demonstração: na primeira vez que a banheira aparece, a esponja passa sozinha. */
  function pararDemo() { demo = null; if (!banheira.matches(':hover')) esponja.classList.remove('ativa'); }
  function passoDemo(t) {
    const s = (t - demo.t0) / 2.6;
    if (s >= 1) { pararDemo(); return; }
    const z = PETS[pet].zona, r = banheira.getBoundingClientRect();
    const x = z.x + z.rx * 0.7 * Math.sin(s * Math.PI * 3);
    const y = z.y - z.ry * 0.5 + z.ry * 0.28 * Math.sin(s * Math.PI * 5 + 0.6);
    esponja.classList.add('ativa');
    moverEsponja((x / W) * r.width, (y / H) * r.height, Math.cos(s * Math.PI * 3) * 14);
    const quando = agora();
    if (!demo.ultimo || Math.hypot(x - demo.ultimo.x, y - demo.ultimo.y) > 9) {
      bolhaDeEspuma(x + (Math.random() - 0.5) * 20, y + (Math.random() - 0.5) * 16, 8 + Math.random() * 11, quando);
      demo.ultimo = { x, y };
      aparar();
      mostrarCobertura();
    }
  }

  /* Um quadro: soltas sobem, gotas caem, espuma respira. */
  function atualizar(t, dt) {
    if (t > proximaSolta) {
      proximaSolta = t + (poucos() ? 0.7 : 0.42);
      soltar(130 + Math.random() * 380, 300 + Math.random() * 12);
    }
    if (t > proximaGota && !enxague) {
      proximaGota = t + 2.2;
      gotas.push({ x: 462, y: 92, vx: 0, vy: 0 });
    }
    if (enxague) {
      const e = t - enxague.t0;
      if (e < 1.3) for (let k = 0; k < (poucos() ? 2 : 3); k++) {
        gotas.push({ x: 438 + Math.random() * 50, y: 92, vx: -(50 + Math.random() * 130), vy: 120 + Math.random() * 120 });
      }
      if (e > 1.35 && !enxague.sacudiu) {
        enxague.sacudiu = true;
        banheira.classList.add('sacode');
        const z = PETS[pet].zona;
        for (let k = 0; k < 16; k++) {
          const lado = k % 2 ? 1 : -1;
          gotas.push({ x: z.x + lado * z.rx * 0.8, y: z.y + (Math.random() - 0.5) * z.ry, vx: lado * (140 + Math.random() * 200), vy: -(80 + Math.random() * 200) });
        }
      }
      if (e > 2.15) {
        enxague = null;
        banheira.classList.remove('sacode');
        zerar();
        dizer('Banho tomado. Escolha outro pet ou faça espuma de novo.');
      }
    }
    if (demo) passoDemo(t);

    for (let i = soltas.length - 1; i >= 0; i--) {
      const b = soltas[i];
      b.y += b.vy * dt;
      b.x += Math.sin(t * 2 + b.f) * 14 * dt;
      if (b.y < -20 || t - b.t0 > b.vida) soltas.splice(i, 1);
    }
    for (let i = gotas.length - 1; i >= 0; i--) {
      const g = gotas[i];
      g.vy += 900 * dt; g.x += g.vx * dt; g.y += g.vy * dt;
      if ((g.vy > 0 && g.y > 312 && g.x > 100 && g.x < 540) || g.y > H) gotas.splice(i, 1);
    }
    for (let i = espuma.length - 1; i >= 0; i--) {
      const b = espuma[i];
      if (b.fim && t > b.fim) { b.y += b.vy * dt; b.vy += b.vy ? 260 * dt : 0; }
      if (b.fim && t > b.fim + b.dur) espuma.splice(i, 1);
    }
  }

  const volta = (a) => 1 + 2.70158 * Math.pow(a - 1, 3) + 1.70158 * Math.pow(a - 1, 2);
  let base = [1, 0, 0, 1, 0, 0];
  function desenhar(t) {
    const parado = mmReduz.matches;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, tela.width, tela.height);
    ctx.setTransform(...base);
    for (const b of espuma) {
      let r = b.r, alfa = 1;
      if (parado && b.fim) continue;
      if (!parado) {
        const a = Math.min(1, Math.max(0, (t - b.t0) / 0.22));
        if (a <= 0) continue;
        r *= volta(a) * (1 + 0.05 * Math.sin(t * 2.4 + b.f));
        if (b.fim && t > b.fim) {
          const k = 1 - (t - b.fim) / b.dur;
          if (k <= 0) continue;
          alfa = k;
          r *= b.vy ? k * 0.4 + 0.6 : 1 + (1 - k) * 0.35;
        }
      }
      ctx.globalAlpha = alfa;
      ctx.drawImage(spriteEspuma, b.x - r, b.y - r, r * 2, r * 2);
    }
    for (const b of soltas) {
      const idade = t - b.t0;
      ctx.globalAlpha = Math.min(1, idade * 3, (b.vida - idade) * 2);
      const r = b.r * Math.min(1, 0.4 + idade * 2);
      ctx.drawImage(spriteBolha, b.x - r, b.y - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
    if (gotas.length) {
      ctx.strokeStyle = '#5DB7D6'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath();
      for (const g of gotas) { ctx.moveTo(g.x, g.y); ctx.lineTo(g.x - g.vx * 0.022, g.y - g.vy * 0.022); }
      ctx.stroke();
    }
  }

  /* Laço da banheira: só roda com a parte na tela e a aba à vista. */
  let pedido = 0, ultimoT = 0, banhoNaTela = false;
  function quadro(ms) {
    pedido = 0;
    const t = ms / 1000;
    const dt = ultimoT ? Math.min(0.05, t - ultimoT) : 0.016;
    ultimoT = t;
    if (!mmReduz.matches) atualizar(t, dt);
    desenhar(t);
    if (!mmReduz.matches && banhoNaTela && !document.hidden) pedido = requestAnimationFrame(quadro);
    else ultimoT = 0;
  }
  function acordar() { if (!pedido && !document.hidden) pedido = requestAnimationFrame(quadro); }

  function medir() {
    const r = banheira.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    tela.width = Math.max(1, Math.round(r.width * dpr));
    tela.height = Math.max(1, Math.round(r.height * dpr));
    base = [tela.width / W, 0, 0, tela.height / H, 0, 0];
    acordar();
  }
  new ResizeObserver(medir).observe(banheira);

  /* ---------- Pausa: fora da tela ou com a aba escondida, nada se mexe ---------- */
  const abertura = $('.abertura');
  const olho = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      e.target.classList.toggle('parado', !e.isIntersecting);
      if (e.target !== banho) return;
      banhoNaTela = e.isIntersecting;
      if (banhoNaTela) {
        acordar();
        if (!demoFeita && !interagiu && !mmReduz.matches) {
          demoFeita = true;
          setTimeout(() => { if (!interagiu && !enxague) demo = { t0: agora(), ultimo: null }; acordar(); }, 600);
        }
      }
    });
  }, { rootMargin: '40px 0px' });
  olho.observe(abertura);
  olho.observe(banho);
  document.addEventListener('visibilitychange', () => {
    document.documentElement.classList.toggle('aba-oculta', document.hidden);
    if (!document.hidden) acordar();
  });
  mmReduz.addEventListener('change', () => { espuma.length = 0; soltas.length = 0; gotas.length = 0; zerar(); coroa(); });

  zerar();
  coroa();

  /* ---------- Agendar fixo no celular: aparece depois da abertura e some no fechamento ---------- */
  const fixo = $('.fixo');
  const acoes = $('.abertura-acoes');
  const fim = $('#agendar');
  let antesDasAcoes = true, noFim = false;
  const vigia = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (e.target === acoes) antesDasAcoes = e.isIntersecting || e.boundingClientRect.top > 0;
      else noFim = e.isIntersecting;
    });
    const mostrar = !antesDasAcoes && !noFim;
    fixo.classList.toggle('visivel', mostrar);
    fixo.inert = !mostrar;
  });
  vigia.observe(acoes);
  vigia.observe(fim);
})();
