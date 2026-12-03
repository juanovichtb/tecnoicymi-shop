/* ===== EDITAR AQUÍ: número de WhatsApp (formato internacional sin +) ===== */
const WHATSAPP = "593982541923";
const MENSAJE_GENERAL = "Hola, quiero ayuda para elegir mi McAfee.";

function enlaceWa(mensaje) {
  return "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(mensaje);
}

/* ===== EDITAR AQUÍ: productos y precios referenciales (USD) ===== */
const PRODUCTOS = [
  {
    id: "antivirus", nombre: "McAfee AntiVirus", icono: "🖥️", etiqueta: "",
    situacion: "“Solo quiero que mi computadora no se llene de virus.”",
    paraQuien: "Una sola PC con Windows para navegar, estudiar o trabajar.",
    queHace: "Protege de virus y páginas peligrosas. Es la opción más económica.",
    limite: "No sirve para Mac ni celular.",
    dispositivos: "1 PC", sistemas: "Windows 11 y 10",
    duraciones: [{ anios: 1, precio: 4.99 }, { anios: 3, precio: 24.99 }],
    dispositivosMensaje: "1 PC"
  },
  {
    id: "total", nombre: "McAfee Total Protection", icono: "🛒", etiqueta: "Más elegido",
    situacion: "“Compro por internet, uso mi banco en línea y quiero estar tranquilo.”",
    paraQuien: "Quien hace pagos, compras o transferencias desde su equipo.",
    queHace: "Suma al antivirus: VPN para Wi-Fi públicas, aviso si tus datos aparecen filtrados en internet, gestor de contraseñas y protección al navegar.",
    limite: "",
    dispositivos: "Según el paquete, 1 dispositivo", sistemas: "Windows, Mac, Android, iOS y ChromeOS",
    duraciones: [{ anios: 1, precio: 9.99 }, { anios: 3, precio: 24.99 }],
    dispositivosMensaje: "1 dispositivo"
  },
  {
    id: "livesafe", nombre: "McAfee LiveSafe", icono: "🏠", etiqueta: "",
    situacion: "“En mi casa todos tenemos varios aparatos.”",
    paraQuien: "Familias con computadora, laptop, celular y tablet.",
    queHace: "Suma cobertura de dispositivos ilimitados (según el producto), herramientas para cuidar lo que ven los hijos en internet y ayuda para que el equipo funcione mejor y limpiar archivos.",
    limite: "Dispositivos ilimitados: confirma las condiciones por WhatsApp.",
    dispositivos: "Ilimitados (confirmar condiciones)", sistemas: "Windows, Mac, Android, iOS y ChromeOS",
    duraciones: [{ anios: 1, precio: 36 }],
    dispositivosMensaje: "dispositivos ilimitados"
  },
  {
    id: "mobile", nombre: "McAfee Mobile Security (solo Android)", icono: "📱", etiqueta: "",
    situacion: "“Me llegan mensajes y links raros por WhatsApp y SMS.”",
    paraQuien: "Quien quiere proteger su celular Android.",
    queHace: "Avisa si un mensaje, link o correo parece estafa; protege la conexión en Wi-Fi públicas; revisa si tus datos se filtraron; escanea virus y malware.",
    limite: "No protege la PC. La clave NO se ingresa en la app: se activa en mcafee.com/activate y luego inicias sesión en la app con la misma cuenta.",
    dispositivos: "1", sistemas: "Android 10 o superior",
    duraciones: [{ anios: 1, precio: 9.99 }],
    dispositivosMensaje: "1 dispositivo Android"
  }
];

/* Tabla comparativa: true = ✔, false = ✖, texto = se muestra tal cual */
const COMPARATIVA = [
  { fila: "Dispositivos", valores: ["1 PC", "1 dispositivo (según paquete)", "Ilimitados (confirmar)", "1 celular"] },
  { fila: "Sistemas", valores: ["Windows", "Windows, Mac, Android, iOS, ChromeOS", "Windows, Mac, Android, iOS, ChromeOS", "Android"] },
  { fila: "VPN para Wi-Fi públicas", valores: [false, true, "Consultar", true] },
  { fila: "Aviso de datos filtrados", valores: [false, true, "Consultar", true] },
  { fila: "Control familiar", valores: [false, false, true, false] }
];

/* ===== EDITAR AQUÍ: preguntas frecuentes ===== */
const PREGUNTAS = [
  { q: "¿Es original?", a: "Sí. Te entregamos una clave oficial y la activas tú mismo en la página de McAfee." },
  { q: "¿Cómo la activo?", a: "Te guiamos paso a paso por WhatsApp. Solo necesitas tu clave y tu correo." },
  { q: "¿Sirve en mi equipo?", a: "Revisa la sección de requisitos. Si tienes dudas, escríbenos y lo revisamos contigo." },
  { q: "¿Qué diferencia hay entre AntiVirus, Total Protection y LiveSafe?", a: "AntiVirus protege una PC con Windows de virus y páginas peligrosas. Total Protection agrega VPN, aviso de datos filtrados, gestor de contraseñas y protección al navegar. LiveSafe está pensado para familias: cubre dispositivos ilimitados (según el producto) y trae herramientas para cuidar lo que ven los hijos." },
  { q: "¿Necesito una tarjeta para activar?", a: "Algunas claves piden registrar un método de pago al activar. Te avisamos antes de comprar." },
  { q: "¿Qué pasa cuando vence?", a: "Deja de actualizarse. Puedes renovar con nosotros." },
  { q: "¿Tengo soporte después de comprar?", a: "Sí, durante la instalación y la activación." },
  { q: "¿La garantía es la de McAfee?", a: "La garantía de reembolso de McAfee aplica a compras directas en su tienda. Nosotros damos soporte propio para las claves que vendemos." }
];

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const dinero = n => "$" + (Number.isInteger(n) ? n : n.toFixed(2));
const textoAnios = n => n + (n === 1 ? " año" : " años");

/* Enlaces WhatsApp generales */
function enlacesGenerales() {
  $$('[data-wa="general"]').forEach(a => { a.href = enlaceWa(MENSAJE_GENERAL); });
}

/* Tema claro/oscuro */
function iniciarTema() {
  const btn = $("#btnTema");
  const raiz = document.documentElement;
  let guardado = null;
  try { guardado = localStorage.getItem("tema"); } catch (e) {}
  const tema = guardado || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "oscuro" : "claro");
  aplicar(tema);
  function aplicar(t) {
    raiz.setAttribute("data-tema", t);
    btn.textContent = t === "oscuro" ? "☀️" : "🌙";
    btn.setAttribute("aria-label", t === "oscuro" ? "Cambiar a modo claro" : "Cambiar a modo oscuro");
  }
  btn.addEventListener("click", () => {
    const nuevo = raiz.getAttribute("data-tema") === "oscuro" ? "claro" : "oscuro";
    aplicar(nuevo);
    try { localStorage.setItem("tema", nuevo); } catch (e) {}
  });
}

/* Menú hamburguesa */
function iniciarMenu() {
  const btn = $("#btnMenu"), menu = $("#menu");
  const cerrar = () => { menu.classList.remove("abierto"); btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-label", "Abrir menú"); };
  btn.addEventListener("click", () => {
    const abierto = menu.classList.toggle("abierto");
    btn.setAttribute("aria-expanded", String(abierto));
    btn.setAttribute("aria-label", abierto ? "Cerrar menú" : "Abrir menú");
  });
  $$("a", menu).forEach(a => a.addEventListener("click", cerrar));
  document.addEventListener("keydown", e => { if (e.key === "Escape") cerrar(); });
}

/* Tarjetas de producto */
function crearTarjeta(p) {
  const art = document.createElement("article");
  art.className = "tarjeta tarjeta-producto" + (p.etiqueta ? " destacada" : "");
  art.id = "prod-" + p.id;
  const opciones = p.duraciones.map((d, i) => `<option value="${i}">${textoAnios(d.anios)}</option>`).join("");
  art.innerHTML = `
    ${p.etiqueta ? `<span class="insignia">${p.etiqueta}</span>` : ""}
    <div class="icono-grande" aria-hidden="true">${p.icono}</div>
    <h3>${p.nombre}</h3>
    <p class="situacion">${p.situacion}</p>
    <p><strong>Para quién:</strong> ${p.paraQuien}</p>
    <p>${p.queHace}</p>
    ${p.limite ? `<p class="limite">⚠️ ${p.limite}</p>` : ""}
    <ul>
      <li>Dispositivos: ${p.dispositivos}</li>
      <li>Sistemas: ${p.sistemas}</li>
    </ul>
    <label for="dur-${p.id}">Duración</label>
    <select class="selector" id="dur-${p.id}" ${p.duraciones.length === 1 ? "disabled" : ""}>${opciones}</select>
    <p class="precio" aria-live="polite"></p>
    <p class="precio-nota">precio referencial, confírmalo por WhatsApp</p>
    <a class="boton boton-wa" href="#" target="_blank" rel="noopener">Pedir por WhatsApp</a>`;
  const sel = $("select", art), precio = $(".precio", art), enlace = $(".boton-wa", art);
  const actualizar = () => {
    const d = p.duraciones[Number(sel.value)];
    precio.textContent = "Desde " + dinero(d.precio);
    const nombreLimpio = p.nombre.replace(" (solo Android)", "");
    enlace.href = enlaceWa(`Hola, quiero ${nombreLimpio} por ${textoAnios(d.anios)} para ${p.dispositivosMensaje}. ¿Me confirmas el precio?`);
  };
  sel.addEventListener("change", actualizar);
  actualizar();
  return art;
}
function pintarProductos() {
  const grid = $("#gridProductos");
  PRODUCTOS.forEach(p => grid.appendChild(crearTarjeta(p)));
}

/* Tabla comparativa */
function pintarComparativa() {
  const t = $("#tablaComparar");
  const cab = PRODUCTOS.map(p => `<th scope="col">${p.nombre.replace(" (solo Android)", "")}</th>`).join("");
  const celda = v => v === true ? '<span class="si" aria-label="Sí">✔</span>' : v === false ? '<span class="no" aria-label="No">✖</span>' : v;
  const filas = COMPARATIVA.map(f => `<tr><th scope="row">${f.fila}</th>${f.valores.map(v => `<td>${celda(v)}</td>`).join("")}</tr>`).join("");
  t.innerHTML = `<thead><tr><th scope="col">Característica</th>${cab}</tr></thead><tbody>${filas}</tbody>`;
}

/* Acordeones (requisitos y FAQ) */
function pintarFaq() {
  const cont = $("#faq");
  cont.innerHTML = PREGUNTAS.map((f, i) => `
    <div class="acordeon-item">
      <h3><button class="acordeon-boton" type="button" aria-expanded="false" aria-controls="faq-p${i}" id="faq-b${i}">${f.q}</button></h3>
      <div class="acordeon-panel" id="faq-p${i}" role="region" aria-labelledby="faq-b${i}" hidden><p>${f.a}</p></div>
    </div>`).join("");
}
function iniciarAcordeones() {
  document.addEventListener("click", e => {
    const b = e.target.closest(".acordeon-boton");
    if (!b) return;
    const abierto = b.getAttribute("aria-expanded") === "true";
    b.setAttribute("aria-expanded", String(!abierto));
    document.getElementById(b.getAttribute("aria-controls")).hidden = abierto;
  });
}

/* Ir a una tarjeta */
function irAProducto(id) {
  const t = document.getElementById("prod-" + id);
  if (!t) return;
  t.scrollIntoView({ behavior: "smooth", block: "center" });
  t.classList.remove("resaltada");
  void t.offsetWidth;
  t.classList.add("resaltada");
}
function iniciarEnlacesTabla() {
  $$("[data-ir]").forEach(a => a.addEventListener("click", e => { e.preventDefault(); irAProducto(a.dataset.ir); }));
}

/* Mini cuestionario */
function sugerir(equipos, sistema, extra) {
  if (extra === "familiar" || equipos === "varios") return "livesafe";
  if (sistema === "android") return "mobile";
  if (extra === "vpn") return "total";
  if (sistema === "windows" && extra === "nada") return "antivirus";
  return "total";
}
function iniciarCuestionario() {
  const form = $("#formQuiz"), salida = $("#resultadoQuiz");
  form.addEventListener("submit", e => {
    e.preventDefault();
    const d = new FormData(form);
    const id = sugerir(d.get("equipos"), d.get("sistema"), d.get("extra"));
    const p = PRODUCTOS.find(x => x.id === id);
    salida.textContent = "Te sugerimos: " + p.nombre + ". Te llevamos a su tarjeta. Confirma siempre por WhatsApp.";
    irAProducto(id);
  });
}

/* Datos estructurados JSON-LD */
function agregarJsonLd(obj) {
  const s = document.createElement("script");
  s.type = "application/ld+json";
  s.textContent = JSON.stringify(obj);
  document.head.appendChild(s);
}
function datosEstructurados() {
  agregarJsonLd({
    "@context": "https://schema.org", "@type": "Organization",
    name: "TECNOICYMI", url: "https://www.tecnoicymi.com/",
    email: "tecnoicymi.ec@gmail.com", telephone: "+593982541923",
    sameAs: ["https://www.youtube.com/@tecnoicymi"]
  });
  agregarJsonLd({
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: PREGUNTAS.map(f => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } }))
  });
}

/* Inicio */
document.addEventListener("DOMContentLoaded", () => {
  enlacesGenerales();
  iniciarTema();
  iniciarMenu();
  pintarProductos();
  pintarComparativa();
  pintarFaq();
  iniciarAcordeones();
  iniciarEnlacesTabla();
  iniciarCuestionario();
  datosEstructurados();
  $("#anio").textContent = new Date().getFullYear();
});