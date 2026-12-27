/* Site de Produto — Top Balões Infláveis.
 * Baseado fielmente no motor de animações e interações da skill site-de-produto:
 *   1. abertura e menu
 *   2. revelações e títulos que se montam letra por letra
 *   3. trocador de variante (produto, flutuantes, textos e cor do mundo)
 *   4. produto que viaja inclinado com a rolagem (em coordenadas do documento)
 *   5. cartões com produto saltando por cima
 *   6. seleção (+) e integração com o orçamento / WhatsApp oficial
 *   7. monte o seu projeto (toque e o item cai sobre o inflável)
 *   8. cena presa curta: fatos reais acendem conforme a rolagem
 */
(() => {
  "use strict";

  const raiz = document.documentElement;
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const faixa = (v, a, b) => limitar((v - a) / (b - a), 0, 1);
  const suave = (t) => t * t * (3 - 2 * t);

  /* ---------- 1. abertura e menu ---------- */
  let abriu = false;
  const abrir = () => { if (!abriu) { abriu = true; raiz.classList.add("pronto"); } };
  if (reduzido) abrir();
  else {
    const primeiro = $(".viajante .produto.ativo");
    if (primeiro && !primeiro.complete) primeiro.addEventListener("load", () => setTimeout(abrir, 260), { once: true });
    else setTimeout(abrir, 260);
    setTimeout(abrir, 2000);
  }

  const recado = $("#recado");
  let recadoTempo;
  function avisar(texto) {
    if (!recado) return;
    recado.textContent = texto;
    recado.classList.add("visivel");
    clearTimeout(recadoTempo);
    recadoTempo = setTimeout(() => recado.classList.remove("visivel"), 2600);
  }

  const menu = $(".menu");
  if (menu) {
    const aoRolarMenu = () => menu.classList.toggle("rolou", scrollY > 40);
    addEventListener("scroll", aoRolarMenu, { passive: true });
    aoRolarMenu();
  }

  /* ---------- 2. revelações e títulos letra por letra ---------- */
  $$("[data-revela][data-atraso]").forEach((el) => { el.style.transitionDelay = el.dataset.atraso + "ms"; });
  if (!reduzido) {
    $$("[data-letras]").forEach((el) => {
      el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
      let i = 0;
      const quebrar = (no) => {
        [...no.childNodes].forEach((filho) => {
          if (filho.nodeType === 3) {
            const frag = document.createDocumentFragment();
            filho.textContent.split(/(\s+)/).forEach((pedaco) => {
              if (!pedaco) return;
              if (/^\s+$/.test(pedaco)) { frag.append(" "); return; }
              const palavra = document.createElement("span");
              palavra.className = "p";
              palavra.setAttribute("aria-hidden", "true");
              [...pedaco].forEach((ch) => {
                const l = document.createElement("span");
                l.className = "l";
                l.style.setProperty("--i", i++);
                l.textContent = ch;
                palavra.append(l);
              });
              frag.append(palavra);
            });
            filho.replaceWith(frag);
          } else if (filho.nodeType === 1) quebrar(filho);
        });
      };
      quebrar(el);
    });
  }
  const alvosRevela = $$("[data-revela], [data-letras]");
  if (reduzido || !("IntersectionObserver" in window)) alvosRevela.forEach((el) => el.classList.add("visto"));
  else {
    const obs = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("visto"); obs.unobserve(e.target); } });
    }, { threshold: 0.25, rootMargin: "0px 0px -8% 0px" });
    alvosRevela.forEach((el) => obs.observe(el));
  }

  /* ---------- 3. trocador de variante (muda o mundo de cor) ---------- */
  const topo = $("#topo");
  const botoesVariante = $$(".trocador button");
  let automatico = null;

  function trocarVariante(v) {
    if (!topo || topo.dataset.variante === v) return;
    const anterior = topo.dataset.variante;
    $$(`.viajante .produto[data-v="${anterior}"]`).forEach((el) => {
      el.classList.add("saindo");
      setTimeout(() => el.classList.remove("saindo"), 760);
    });
    topo.dataset.variante = v;
    $$("[data-v]").forEach((el) => { if (!el.matches(".trocador button")) el.classList.toggle("ativo", el.dataset.v === v); });
    botoesVariante.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === v)));
    const botao = botoesVariante.find((b) => b.dataset.v === v);
    if (botao?.dataset.cor) raiz.style.setProperty("--mundo", botao.dataset.cor);
    if (botao?.dataset.corLuz) raiz.style.setProperty("--mundo-luz", botao.dataset.corLuz);
    resumoMonte();
  }
  function pararAutomatico() { clearInterval(automatico); automatico = null; }
  botoesVariante.forEach((b) => b.addEventListener("click", () => { pararAutomatico(); trocarVariante(b.dataset.v); }));
  if (!reduzido && botoesVariante.length > 1) {
    setTimeout(() => {
      automatico = setInterval(() => {
        if (scrollY > 60 || document.hidden) return;
        const ordem = botoesVariante.map((b) => b.dataset.v);
        trocarVariante(ordem[(ordem.indexOf(topo.dataset.variante) + 1) % ordem.length]);
      }, 4200);
    }, 2400);
  }

  if (topo && !reduzido && matchMedia("(pointer: fine)").matches) {
    topo.addEventListener("pointermove", (e) => {
      const r = topo.getBoundingClientRect();
      topo.style.setProperty("--mx", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
      topo.style.setProperty("--my", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
    }, { passive: true });
  }

  /* ---------- 4. produto que viaja inclinado com a rolagem (coordenadas do documento) ---------- */
  const viajante = $("#viajante");
  const vaga = $("#vaga");
  const paradas = $$("[data-parada]");
  const telaGrande = matchMedia("(min-width: 761px)");
  let medir = () => {};

  if (viajante && vaga && paradas.length && !reduzido) {
    const INCLINA = -15;
    const posicao = (el) => {
      let x = 0, y = 0, n = el;
      while (n) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
      return { cx: x + el.offsetWidth / 2, by: y + el.offsetHeight, w: el.offsetWidth, h: el.offsetHeight };
    };
    let pontos = null;

    const mover = () => {
      if (!pontos) return;
      const y = scrollY;
      const ultimo = pontos.length - 1;
      let k = 0;
      while (k < ultimo && y > pontos[k + 1].rolagem) k++;
      const chegou = k === ultimo;
      paradas.forEach((p, i) => p.classList.toggle("chegou", chegou && i === ultimo - 1));
      viajante.style.opacity = chegou ? "0" : "1";
      if (chegou) return;
      const a = pontos[k], b = pontos[k + 1];
      const t = faixa(y, a.rolagem, b.rolagem), s = suave(t);
      const cx = mix(a.cx, b.cx, s), by = mix(a.by, b.by, t), w = mix(a.w, b.w, s);
      const giro = Math.sin(t * Math.PI) * INCLINA * (k % 2 ? -1 : 1);
      const o = pontos[0];
      viajante.style.transform = `translate(${(cx - o.cx).toFixed(1)}px, ${(by - o.by).toFixed(1)}px) rotate(${giro.toFixed(2)}deg) scale(${(w / o.w).toFixed(4)})`;
    };

    medir = () => {
      if (!telaGrande.matches) {
        raiz.classList.remove("viagem");
        viajante.style.transform = ""; viajante.style.opacity = "";
        paradas.forEach((p) => p.classList.remove("chegou"));
        pontos = null;
        return;
      }
      raiz.classList.add("viagem");
      const lista = [vaga, ...paradas].map(posicao);
      lista.forEach((p, i) => {
        p.rolagem = i === 0 ? 0 : Math.max(lista[i - 1].rolagem + 120, p.by - p.h / 2 - innerHeight / 2);
      });
      pontos = lista;
      mover();
    };

    let pedido = false;
    addEventListener("scroll", () => {
      if (pedido) return;
      pedido = true;
      requestAnimationFrame(() => { pedido = false; mover(); });
    }, { passive: true });
    addEventListener("resize", () => medir());
    addEventListener("load", () => medir());
    if (document.fonts?.ready) document.fonts.ready.then(() => medir());
    $$("img").forEach((img) => { if (!img.complete) img.addEventListener("load", () => medir(), { once: true }); });
    medir();
  }

  /* ---------- 5. cartões: produto salta por cima ao entrar na tela ---------- */
  const cartoes = $$(".cartao");
  if (reduzido || !("IntersectionObserver" in window)) cartoes.forEach((c) => c.classList.add("chegou"));
  else {
    const obsCartao = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (!e.isIntersecting) return;
        const atraso = cartoes.indexOf(e.target) % 4 * 110;
        setTimeout(() => e.target.classList.add("chegou"), atraso);
        obsCartao.unobserve(e.target);
      });
    }, { threshold: 0.3 });
    cartoes.forEach((c) => obsCartao.observe(c));
  }

  /* ---------- 6. seleção (+) e integração com WhatsApp ---------- */
  const selecao = new Set();
  const conta = $("#conta-selecao");
  const menuSelecao = $(".menu-selecao");
  const fechoSelecao = $("#fecho-selecao");
  const waDireto = $("#fecho-whatsapp-direto");

  function atualizarSelecao() {
    if (conta) conta.textContent = selecao.size;
    if (menuSelecao) {
      menuSelecao.classList.toggle("tem", selecao.size > 0);
      menuSelecao.classList.add("pulo");
      setTimeout(() => menuSelecao.classList.remove("pulo"), 300);
    }
    const listaTexto = [...selecao].join(", ");
    if (fechoSelecao) {
      fechoSelecao.textContent = selecao.size
        ? "Sua seleção para orçamento: " + listaTexto + "."
        : "Sua seleção está vazia. Toque no + de um modelo acima ou preencha o formulário abaixo.";
    }
    if (waDireto) {
      const msg = selecao.size
        ? `Olá, Top Balões Infláveis! Gostaria de um orçamento para: ${listaTexto}.`
        : "Olá, Top Balões Infláveis! Gostaria de solicitar um orçamento de inflável personalizado.";
      waDireto.href = `https://wa.me/5511942153341?text=${encodeURIComponent(msg)}`;
    }
  }
  atualizarSelecao();

  $$(".mais").forEach((b) => b.addEventListener("click", () => {
    const item = b.dataset.item;
    const entrou = !selecao.has(item);
    entrou ? selecao.add(item) : selecao.delete(item);
    b.setAttribute("aria-pressed", String(entrou));
    b.setAttribute("aria-label", (entrou ? "Tirar " : "Pôr ") + item + (entrou ? " da seleção" : " na seleção"));
    atualizarSelecao();
    avisar(entrou ? item + " entrou na sua seleção" : item + " saiu da seleção");
  }));

  $("#copiar-selecao")?.addEventListener("click", async () => {
    if (!selecao.size) { avisar("Sua seleção ainda está vazia"); return; }
    const texto = "Minha seleção Top Balões Infláveis: " + [...selecao].join(", ");
    try { await navigator.clipboard.writeText(texto); avisar("Seleção copiada. É só colar no WhatsApp ou e-mail."); }
    catch { avisar(texto); }
  });

  /* ---------- 7. monte o seu projeto ---------- */
  const zona = $("#monte-zona");
  const monteProduto = $(".monte-produto");
  const monteTexto = $("#monte-texto");
  const montados = [];
  const LIMITE = 8;

  const base = () => botoesVariante.find((b) => b.getAttribute("aria-pressed") === "true")?.textContent.trim()
    || monteTexto?.dataset.base || "Balão de Teto";

  function resumoMonte() {
    if (!monteTexto) return;
    const nomes = [...new Set(montados)];
    monteTexto.textContent = nomes.length ? base() + " + " + nomes.join(" + ") : base() + ", padrão";
  }

  if (zona) {
    $$(".opcoes button").forEach((b) => b.addEventListener("click", () => {
      if (montados.length >= LIMITE) { avisar("Já está cheio. Comece de novo pra trocar."); return; }
      const img = document.createElement("img");
      img.className = "caido";
      img.src = b.dataset.img;
      img.alt = "";
      img.style.left = (16 + Math.random() * 68).toFixed(1) + "%";
      img.style.top = (16 + Math.random() * 68).toFixed(1) + "%";
      img.style.setProperty("--r0", (Math.random() * 120 - 60).toFixed(0) + "deg");
      img.style.setProperty("--r1", (Math.random() * 44 - 22).toFixed(0) + "deg");
      img.style.zIndex = String(Math.round(parseFloat(img.style.top)));
      zona.append(img);
      montados.push(b.dataset.nome);
      resumoMonte();
      if (reduzido) { img.classList.add("pousou"); return; }
      requestAnimationFrame(() => requestAnimationFrame(() => img.classList.add("pousou")));
      setTimeout(() => {
        monteProduto.classList.remove("tremeu");
        void monteProduto.offsetWidth;
        monteProduto.classList.add("tremeu");
      }, 420);
    }));

    $("#monte-limpar")?.addEventListener("click", () => {
      $$(".caido", zona).forEach((img) => { img.classList.add("saiu"); setTimeout(() => img.remove(), 420); });
      montados.length = 0;
      resumoMonte();
    });

    $("#monte-guardar")?.addEventListener("click", () => {
      const nomes = [...new Set(montados)];
      const item = nomes.length ? base() + " com " + nomes.join(", ") : base();
      selecao.add(item);
      atualizarSelecao();
      avisar("Guardado na seleção: " + item);
    });
  }

  /* ---------- 8. cena presa curta: fatos reais acendem com a rolagem ---------- */
  if (!reduzido) {
    $$("[data-presa]").forEach((secao) => {
      const etapas = parseInt(secao.dataset.etapas || "0", 10);
      const itens = $$(".acende li", secao);
      secao.style.setProperty("--telas", secao.dataset.telas || "2.5");
      secao.setAttribute("data-etapa", "0");
      const atualizar = () => {
        const r = secao.getBoundingClientRect();
        const percurso = secao.offsetHeight - innerHeight;
        const prog = percurso > 0 ? limitar(-r.top / percurso, 0, 1) : 1;
        secao.style.setProperty("--progresso", prog.toFixed(4));
        const etapa = etapas ? limitar(Math.floor(prog * etapas + 0.35), 0, etapas) : 0;
        if (secao.dataset.etapa !== String(etapa)) {
          secao.dataset.etapa = String(etapa);
          itens.forEach((li, i) => li.classList.toggle("acesa", i < etapa));
        }
      };
      addEventListener("scroll", () => requestAnimationFrame(atualizar), { passive: true });
      addEventListener("resize", atualizar);
      atualizar();
    });
    medir();
  }

  /* ---------- 9. formulário direto com o fabricante ---------- */
  const quoteForm = $("#quote-form");
  const formError = $("#form-error");
  const draftBox = $("#draft-box");
  const draftText = $("#draft-text");
  const waSendBtn = $("#wa-send-btn");
  const copyDraftBtn = $("#copy-draft-btn");

  if (quoteForm) {
    quoteForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const nome = $("#form-field-name").value.trim();
      const email = $("#form-field-email").value.trim();
      const zap = $("#form-field-whatsapp").value.trim();
      const msg = $("#form-field-message").value.trim();

      if (!email || !email.includes("@")) {
        formError.textContent = "Informe um e-mail válido para montar seu pedido de orçamento.";
        formError.hidden = false;
        $("#form-field-email").focus();
        return;
      }

      formError.hidden = true;
      const itens = selecao.size ? [...selecao].join(", ") : base();
      const texto = [
        "Olá, Top Balões Infláveis! Gostaria de solicitar um orçamento:",
        "",
        `Modelos de interesse: ${itens}`,
        `Nome: ${nome || "Não informado"}`,
        `E-mail: ${email}`,
        `WhatsApp: ${zap || "Não informado"}`,
        `Mensagem: ${msg || "Solicito informações e valores para projeto personalizado."}`
      ].join("\n");

      draftText.textContent = texto;
      waSendBtn.href = `https://wa.me/5511942153341?text=${encodeURIComponent(texto)}`;
      draftBox.hidden = false;
      draftBox.focus();
      avisar("Pedido montado. Clique em Abrir no WhatsApp para enviar.");
    });
  }

  copyDraftBtn?.addEventListener("click", async () => {
    const texto = draftText?.textContent;
    if (!texto) return;
    try { await navigator.clipboard.writeText(texto); avisar("Texto do pedido copiado."); }
    catch { avisar("Selecione o texto e pressione Ctrl+C."); }
  });
})();
