/* ═══════════════════════════════════════════════════════
   VISUAL Group — script.js
   ═══════════════════════════════════════════════════════ */

/* Número oficial de WhatsApp */
var WA_NUMBER = "51924171401";
var WA_DEFAULT = "Hola, quiero mi DIAGNÓSTICO gratuito. Mi negocio es: ";
function waLink(msg) {
  return "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(msg || WA_DEFAULT);
}

/* Endpoint de captura de leads (Google Apps Script → Google Sheets + correo).
   Pega aquí la URL del Web App que termina en /exec. Si queda vacío, el
   formulario usa el envío por correo de respaldo (FormSubmit). */
var LEADS_ENDPOINT = "https://script.google.com/macros/s/AKfycbyQwwVH-yDvvtR63v-af0bfjFH08zPKVTb6UB1WzUNelKBV4eaFeMUW-FtIqIqEF1Oj/exec";

/* ═══════════════════════════════════════════════════════
   MEDICIÓN · único lugar para configurar GA4 y Meta Pixel
   Con los dos campos vacíos no se carga nada ni aparece el aviso de cookies.
   ═══════════════════════════════════════════════════════ */
var MEDICION = {
  GA4_ID: "G-QEN05JMMD3",
  META_PIXEL_ID: ""  /* solo números */
};

var REDUCIR = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Eventos: click_cta (botones de diagnóstico), click_whatsapp, enviar_diagnostico, ver_etapa_embudo, click_nivel.
   Nunca pasar aquí nombre, teléfono, correo ni texto escrito por el visitante. */
function medir(evento, datos) {
  if (window.gtag) window.gtag("event", evento, datos || {});
  if (window.fbq) window.fbq("trackCustom", evento, datos || {});
}

(function () {
  if (!MEDICION.GA4_ID && !MEDICION.META_PIXEL_ID) return;
  var CLAVE = "vg_cookies";
  var guardado = null;
  try { guardado = localStorage.getItem(CLAVE); } catch (e) {}

  function cargar() {
    if (MEDICION.GA4_ID) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag("js", new Date());
      window.gtag("config", MEDICION.GA4_ID);
      var g = document.createElement("script");
      g.async = true;
      g.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(MEDICION.GA4_ID);
      document.head.appendChild(g);
    }
    if (MEDICION.META_PIXEL_ID) {
      var f = window.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
      window._fbq = f; f.push = f; f.loaded = true; f.version = "2.0"; f.queue = [];
      var m = document.createElement("script");
      m.async = true;
      m.src = "https://connect.facebook.net/en_US/fbevents.js";
      document.head.appendChild(m);
      f("init", MEDICION.META_PIXEL_ID);
      f("track", "PageView");
    }
  }

  function preguntar() {
    if (document.getElementById("cookies")) return;
    var caja = document.createElement("div");
    caja.className = "cookies"; caja.id = "cookies";
    caja.setAttribute("role", "region");
    caja.setAttribute("aria-label", "Aviso de cookies");
    caja.innerHTML = '<p>Usamos cookies de medición para saber qué páginas ayudan más. Solo se activan si las aceptas. <a href="/privacidad">Más información</a></p>' +
      '<div><button type="button" data-ok="si">Aceptar</button><button type="button" data-ok="no">Rechazar</button></div>';
    caja.addEventListener("click", function (e) {
      var r = e.target.getAttribute("data-ok");
      if (!r) return;
      var antes = guardado; guardado = r;
      try { localStorage.setItem(CLAVE, r); } catch (err) {}
      caja.remove(); document.body.classList.remove("con-cookies");
      if (r === "si" && antes !== "si") cargar();
      if (r === "no" && antes === "si") window.location.reload();
    });
    document.body.appendChild(caja);
    document.body.classList.add("con-cookies");
  }

  /* En pantallas bajas el aviso taparía el CTA principal: espera a que la persona baje un poco */
  function preguntarSinTapar() {
    preguntar();
    var caja = document.getElementById("cookies");
    var cta = document.querySelector(".hero .btn-primary, .page-hero .btn-primary, .wl-hero .btn-primary");
    function revisar() {
      var a = caja.getBoundingClientRect(), b = cta ? cta.getBoundingClientRect() : null;
      var tapa = b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      caja.style.visibility = tapa ? "hidden" : "";
      document.body.classList.toggle("con-cookies", !tapa);
      if (!tapa) { window.removeEventListener("scroll", revisar); window.removeEventListener("resize", revisar); }
    }
    window.addEventListener("scroll", revisar, { passive: true });
    window.addEventListener("resize", revisar);
    revisar();
  }

  if (guardado === "si") cargar();
  else if (guardado !== "no") preguntarSinTapar();
  var abrir = document.getElementById("cookies-abrir");
  if (abrir) { abrir.hidden = false; abrir.addEventListener("click", function () {
    var previa = document.getElementById("cookies");
    if (previa) { previa.style.visibility = ""; document.body.classList.add("con-cookies"); }
    preguntar();
  }); }
})();

/* Desde qué parte de la página se hizo clic: header, menu, hero, cierre, planes, embudo… */
function ubicacion(el) {
  if (el.getAttribute("data-ubicacion")) return el.getAttribute("data-ubicacion");
  if (el.closest(".mega, .m-menu")) return "menu";
  if (el.closest(".navbar")) return "header";
  if (el.closest(".wl-sticky")) return "barra_fija";
  if (el.closest(".hero, .page-hero, .wl-hero")) return "hero";
  if (el.closest(".funnel")) return "cierre";
  var s = el.closest("section[id]");
  return s ? s.id : "pagina";
}

document.addEventListener("click", function (e) {
  if (!e.target.closest) return;
  var w = e.target.closest('a[href*="wa.me/"]');
  if (w && w.id !== "wa-launcher") medir("click_whatsapp", { ubicacion: ubicacion(w) });
  var c = e.target.closest('a[href$="/contacto#diagnostico"]');
  if (c) {
    var plan = c.closest(".pkg-card") && c.closest(".pkg-card").querySelector(".pkg-tier, h3");
    var datos = { ubicacion: ubicacion(c), boton: (c.querySelector("strong") || c).textContent.trim().replace(/\s+/g, " ").slice(0, 60) };
    if (plan) datos.plan = plan.textContent.trim();
    medir("click_cta", datos);
  }
  var n = e.target.closest("[data-nivel]");
  if (n) medir("click_nivel", { nivel: n.getAttribute("data-nivel") });
});

/* ─── REVEAL ON SCROLL ─── */
(function () {
  var reveals = document.querySelectorAll(".reveal");

  function showAll() {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
  }

  if (REDUCIR || !("IntersectionObserver" in window)) { showAll(); return; }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });

  reveals.forEach(function (el) { io.observe(el); });
  setTimeout(showAll, 2500);
})();

/* ─── LENIS SMOOTH SCROLL (optional, guarded) ─── */
var lenis = null;
try {
  if (typeof Lenis !== "undefined" && !REDUCIR) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    var raf = function (time) { lenis.raf(time); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
} catch (err) { lenis = null; }

/* ─── NAVBAR SCROLL STATE ─── */
(function () {
  var navbar = document.getElementById("navbar");
  if (!navbar) return;
  function onScroll() {
    if (window.scrollY > 60) navbar.classList.add("scrolled");
    else navbar.classList.remove("scrolled");
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  if (lenis) lenis.on("scroll", onScroll);
  onScroll();
})();

/* ─── MENÚ DESPLEGABLE (escritorio, desde 1101px) ─── */
var cerrarPaneles = function () {};
(function () {
  var navbar = document.getElementById("navbar");
  if (!navbar) return;
  var botones = [].slice.call(navbar.querySelectorAll(".nav-links button[aria-controls]"));
  var abierto = null;

  function panelDe(b) { return document.getElementById(b.getAttribute("aria-controls")); }
  function cerrar() {
    if (!abierto) return;
    abierto.setAttribute("aria-expanded", "false");
    panelDe(abierto).classList.remove("abierto");
    panelDe(abierto).inert = true; /* sin foco desde el instante en que se cierra */
    navbar.classList.remove("menu-abierto");
    abierto = null;
  }
  function abrir(b) {
    var cambio = !!abierto;
    /* Al pasar de un panel al otro no se repite la animación, así no parpadea */
    navbar.classList.toggle("sin-transicion", cambio);
    cerrar();
    var panel = panelDe(b);
    if (panel.classList.contains("mega--rubro")) {
      var x = b.getBoundingClientRect().left - navbar.getBoundingClientRect().left;
      panel.style.setProperty("--mega-x", Math.max(16, Math.min(x, window.innerWidth - 376)) + "px");
    }
    b.setAttribute("aria-expanded", "true");
    panel.inert = false;
    panel.classList.add("abierto");
    panel.scrollTop = 0;
    navbar.classList.add("menu-abierto");
    abierto = b;
  }
  cerrarPaneles = cerrar;

  /* Con mouse o dedo decide el clic; el cierre por foco es solo para teclado */
  var puntero = false;
  document.addEventListener("pointerdown", function () { puntero = true; }, true);
  document.addEventListener("keydown", function () { puntero = false; }, true);

  botones.forEach(function (b) {
    b.addEventListener("click", function () {
      if (abierto === b) { navbar.classList.remove("sin-transicion"); cerrar(); }
      else abrir(b);
    });
    var panel = panelDe(b);
    panel.addEventListener("click", function (e) { if (e.target.closest("a")) cerrar(); });
    [b, panel].forEach(function (zona) {
      zona.addEventListener("focusout", function (e) {
        var a = e.relatedTarget;
        if (!puntero && abierto === b && a && a !== b && !panel.contains(a)) { navbar.classList.remove("sin-transicion"); cerrar(); }
      });
    });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && abierto) { var b = abierto; navbar.classList.remove("sin-transicion"); cerrar(); b.focus(); }
  });
  document.addEventListener("click", function (e) {
    if (abierto && !abierto.contains(e.target) && !panelDe(abierto).contains(e.target)) { navbar.classList.remove("sin-transicion"); cerrar(); }
  });
})();

/* ─── MENÚ EN TABLET Y CELULAR (hasta 1100px) ─── */
(function () {
  var menu   = document.getElementById("mobile-menu");
  var boton  = document.getElementById("nav-toggle");
  var navbar = document.getElementById("navbar");
  if (!menu || !boton) return;

  function poner(abrir) {
    menu.classList.toggle("open", abrir);
    menu.inert = !abrir;
    boton.classList.toggle("open", abrir);
    boton.setAttribute("aria-expanded", abrir ? "true" : "false");
    boton.setAttribute("aria-label", abrir ? "Cerrar menú" : "Abrir menú");
    navbar.classList.toggle("menu-abierto", abrir);
    document.body.classList.toggle("menu-movil", abrir);
    if (lenis) { abrir ? lenis.stop() : lenis.start(); }
  }
  function estaAbierto() { return menu.classList.contains("open"); }
  window.__closeMobileMenu = function () { if (estaAbierto()) poner(false); };

  boton.addEventListener("click", function () { poner(!estaAbierto()); });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) poner(false); });
  menu.querySelectorAll(".m-abre").forEach(function (b) {
    b.addEventListener("click", function () {
      var abrir = b.getAttribute("aria-expanded") !== "true";
      menu.querySelectorAll(".m-abre").forEach(function (o) {
        var si = o === b && abrir;
        o.setAttribute("aria-expanded", si ? "true" : "false");
        document.getElementById(o.getAttribute("aria-controls")).hidden = !si;
      });
    });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && estaAbierto()) { poner(false); boton.focus(); }
  });
  document.addEventListener("click", function (e) {
    if (estaAbierto() && !menu.contains(e.target) && !boton.contains(e.target)) poner(false);
  });
  menu.addEventListener("focusout", function (e) {
    var a = e.relatedTarget;
    if (estaAbierto() && a && a !== boton && !menu.contains(a)) poner(false);
  });

  /* Al cruzar 1100px se cierra lo que esté abierto: nunca hay dos menús a la vez */
  window.matchMedia("(max-width: 1100px)").addEventListener("change", function () {
    window.__closeMobileMenu(); cerrarPaneles();
  });
})();

/* ─── ANCLAS DE LA MISMA PÁGINA ─── */
document.addEventListener("click", function (e) {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || !e.target.closest) return;
  var a = e.target.closest('a[href*="#"]');
  if (!a || a.target === "_blank" || a.hash.length < 2) return;
  var limpio = function (p) { return p.replace(/(index)?\.html$/, "").replace(/(.)\/$/, "$1"); };
  if (a.origin !== location.origin || limpio(a.pathname) !== limpio(location.pathname)) return;
  var destino = document.getElementById(decodeURIComponent(a.hash.slice(1)));
  if (!destino) return;
  e.preventDefault();
  var pestana = a.getAttribute("data-tab");
  if (pestana) { var r = document.getElementById("pt-" + pestana); if (r) r.checked = true; }
  if (location.hash !== a.hash) history.pushState(null, "", a.hash);
  if (lenis) lenis.scrollTo(destino, { offset: -(parseFloat(getComputedStyle(destino).scrollMarginTop) || 76), duration: 1 });
  else destino.scrollIntoView({ behavior: REDUCIR ? "auto" : "smooth" });
  if (!destino.hasAttribute("tabindex")) destino.setAttribute("tabindex", "-1");
  destino.focus({ preventScroll: true });
});

/* ─── EMBUDO INTERACTIVO (home) ─── */
(function () {
  var ui = document.getElementById("embudo-ui");
  if (!ui) return;
  var lista   = ui.querySelector(".embudo-tabs");
  var tabs    = [].slice.call(ui.querySelectorAll(".embudo-tab"));
  var paneles = [].slice.call(ui.querySelectorAll(".embudo-panel"));
  var accs    = [].slice.call(ui.querySelectorAll(".embudo-acc"));
  var cuerpos = [].slice.call(ui.querySelectorAll(".embudo-cuerpo"));
  var angosto = window.matchMedia("(max-width: 900px)");
  var activa  = 0;

  function pintar() {
    var m = angosto.matches;
    tabs.forEach(function (t, i) {
      t.setAttribute("aria-selected", i === activa ? "true" : "false");
      t.tabIndex = i === activa ? 0 : -1;
      paneles[i].classList.toggle("oculta", !m && i !== activa);
      if (m) { paneles[i].removeAttribute("role"); paneles[i].removeAttribute("aria-labelledby"); paneles[i].removeAttribute("tabindex"); }
      else { paneles[i].setAttribute("role", "tabpanel"); paneles[i].setAttribute("aria-labelledby", t.id); paneles[i].tabIndex = 0; }
      cuerpos[i].hidden = m && i !== activa;
      accs[i].setAttribute("aria-expanded", i === activa ? "true" : "false");
    });
  }
  function elegir(i) {
    if (i === activa) return;
    activa = i; pintar();
    if (i >= 0) medir("ver_etapa_embudo", { etapa: tabs[i].getAttribute("data-etapa") });
  }

  lista.setAttribute("role", "tablist");
  lista.setAttribute("aria-orientation", "vertical");
  tabs.forEach(function (t, i) {
    t.setAttribute("role", "tab");
    t.setAttribute("aria-controls", paneles[i].id);
    t.addEventListener("click", function () { elegir(i); });
    t.addEventListener("keydown", function (e) {
      var n = tabs.length, d = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: n - 1 }[e.key];
      if (d === undefined) return;
      e.preventDefault();
      d = (d + n) % n; elegir(d); tabs[d].focus();
    });
  });
  accs.forEach(function (b, i) { b.addEventListener("click", function () { elegir(activa === i ? -1 : i); }); });
  angosto.addEventListener("change", function () { if (activa < 0) activa = 0; pintar(); });
  pintar();

  function entrar() { ui.classList.add("is-in"); setTimeout(function () { ui.classList.add("lista"); }, 1100); }
  if (REDUCIR || !("IntersectionObserver" in window)) { entrar(); return; }
  var io = new IntersectionObserver(function (es) {
    if (es[0].isIntersecting) { io.disconnect(); entrar(); }
  }, { threshold: 0.2 });
  io.observe(ui);
})();

/* ─── BARRA FIJA DE /web ─── */
(function () {
  var barra = document.getElementById("wl-sticky");
  if (!barra) return;
  function ver() { barra.classList.toggle("show", window.scrollY > 620); }
  window.addEventListener("scroll", ver, { passive: true });
  ver();
})();

/* ═══════════════════════════════════════════════════════
   ASESOR VISUAL (respuestas programadas + derivación a WhatsApp)
   ═══════════════════════════════════════════════════════ */
(function () {
  var widget = document.getElementById("wa-widget");
  if (!widget) return;

  var launcher = document.getElementById("wa-launcher");
  var panel    = document.getElementById("wa-panel");
  var headX    = document.getElementById("wa-head-x");
  var teaser   = document.getElementById("wa-teaser");
  var teaserX  = document.getElementById("wa-teaser-x");
  var cta      = document.getElementById("wa-cta");
  var body     = document.getElementById("wa-body") || panel && panel.querySelector(".wa-body");
  var quick    = document.getElementById("wa-quick");
  var foot      = panel && panel.querySelector(".wa-foot");

  /* ── normalización de texto (minúsculas, sin tildes ni signos) ── */
  function norm(s) {
    return (s || "")
      .toLowerCase()
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9ñ\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  /* ── atajos para derivar a WhatsApp con contexto ── */
  function waChip(label, msg) { return { t: label, wa: msg }; }
  var DIAG_MSG = "Hola, quiero mi DIAGNÓSTICO gratuito. Mi negocio es: ";
  var ASESOR = waChip("Hablar con una persona", "Hola, quisiera hablar con una persona de VISUAL Group.");
  var DIAGNOSTICO = { t: "Quiero mi diagnóstico", q: "__link:/contacto#diagnostico" };

  /* ═══ BASE DE CONOCIMIENTO ═══
     Cada intención: kw (palabras clave), a (respuesta HTML), c (chips de seguimiento). */
  var KB = [
    {
      id: "saludo",
      kw: ["hola", "buenas", "buenos dias", "buenas tardes", "buenas noches", "que tal", "hey", "holi", "saludos"],
      a: "Hola, soy el <strong>Asesor VISUAL</strong>. Te cuento cómo funciona el embudo, te doy precios o te paso con una persona. ¿Qué necesitas?",
      c: [{ t: "Cómo funciona", q: "embudo" }, { t: "Precios", q: "precios" }, DIAGNOSTICO]
    },
    {
      id: "embudo",
      kw: ["embudo", "embudos", "como funciona", "visual ventas", "funnel", "etapas", "etapa", "sistema", "vender mas", "mas ventas", "clientes nuevos"],
      a: "<strong>VISUAL Ventas</strong> es un sistema de cuatro etapas:<br><br><strong>Atracción:</strong> que te descubra la persona correcta.<br><strong>Interacción:</strong> que te conozca y confíe.<br><strong>Conversión:</strong> que te escriba, reserve o compre.<br><strong>Fidelización:</strong> que vuelva y te recomiende.<br><br>Empezamos por la etapa donde hoy pierdes más clientes.",
      c: [{ t: "Ver ejemplos por rubro", q: "__link:/embudos" }, { t: "Niveles y precios", q: "precios" }, DIAGNOSTICO]
    },
    {
      id: "diagnostico",
      kw: ["diagnostico", "diagnostico gratuito", "reunion", "meet", "agendar", "cita", "asesoria", "gratis", "gratuito"],
      a: "Son <strong>20 minutos por Meet</strong>, sin costo y sin compromiso. Revisamos tu caso y te llevas una hoja con tus cuatro etapas, dónde se escapan ventas y tres mejoras concretas.",
      c: [{ t: "Llenar el formulario", q: "__link:/contacto#diagnostico" }, waChip("Pedirlo por WhatsApp", DIAG_MSG)]
    },
    {
      id: "servicios",
      kw: ["servicio", "servicios", "que hacen", "que ofrecen", "a que se dedican", "que ofreces", "ayudan", "hacen"],
      a: "Construimos el embudo que lleva a tu cliente desde el anuncio hasta la venta:<br><br><strong>Atraer:</strong> Meta Ads, Google Ads, reels y video.<br><strong>Interactuar:</strong> redes sociales, branding y diseño.<br><strong>Convertir:</strong> landing, web, tienda online y agentes de IA.<br><strong>Fidelizar:</strong> email, reportes y cobertura de eventos.",
      c: [{ t: "Ver servicios", q: "__link:/servicios" }, { t: "Precios", q: "precios" }, DIAGNOSTICO]
    },
    {
      id: "precios",
      kw: ["precio", "precios", "cuanto cuesta", "cuanto sale", "costo", "costos", "tarifa", "tarifas", "plan", "planes", "paquete", "paquetes", "cotizacion", "presupuesto", "vale", "cuanto", "nivel", "niveles", "arranque", "motor", "escala"],
      a: "Precios en soles, más IGV (entre paréntesis, el total con IGV):<br><br><strong>VISUAL Ventas Arranque:</strong> desde S/ 1,990 (S/ 2,348.20). Motor y Escala se cotizan después del diagnóstico.<br><strong>Redes:</strong> S/ 900 (S/ 1,062), S/ 1,200 (S/ 1,416) o S/ 1,600 (S/ 1,888) al mes.<br><strong>Redes + Ads:</strong> desde S/ 3,000 (S/ 3,540) al mes.<br><strong>Landing:</strong> S/ 1,990 (S/ 2,348.20). <strong>Sitio corporativo:</strong> desde S/ 3,490 (S/ 4,118.20). <strong>Tienda online:</strong> desde S/ 6,490 (S/ 7,658.20).<br><strong>Cobertura de eventos:</strong> desde S/ 200 (S/ 236) por jornada.<br><br>La inversión en anuncios se paga aparte.",
      c: [{ t: "Ver qué incluye", q: "__link:/servicios#planes" }, DIAGNOSTICO, waChip("Cotizar por WhatsApp", "Hola, quisiera una cotización de VISUAL Group. Mi negocio es: ")]
    },
    {
      id: "redes",
      kw: ["redes", "red social", "redes sociales", "contenido", "community", "instagram", "tiktok", "social media", "publicaciones", "posts", "historias", "stories", "manejo de redes"],
      a: "Las redes son la etapa de <strong>interacción</strong>: ahí te conocen y empiezan a confiar. <strong>Redes</strong> va desde S/ 900 al mes más IGV (S/ 1,062 en total) y <strong>Redes + Ads</strong> desde S/ 3,000 al mes más IGV (S/ 3,540 en total). La inversión en anuncios se paga aparte.",
      c: [{ t: "Ver qué incluye", q: "__link:/servicios#planes" }, { t: "Reels y video", q: "reels" }, DIAGNOSTICO]
    },
    {
      id: "reels",
      kw: ["reel", "reels", "video", "videos", "grabacion", "produccion", "edicion"],
      a: "Hacemos guion, grabación y edición de <strong>reels y video</strong> corto. Cada pieza lleva a un siguiente paso: tu página o tu WhatsApp. Están incluidos en Redes y en Redes + Ads, de 4 a 15 reels al mes.",
      c: [{ t: "Ver casos", q: "__link:/portafolio" }, { t: "Precios", q: "precios" }, ASESOR]
    },
    {
      id: "ads",
      kw: ["ads", "publicidad", "campana", "campanas", "pauta", "meta ads", "google ads", "facebook ads", "anuncios", "anuncio", "remarketing"],
      a: "Los anuncios abren el embudo: hacen que te descubra la persona correcta. Trabajamos con <strong>Meta Ads y Google Ads</strong>. <strong>Redes + Ads</strong> va desde S/ 3,000 al mes más IGV (S/ 3,540 en total). La inversión en anuncios es un monto aparte que definimos contigo antes de empezar.",
      c: [{ t: "Ver qué incluye", q: "__link:/servicios#planes" }, DIAGNOSTICO, waChip("Consultar por Ads", "Hola, me interesa Redes + Ads de VISUAL Group. Mi negocio es: ")]
    },
    {
      id: "ia",
      kw: ["ia", "inteligencia artificial", "agente de ia", "agentes de ia", "chatbot", "bot", "automatizar", "automatizacion", "automatizaciones"],
      a: "Usamos IA para lanzar antes y personas para que venda. La estrategia y la revisión final son de nuestro equipo.<br><br>También preparamos <strong>agentes de IA</strong> que responden dudas y califican consultas. Se cotizan según tu caso.<br><br>Yo no uso IA: mis respuestas están programadas.",
      c: [DIAGNOSTICO, waChip("Consultar por agentes", "Hola, quiero un agente de IA para mi negocio. Mi negocio es: ")]
    },
    {
      id: "email",
      kw: ["email marketing", "correos", "newsletter", "mailing", "fidelizar", "fidelizacion", "que vuelvan"],
      a: "El <strong>email marketing</strong> sirve para volver a hablarle a quien ya te conoce: novedades, recordatorios y seguimiento después de la compra. Se cotiza según tu caso.",
      c: [DIAGNOSTICO, ASESOR]
    },
    {
      id: "web",
      kw: ["web", "pagina", "pagina web", "sitio", "sitio web", "landing", "tienda", "tienda online", "ecommerce", "e commerce", "desarrollo web", "pagina de ventas"],
      a: "La web es la etapa donde la visita se convierte en consulta:<br><br><strong>Landing:</strong> S/ 1,990 (S/ 2,348.20 con IGV).<br><strong>Sitio corporativo:</strong> desde S/ 3,490 (S/ 4,118.20 con IGV).<br><strong>Tienda online:</strong> desde S/ 6,490 (S/ 7,658.20 con IGV).<br><br>Son de pago único.",
      c: [{ t: "Ver páginas web", q: "__link:/web" }, waChip("Quiero mi web", "Hola, quiero cotizar una página web o tienda online con VISUAL Group. Mi negocio es: ")]
    },
    {
      id: "cobertura",
      kw: ["cobertura", "foto", "fotos", "fotografia", "evento", "eventos", "sesion", "grabacion evento", "audiovisual", "filmacion"],
      a: "Hacemos <strong>cobertura de eventos</strong> por jornada:<br><br><strong>Básica</strong> (1 a 2 h): S/ 200 a 400 (S/ 236 a 472 con IGV).<br><strong>Intermedia</strong> (3 a 5 h): S/ 600 a 1,000 (S/ 708 a 1,180 con IGV).<br><strong>Completa</strong> (6 a 8 h): S/ 1,200 a 1,600 (S/ 1,416 a 1,888 con IGV).",
      c: [waChip("Reservar cobertura", "Hola, quiero reservar una cobertura audiovisual. La fecha y el evento son: "), { t: "Ver qué incluye", q: "__link:/servicios#planes" }]
    },
    {
      id: "branding",
      kw: ["branding", "marca", "logo", "logotipo", "identidad", "diseno grafico", "diseno", "imagen de marca", "manual de marca"],
      a: "Trabajamos <strong>branding y diseño</strong>: identidad visual y piezas coherentes para que tu marca se reconozca. Es parte de la etapa de interacción, donde el cliente te conoce y confía.",
      c: [{ t: "Ver casos", q: "__link:/portafolio" }, ASESOR]
    },
    {
      id: "rubros",
      kw: ["rubro", "rubros", "taller", "talleres", "automotriz", "autos", "repuestos", "restaurante", "restaurantes", "comida", "viajes", "agencia de viajes", "turismo"],
      a: "Tenemos tres ejemplos ilustrativos de cómo se vería el embudo: taller mecánico, restaurante y agencia de viajes. Si tu negocio es otro, lo vemos en el diagnóstico.",
      c: [{ t: "Automotriz", q: "__link:/embudos#automotriz" }, { t: "Restaurantes", q: "__link:/embudos#restaurantes" }, { t: "Agencias de viajes", q: "__link:/embudos#viajes" }, DIAGNOSTICO]
    },
    {
      id: "portafolio",
      kw: ["portafolio", "proyectos", "casos", "trabajos", "ejemplos", "clientes", "referencias", "casos de exito", "muestras", "han hecho"],
      a: "Hemos trabajado con <strong>Confluencia de Liderazgo, Perú Crafted Experiences, Impacto Evangelístico, Online Impacto, Colegio Elim, Transportes Bracar y Quick &amp; Better</strong>, entre otras marcas. En cada caso indicamos qué etapas del embudo trabajamos.",
      c: [{ t: "Ver casos", q: "__link:/portafolio" }, { t: "Precios", q: "precios" }, ASESOR]
    },
    {
      id: "nosotros",
      kw: ["nosotros", "quienes son", "quien es", "empresa", "agencia", "equipo", "diseñadores", "desarrolladores", "sobre ustedes", "acerca"],
      a: "Somos <strong>VISUAL Group</strong>, de Lima. No somos una agencia más de contenido: construimos el embudo que lleva a tu cliente desde el anuncio hasta la venta, con diseñadores, realizadores audiovisuales y desarrolladores web.",
      c: [{ t: "Conocer más", q: "__link:/nosotros" }, { t: "Cómo funciona", q: "embudo" }]
    },
    {
      id: "contacto",
      kw: ["contacto", "contactar", "telefono", "numero", "celular", "correo", "email", "mail", "escribir", "llamar", "como los contacto", "comunicar"],
      a: "WhatsApp: <strong>+51 924 171 401</strong><br>Correo: <strong>administracion@visualgroup.net</strong><br>Instagram y TikTok: <strong>@visualgroup_pe</strong>",
      c: [ASESOR, DIAGNOSTICO]
    },
    {
      id: "ubicacion",
      kw: ["ubicacion", "donde estan", "direccion", "lima", "peru", "presencial", "oficina", "ciudad", "atienden en"],
      a: "Estamos en <strong>Lima, Perú</strong>. Trabajamos online con clientes de otras ciudades, y las grabaciones o coberturas se coordinan según el proyecto.",
      c: [ASESOR, { t: "Ver servicios", q: "servicios" }]
    },
    {
      id: "horario",
      kw: ["horario", "atencion", "cuando atienden", "horarios", "disponible", "abierto", "atienden"],
      a: "Atendemos de <strong>lunes a sábado</strong>. Puedes dejarnos tu mensaje por WhatsApp a cualquier hora.",
      c: [ASESOR]
    },
    {
      id: "tiempos",
      kw: ["tiempo", "cuanto demora", "cuanto tarda", "entrega", "plazo", "demora", "cuando entregan", "rapido"],
      a: "Depende del alcance, así que prefiero no darte un plazo sin ver tu caso. Después del diagnóstico te damos un cronograma.",
      c: [DIAGNOSTICO, ASESOR]
    },
    {
      id: "pago",
      kw: ["igv", "impuesto", "impuestos", "pago", "pagos", "formas de pago", "factura", "facturacion", "boleta", "yape", "plin", "transferencia", "medios de pago"],
      a: "Emitimos comprobante. Los precios publicados son más IGV. Redes y Redes + Ads se pagan cada mes, la web es pago único y la cobertura es por jornada. Una persona del equipo te confirma los medios de pago.",
      c: [ASESOR]
    },
    {
      id: "porque",
      kw: ["por que", "porque elegir", "ventaja", "diferencia", "mejor", "garantia", "garantizan", "garantizan ventas", "confianza", "resultados"],
      a: "El contenido es una parte. Lo conectamos con anuncios, web, WhatsApp y seguimiento para que cada pieza lleve a la siguiente.<br><br>No garantizamos ventas: también dependen de tu oferta, tu precio y tu atención. Sí te mostramos qué se hizo, qué pasó y qué vamos a mejorar.",
      c: [{ t: "Ver casos", q: "__link:/portafolio" }, DIAGNOSTICO]
    },
    {
      id: "contratar",
      kw: ["contratar", "quiero empezar", "empezar", "comenzar", "contrato", "adquirir", "comprar", "si quiero", "me interesa", "como contrato"],
      a: "El primer paso es el <strong>diagnóstico gratuito</strong>: vemos tu caso y te decimos por qué etapa conviene empezar.",
      c: [DIAGNOSTICO, waChip("Empezar por WhatsApp", DIAG_MSG)]
    },
    {
      id: "asesor",
      kw: ["asesor", "asesora", "humano", "persona", "hablar con alguien", "whatsapp", "representante", "ejecutivo", "atencion personal"],
      a: "Claro, te paso con una persona del equipo por WhatsApp.",
      c: [ASESOR]
    },
    {
      id: "gracias",
      kw: ["gracias", "muchas gracias", "ok gracias", "genial gracias", "perfecto gracias"],
      a: "De nada. Si quieres avanzar, agenda tu diagnóstico gratuito o escríbenos por WhatsApp.",
      c: [DIAGNOSTICO, ASESOR]
    }
  ];

  var FALLBACK = {
    a: "No tengo esa respuesta programada. Una persona del equipo te puede ayudar por WhatsApp.",
    c: [ASESOR, { t: "Cómo funciona", q: "embudo" }, { t: "Precios", q: "precios" }]
  };

  /* ── motor de coincidencia por palabras clave ── */
  function match(text) {
    var q = " " + norm(text) + " ";
    var best = null, bestScore = 0;
    for (var i = 0; i < KB.length; i++) {
      var intent = KB[i], score = 0;
      for (var j = 0; j < intent.kw.length; j++) {
        var kw = intent.kw[j];
        if (q.indexOf(" " + kw + " ") !== -1 || q.indexOf(" " + kw) !== -1 && kw.length > 4) {
          score += kw.indexOf(" ") !== -1 ? 3 : 2; /* frases pesan más */
        }
      }
      if (score > bestScore) { bestScore = score; best = intent; }
    }
    return bestScore >= 2 ? best : FALLBACK;
  }

  /* ── render de mensajes ── */
  function scrollDown() { if (body) body.scrollTop = body.scrollHeight; }

  function addMsg(html, who) {
    if (!body) return;
    var el = document.createElement("div");
    el.className = "wa-msg" + (who === "user" ? " wa-msg--user" : "");
    el.innerHTML = html + '<span class="wa-time">' + (who === "user" ? "Tú" : "Asesor VISUAL") + "</span>";
    body.appendChild(el);
    scrollDown();
  }

  var typingEl = null;
  function showTyping() {
    if (!body || typingEl) return;
    typingEl = document.createElement("div");
    typingEl.className = "wa-typing";
    typingEl.innerHTML = "<i></i><i></i><i></i>";
    body.appendChild(typingEl);
    scrollDown();
  }
  function hideTyping() {
    if (typingEl && typingEl.parentNode) typingEl.parentNode.removeChild(typingEl);
    typingEl = null;
  }

  /* ── chips de sugerencia dinámicos ── */
  function renderChips(chips) {
    if (!quick) return;
    quick.innerHTML = "";
    (chips || []).forEach(function (chip) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = chip.t;
      if (chip.wa) {
        btn.className = "wa-chip-wa";
        btn.addEventListener("click", function () { goWhatsApp(chip.wa); });
      } else if (chip.q && chip.q.indexOf("__link:") === 0) {
        var href = chip.q.slice(7);
        btn.addEventListener("click", function () {
          if (href === "/contacto#diagnostico") medir("click_cta", { ubicacion: "chat", boton: chip.t });
          closePanel(); window.location.href = href;
        });
      } else {
        btn.addEventListener("click", function () { handleUser(chip.t, chip.q); });
      }
      quick.appendChild(btn);
    });
  }

  function goWhatsApp(msg) {
    var url = waLink(msg);
    if (cta) cta.setAttribute("href", url);
    addMsg("Abriendo WhatsApp para continuar por ahí.", "bot");
    medir("click_whatsapp", { ubicacion: "chat" });
    window.open(url, "_blank", "noopener");
  }

  /* ── flujo de respuesta ── */
  function respond(intent) {
    showTyping();
    var delay = 500 + Math.min(900, (intent.a.length / 90) * 500);
    setTimeout(function () {
      hideTyping();
      addMsg(intent.a, "bot");
      renderChips(intent.c);
    }, delay);
  }

  /* handleUser: query opcional fuerza una intención (desde chips); si no, se infiere del texto */
  function handleUser(displayText, forcedQuery) {
    var text = displayText || "";
    addMsg(text.replace(/</g, "&lt;"), "user");
    renderChips([]);
    var intent;
    if (forcedQuery && forcedQuery.indexOf("__link:") !== 0) {
      intent = findById(forcedQuery) || match(forcedQuery);
    } else {
      intent = match(text);
    }
    respond(intent);
  }
  function findById(id) {
    for (var i = 0; i < KB.length; i++) if (KB[i].id === id) return KB[i];
    return null;
  }

  /* ── construir barra de entrada (input + enviar) ── */
  var input = null;
  (function buildInput() {
    if (!foot) return;
    if (cta) cta.style.display = "none"; /* reemplazamos el CTA fijo por el chat + chip verde */
    var bar = document.createElement("div");
    bar.className = "wa-inputbar";
    bar.innerHTML =
      '<input type="text" class="wa-input" id="wa-input" autocomplete="off" ' +
      'placeholder="Escribe tu pregunta…" aria-label="Escribe tu mensaje para el Asesor VISUAL">' +
      '<button type="button" class="wa-send" id="wa-send" aria-label="Enviar">' +
      '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg></button>';
    var hint = document.createElement("p");
    hint.className = "wa-hint";
    hint.textContent = "Respuestas programadas. También te paso con una persona.";
    foot.appendChild(bar);
    foot.appendChild(hint);

    input = bar.querySelector("#wa-input");
    var send = bar.querySelector("#wa-send");

    function submit() {
      var v = (input.value || "").trim();
      if (!v) return;
      input.value = "";
      handleUser(v, null);
    }
    send.addEventListener("click", submit);
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); submit(); }
    });
  })();

  /* chips iniciales (bajo el saludo que ya está en el HTML) */
  renderChips([
    { t: "Cómo funciona", q: "embudo" },
    { t: "Precios", q: "precios" },
    DIAGNOSTICO,
    ASESOR
  ]);

  /* ───── apertura / cierre del panel y teaser ───── */
  setTimeout(function () { if (launcher) launcher.classList.add("ready"); }, 1200);

  var greeted = false;
  function openPanel() {
    if (!panel) return;
    panel.classList.add("open");
    hideTeaser(true);
    if (!greeted) { greeted = true; setTimeout(function () { if (input) input.focus(); }, 350); }
  }
  function closePanel() { if (panel) panel.classList.remove("open"); }
  function togglePanel() {
    if (!panel) return;
    panel.classList.contains("open") ? closePanel() : openPanel();
  }
  function hideTeaser(remember) {
    if (teaser) teaser.classList.remove("show");
    if (remember) { try { sessionStorage.setItem("waTeaserSeen", "1"); } catch (e) {} }
  }
  function showTeaser() {
    var seen = false;
    try { seen = sessionStorage.getItem("waTeaserSeen") === "1"; } catch (e) {}
    if (seen) return;
    if (panel && panel.classList.contains("open")) return;
    if (teaser) teaser.classList.add("show");
  }

  if (launcher) {
    launcher.addEventListener("click", function (e) { e.preventDefault(); togglePanel(); });
  }
  if (headX) headX.addEventListener("click", closePanel);
  if (teaser) {
    teaser.addEventListener("click", function (e) { if (e.target === teaserX) return; openPanel(); });
  }
  if (teaserX) {
    teaserX.addEventListener("click", function (e) { e.stopPropagation(); hideTeaser(true); });
  }

  setTimeout(showTeaser, 6000);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && panel && panel.classList.contains("open")) { closePanel(); if (launcher) launcher.focus(); } });
})();

/* ─── FORMULARIO DE DIAGNÓSTICO ───
   Los datos van a la hoja de contactos (LEADS_ENDPOINT). Solo se dice que
   llegaron si el servidor lo confirma; en cualquier otro caso se pide
   continuar por WhatsApp. */
(function () {
  var form   = document.getElementById("contact-form");
  var estado = document.getElementById("form-status");
  if (!form) return;
  var boton = form.querySelector(".form-submit");

  function avisar(titulo, url) {
    estado.innerHTML = "";
    var p = document.createElement("p"); p.textContent = titulo;
    var a = document.createElement("a");
    a.className = "btn-primary btn-wa"; a.href = url; a.target = "_blank"; a.rel = "noopener";
    a.setAttribute("data-ubicacion", "formulario"); a.textContent = "Continuar en WhatsApp";
    estado.appendChild(p); estado.appendChild(a);
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (boton.disabled) return;
    var d = new FormData(form);
    var v = function (k) { return (d.get(k) || "").toString().trim(); };

    var wa = "Hola, soy " + v("nombre") + " y quiero mi DIAGNÓSTICO gratuito. Mi negocio es: " + v("negocio") +
      " (" + v("rubro") + "). Quiero mejorar: " + v("servicio") + ".";
    if (v("mensaje")) wa += " " + v("mensaje");
    var url = waLink(wa);

    /* La hoja recibe nombre, correo, telefono, servicio, mensaje y origen */
    var envio = new FormData();
    envio.append("nombre", v("nombre"));
    envio.append("correo", v("correo"));
    envio.append("telefono", v("telefono").replace(/^\+/, ""));
    envio.append("servicio", v("servicio"));
    envio.append("mensaje", "Negocio: " + v("negocio") + "\nRubro: " + v("rubro") +
      (v("mensaje") ? "\nMensaje: " + v("mensaje") : "") +
      "\nAcepta tratamiento de datos: " + (v("acepta_datos") || "No") +
      "\nAcepta novedades: " + (v("acepta_novedades") || "No"));
    envio.append("origen", location.origin + location.pathname);

    window.open(url, "_blank", "noopener");
    avisar("Continúa en WhatsApp para confirmar tu solicitud.", url);
    boton.disabled = true;
    medir("enviar_diagnostico", { rubro: v("rubro"), mejora: v("servicio") });

    var listo = false;
    function seguir(confirmado) {
      if (listo) return;
      listo = true; boton.disabled = false;
      if (navigator.onLine === false) return; /* sin conexión: los datos quedan escritos */
      try {
        sessionStorage.setItem("vg_wa", url);
        sessionStorage.setItem("vg_ok", confirmado ? "1" : "0");
      } catch (err) {}
      location.href = "/gracias";
    }
    fetch(LEADS_ENDPOINT, { method: "POST", body: envio, keepalive: true })
      .then(function (r) { return r.json(); })
      .then(function (r) { seguir(!!(r && r.ok === true)); })
      .catch(function () { seguir(false); });
    setTimeout(function () { seguir(false); }, 7000);
  });
})();

/* ─── /gracias ─── */
(function () {
  var a = document.getElementById("gracias-wa");
  if (!a) return;
  try {
    var url = sessionStorage.getItem("vg_wa");
    if (url && url.indexOf("https://wa.me/" + WA_NUMBER + "?") === 0) a.href = url;
    if (sessionStorage.getItem("vg_ok") === "1")
      document.getElementById("gracias-texto").textContent = "Ya tenemos tus datos. Falta un paso: envíanos el mensaje por WhatsApp y coordinamos el día y la hora de tu diagnóstico.";
  } catch (e) {}
})();
