// ============================================================
// 1. HEADER
//    Em Início fica parado no topo da página, como no design.
//    Depois de Início: some ao descer e volta ao subir.
// ============================================================
{
  const header = document.getElementById('header');
  const inicio = document.getElementById('inicio');
  const links = [...header.querySelectorAll('nav a')];
  const secoes = links.map((a) => document.querySelector(a.hash));
  const FOLGA = 8; // px de rolagem antes de reagir, para não tremer
  const GIRO = 0.15; // graus que o vórtice gira por px de rolagem (maior = mais rápido)
  const vortices = document.querySelectorAll('#header a img, [data-vortice]'); // header e final da página
  const menosMovimento = matchMedia('(prefers-reduced-motion: reduce)');

  // O vórtice acompanha a rolagem: gira ao descer e desgira ao subir
  function girar() {
    const giro = menosMovimento.matches ? '' : `${(Math.max(scrollY, 0) * GIRO).toFixed(2)}deg`;
    vortices.forEach((v) => { v.style.rotate = giro; });
  }

  let ultimoY = scrollY;
  let navegando = false; // rolagem causada por clique em um link do menu
  let fimDaRolagem;

  function estado(nome) {
    const anterior = header.dataset.state;
    if (anterior === nome) return;
    // Ao sair do topo o header já está fora da tela: esconde sem animar, para não piscar
    if (anterior === 'top') header.style.transition = 'none';
    header.dataset.state = nome;
    if (anterior === 'top') { header.offsetHeight; header.style.transition = ''; }
  }

  function atualizar() {
    const maximo = document.documentElement.scrollHeight - innerHeight;
    const y = Math.min(Math.max(scrollY, 0), maximo); // ignora o "elástico" do iOS

    // Item do menu da seção atual fica em itálico
    let atual = 0;
    secoes.forEach((s, i) => { if (s.getBoundingClientRect().top <= innerHeight * 0.4) atual = i; });
    if (y >= maximo - 2) atual = secoes.length - 1;
    links.forEach((a, i) => i === atual ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));

    if (y <= header.offsetHeight) estado('top');
    else if (y < inicio.offsetHeight || navegando) estado('hidden');
    else if (header.dataset.state === 'top') estado('hidden');
    else if (Math.abs(y - ultimoY) < FOLGA) return;
    else estado(y < ultimoY ? 'shown' : 'hidden');
    ultimoY = y;
  }

  addEventListener('scroll', () => {
    clearTimeout(fimDaRolagem);
    fimDaRolagem = setTimeout(() => { navegando = false; }, 150);
    girar();
    atualizar();
  }, { passive: true });
  addEventListener('resize', atualizar);

  // Ao clicar em um link interno, o header sai da frente da seção de destino
  document.addEventListener('click', (e) => {
    if (!e.target.closest('a[href^="#"]')) return;
    navegando = true;
    clearTimeout(fimDaRolagem);
    fimDaRolagem = setTimeout(() => { navegando = false; }, 300);
    atualizar();
  });

  // Quem navega com Tab também precisa enxergar o menu
  header.addEventListener('focusin', (e) => {
    if (header.dataset.state === 'hidden' && e.target.matches(':focus-visible')) estado('shown');
  });

  menosMovimento.addEventListener('change', girar);
  girar();
  atualizar();
}

// ============================================================
// 2. ONDAS DITHER (WebGL)
//    Roda em todo <div data-ondas="r,g,b">, na cor indicada.
// ============================================================
{
  // ===== ajustes =====
  const DOT = 2;            // tamanho do ponto do dither, em px
  const LOOP_SECONDS = 10;  // duração do loop
  const SCALE = 4.5;        // maior = mais ondas na tela
  const FADE = 0.35;        // altura da transição do topo (0 = sem transição)
  const FADE_BOTTOM = 0.35; // altura da transição de baixo
  const REACAO = 1;         // força da reação ao mouse (0 = desligada)
  // ===================

  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs = `precision highp float;
uniform vec2 res; uniform float th, scale, fade, fadeB; uniform vec3 ink; uniform vec3 mouse;
float perto(vec2 P){vec2 d=P-mouse.xy;return exp(-dot(d,d)*3.)*mouse.z;}
float height(vec2 P){
  vec2 d=P-mouse.xy; float g=perto(P);
  float anel=.08*g*sin(7.*length(d)-4.*th);
  P-=d*g*.35;
  float qx=P.x+.45*sin(1.3*P.y+.6*P.x+th)+.2*sin(2.7*P.y-th+1.3);
  float qy=P.y+.45*sin(1.1*P.x-.4*P.y-th+.7)+.2*sin(2.3*P.x+2.*th);
  return sin(2.2*qx+1.6*qy+th)*.55+sin(3.9*qx-1.1*qy-th*2.+1.)*.25
        +sin(6.1*qx+3.3*qy+th*3.+2.)*.12+sin(9.7*qx-5.2*qy-th*2.+.4)*.05+anel;
}
float b2(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));}
float bayer(vec2 a){return b2(.25*a)*.0625+b2(.5*a)*.25+b2(a);}
void main(){
  vec2 px=vec2(gl_FragCoord.x-.5, res.y-gl_FragCoord.y-.5);
  vec2 P=px/res.y*scale; float e=scale/res.y;
  float hc=height(P), hx=height(P+vec2(e,0.)), hy=height(P+vec2(0.,e));
  vec3 n=normalize(vec3(-(hx-hc)/e*.6,-(hy-hc)/e*.6,1.));
  vec3 L=normalize(vec3(-.45,-.55,.7)), H=normalize(vec3(0.,0.,1.)+L);
  float dif=max(dot(n,L),0.), sp=pow(max(dot(n,H),0.),60.);
  vec2 u=px/res;
  float vig=1.-.45*(((u.x-.55)*(u.x-.55)+(u.y-.45)*(u.y-.45))*2.2);
  float v=clamp((.55*pow(dif,6.)+1.2*sp+.05*(hc*.5+.5))*vig,0.,1.);
  v=clamp(v*(1.+.4*perto(P))+.05*perto(P),0.,1.);
  v*=smoothstep(0.,1.,clamp(u.y/max(fade,1e-4),0.,1.))*smoothstep(0.,1.,clamp((1.-u.y)/max(fadeB,1e-4),0.,1.));
  float t=bayer(px)+1./128.;
  gl_FragColor=v>t?vec4(ink,1.):vec4(0.);
}`;

  const movimentoReduzido = matchMedia('(prefers-reduced-motion: reduce)');

  // Posição do mouse na janela (null = fora dela). O toque não conta, pois não existe hover.
  let cursor = null;
  addEventListener('pointermove', (e) => {
    cursor = e.pointerType === 'touch' ? null : { x: e.clientX, y: e.clientY };
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { cursor = null; });

  function criarOndas(caixa) {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: false });
    if (!gl) return; // sem WebGL: continua a imagem estática

    let uniforme, visivel = false, quadro = 0;
    const mouse = { x: 0, y: 0, forca: 0, t: 0 };

    // As ondas seguem o mouse com um pequeno atraso e se acalmam quando ele sai
    function seguirMouse(t) {
      const dt = Math.min(Math.max(t - mouse.t, 0), 50);
      mouse.t = t;
      let alvo = 0;
      if (cursor && !movimentoReduzido.matches) {
        const r = caixa.getBoundingClientRect();
        const x = cursor.x - r.left, y = cursor.y - r.top;
        if (x >= 0 && y >= 0 && x <= r.width && y <= r.height) {
          alvo = REACAO;
          const escala = SCALE / (c.height * DOT);
          const passo = mouse.forca < 0.01 ? 1 : 1 - Math.exp(-dt / 140);
          mouse.x += (x * escala - mouse.x) * passo;
          mouse.y += (y * escala - mouse.y) * passo;
        }
      }
      mouse.forca += (alvo - mouse.forca) * (1 - Math.exp(-dt / 300));
      gl.uniform3f(uniforme.mouse, mouse.x, mouse.y, movimentoReduzido.matches ? 0 : mouse.forca);
    }

    function compilar(tipo, codigo) {
      const s = gl.createShader(tipo);
      gl.shaderSource(s, codigo);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      return s;
    }

    function iniciar() {
      const pr = gl.createProgram();
      gl.attachShader(pr, compilar(gl.VERTEX_SHADER, vs));
      gl.attachShader(pr, compilar(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
      gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const p = gl.getAttribLocation(pr, 'p');
      gl.enableVertexAttribArray(p);
      gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
      uniforme = (nome) => gl.getUniformLocation(pr, nome);
      gl.uniform1f(uniforme('scale'), SCALE);
      gl.uniform1f(uniforme('fade'), FADE);
      gl.uniform1f(uniforme('fadeB'), FADE_BOTTOM);
      gl.uniform3fv(uniforme('ink'), caixa.dataset.ondas.split(',').map((x) => x / 255));
      uniforme.th = uniforme('th');
      uniforme.mouse = uniforme('mouse');
      return true;
    }

    function redimensionar() {
      c.width = Math.max(1, Math.ceil(caixa.clientWidth / DOT));
      c.height = Math.max(1, Math.ceil(caixa.clientHeight / DOT));
      c.style.width = c.width * DOT + 'px';
      c.style.height = c.height * DOT + 'px';
      gl.viewport(0, 0, c.width, c.height);
      gl.uniform2f(uniforme('res'), c.width, c.height);
      pintar(performance.now());
    }

    function pintar(t) {
      seguirMouse(t);
      gl.uniform1f(uniforme.th, movimentoReduzido.matches ? 0 : (t / 1000 / LOOP_SECONDS % 1) * 2 * Math.PI);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function animar(t) {
      pintar(t);
      quadro = requestAnimationFrame(animar);
    }

    // Só anima enquanto a seção está na tela, para poupar bateria
    function ligar() {
      cancelAnimationFrame(quadro);
      if (gl.isContextLost()) return;
      if (visivel && !movimentoReduzido.matches) quadro = requestAnimationFrame(animar);
      else pintar(performance.now());
    }

    if (!iniciar()) return;
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'position:absolute;top:0;left:0;max-width:none;image-rendering:pixelated';
    caixa.replaceChildren(c);
    redimensionar();

    new ResizeObserver(() => { if (!gl.isContextLost()) redimensionar(); }).observe(caixa);
    new IntersectionObserver(([e]) => { visivel = e.isIntersecting; ligar(); }).observe(caixa);
    movimentoReduzido.addEventListener('change', ligar);
    c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(quadro); });
    c.addEventListener('webglcontextrestored', () => { if (iniciar()) { redimensionar(); ligar(); } });
  }

  document.querySelectorAll('[data-ondas]').forEach(criarOndas);
}

// ============================================================
// 3. TEXTOS DECIFRADOS (scramble)
//    Cada texto surge embaralhado e se decifra ao entrar na tela, uma vez só.
// ============================================================
{
  // ===== ajustes =====
  const DURACAO_MIN = 350; // ms, textos curtos
  const DURACAO_MAX = 800; // ms, textos longos
  const TROCA = 40;        // ms entre uma troca de letras e outra
  const CASCATA = 40;      // ms de atraso entre textos que entram juntos
  // ===================

  // Troca cada letra por outra de largura parecida, para o texto não pular
  const GRUPOS = ['iljtfr', 'mw', 'MW', 'ABCDEFGHKNOPRSTUVXYZ', '0123456789', 'abcdeghknopqsuvxyz3579'];
  const sortear = (letra) => {
    const grupo = GRUPOS.find((g) => g.includes(letra))
      || (letra !== letra.toLowerCase() ? GRUPOS[3] : GRUPOS[5]);
    return grupo[Math.floor(Math.random() * grupo.length)];
  };

  const textos = document.querySelectorAll([
    '#header nav a', '#inicio :is(h1, p)', '#inicio a[href="#sumario"]',
    '.tab', '.title', '.big-link', '#sobre :is(p, dt, dd, figcaption)',
    '.card-title', '.project > *', '#final :is(h2, h2 + p)',
  ].join(','));
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const encerrar = new Map(); // texto ainda não decifrado -> função que o mostra pronto

  function decifrar(el, atraso) {
    const nos = [];
    const busca = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let total = 0;
    while (busca.nextNode()) {
      const original = busca.currentNode.data;
      nos.push({ no: busca.currentNode, original, inicio: total });
      total += original.length;
    }
    const duracao = Math.min(DURACAO_MIN + total * 5, DURACAO_MAX);
    const comeco = performance.now() + atraso;
    let ultimaTroca = -Infinity, quadro = 0;

    el.style.height = el.offsetHeight + 'px'; // segura a altura enquanto as letras mudam

    // Só uma cópia visual é embaralhada: o texto real fica invisível, mas legível para leitores de tela
    const partes = nos.filter(({ original }) => original.trim()).map(({ no, original, inicio }) => {
      const real = document.createElement('span');
      const copia = document.createElement('span');
      real.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';
      copia.setAttribute('aria-hidden', 'true');
      copia.textContent = original;
      no.replaceWith(real, copia);
      real.append(no);
      return { no, real, copia, original, inicio };
    });

    function terminar() {
      cancelAnimationFrame(quadro);
      partes.forEach(({ no, real, copia }) => { copia.remove(); real.replaceWith(no); });
      el.style.height = '';
      el.style.opacity = '';
      encerrar.delete(el);
    }

    function passo(t) {
      const progresso = (t - comeco) / duracao;
      if (progresso >= 1) return terminar();
      if (progresso >= 0 && t - ultimaTroca >= TROCA) {
        ultimaTroca = t;
        const prontas = progresso * total;
        partes.forEach(({ copia, original, inicio }) => {
          copia.textContent = original.replace(/[\p{L}\p{N}]/gu, (letra, i) => inicio + i < prontas ? letra : sortear(letra));
        });
        el.style.opacity = '';
      }
      quadro = requestAnimationFrame(passo);
    }

    encerrar.set(el, terminar);
    quadro = requestAnimationFrame(passo);
  }

  if (!calmo.matches && 'IntersectionObserver' in window) {
    const observador = new IntersectionObserver((entradas) => {
      entradas.filter((e) => e.isIntersecting).forEach((e, i) => {
        observador.unobserve(e.target);
        if (encerrar.has(e.target)) decifrar(e.target, Math.min(i * CASCATA, 240));
      });
    }, { rootMargin: '0px 0px -5% 0px' });

    textos.forEach((el) => {
      el.style.opacity = '0';
      encerrar.set(el, () => { el.style.opacity = ''; encerrar.delete(el); });
      observador.observe(el);
    });

    // Ao imprimir ou pedir menos movimento, mostra tudo pronto
    const mostrarTudo = () => [...encerrar.values()].forEach((fim) => fim());
    addEventListener('beforeprint', mostrarTudo);
    calmo.addEventListener('change', mostrarTudo);
  }
}

// ============================================================
// 4. DITHERING NO MOUSE
//    Uma mancha de pontos segue o mouse dentro dos quadros, atrás do texto.
// ============================================================
{
  // ===== ajustes =====
  const PONTO = 3;        // tamanho do ponto, em px
  const RAIO = 85;        // alcance da mancha, em px
  const INTENSIDADE = 0.7; // densidade no centro (0 a 1)
  const DEFORMA = 0.22;   // quanto a borda foge do círculo (0 = círculo certinho)
  const RUIDO = 0.22;     // pontos fora do padrão (0 = nenhum)
  // ===================

  // Valor fixo por ponto (0 a 1): o ruído fica parado e não cintila
  const acaso = (i, j) => {
    const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');

  document.querySelectorAll('.caixa, .project').forEach((quadro) => {
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    if (!ctx) return;
    c.className = 'pontos';
    c.width = c.height = 1;
    c.setAttribute('aria-hidden', 'true');
    quadro.append(c);

    let forca = 0, x = 0, y = 0, alvoX = 0, alvoY = 0, id = 0, ultimo = 0;

    function medir() {
      const w = Math.ceil(quadro.clientWidth / PONTO), h = Math.ceil(quadro.clientHeight / PONTO);
      if (c.width === w && c.height === h) return;
      c.width = w;
      c.height = h;
      c.style.width = w * PONTO + 'px';
      c.style.height = h * PONTO + 'px';
    }

    function pintar(t) {
      const dt = Math.min(Math.max(t - ultimo, 0), 50);
      ultimo = t;
      forca += (1 - forca) * (1 - Math.exp(-dt / 110));
      const passo = 1 - Math.exp(-dt / 70);
      x += (alvoX - x) * passo;
      y += (alvoY - y) * passo;

      ctx.clearRect(0, 0, c.width, c.height);

      ctx.fillStyle = getComputedStyle(c).color;
      const cx = x / PONTO, cy = y / PONTO, r = RAIO / PONTO, limite = r * 1.8;
      const x1 = Math.min(c.width, Math.ceil(cx + limite)), y1 = Math.min(c.height, Math.ceil(cy + limite));
      for (let j = Math.max(0, Math.floor(cy - limite)); j < y1; j++) {
        for (let i = Math.max(0, Math.floor(cx - limite)); i < x1; i++) {
          // Ondulações somadas entortam a borda e mudam devagar conforme o mouse anda
          const torto = Math.sin(i * 0.19 + j * 0.11 + t / 900) + Math.sin(j * 0.23 - i * 0.13 - t / 1100);
          const d = Math.max(0, Math.hypot(i - cx, j - cy) / r + torto * DEFORMA * 0.5);
          const onda = 1 + 0.25 * Math.sin(d * 7 - t / 260);
          if (INTENSIDADE * forca * Math.exp(-d * d * 1.6) * onda > Math.max(0.04, BAYER[(j % 4) * 4 + (i % 4)] + (acaso(i, j) - 0.5) * RUIDO + 0.02)) ctx.fillRect(i, j, 1, 1);
        }
      }
      id = requestAnimationFrame(pintar);
    }

    function seguir(e) {
      if (e.pointerType === 'touch' || calmo.matches) return;
      const caixa = quadro.getBoundingClientRect();
      alvoX = e.clientX - caixa.left - quadro.clientLeft;
      alvoY = e.clientY - caixa.top - quadro.clientTop;
      if (id) return;
      medir();
      x = alvoX;
      y = alvoY;
      ultimo = performance.now();
      id = requestAnimationFrame(pintar);
    }

    quadro.addEventListener('pointerenter', seguir);
    quadro.addEventListener('pointermove', seguir, { passive: true });
    // Ao sair do quadro, apaga todos os pontos na hora
    function limpar() {
      cancelAnimationFrame(id);
      id = 0;
      forca = 0;
      ctx.clearRect(0, 0, c.width, c.height);
    }
    quadro.addEventListener('pointerleave', limpar);
    quadro.addEventListener('pointercancel', limpar);
  });
}
