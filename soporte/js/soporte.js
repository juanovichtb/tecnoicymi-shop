/* Mapa de íconos (estilo Lucide). Para añadir uno: agrega "nombre": "<contenido SVG interno>" */
const ICONOS = {
    monitor: '<rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z"/>',
    terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>',
    defecto: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>'
  };
  
  const SVG_NS = "http://www.w3.org/2000/svg";
  
  function crearIcono(nombre) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "28");
    svg.setAttribute("height", "28");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    // Contenido fijo del mapa interno (no viene del JSON), por eso es seguro
    svg.innerHTML = ICONOS[nombre] || ICONOS.defecto;
    return svg;
  }
  
  function el(etiqueta, clase, texto) {
    const e = document.createElement(etiqueta);
    if (clase) e.className = clase;
    if (texto !== undefined) e.textContent = texto;
    return e;
  }
  
  /* Copiar con alternativa para navegadores sin navigator.clipboard */
  async function copiarTexto(texto) {
    if (navigator.clipboard && window.isSecureContext) {
      try { await navigator.clipboard.writeText(texto); return true; } catch (e) { /* sigue al plan B */ }
    }
    const area = document.createElement("textarea");
    area.value = texto;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(area);
    return ok;
  }
  
  function crearTarjeta(u) {
    const tarjeta = el("article", "caja tarjeta tarjeta-utilitario");
    tarjeta.id = u.id;
  
    const cuadro = el("div", "cuadro-icono");
    cuadro.appendChild(crearIcono(u.icono));
    tarjeta.appendChild(cuadro);
  
    tarjeta.appendChild(el("h3", "", u.nombre));
    tarjeta.appendChild(el("p", "", u.descripcion));
  
    if (u.admin === true) tarjeta.appendChild(el("span", "aviso-admin", "Abre PowerShell como administrador"));
  
    const caja = el("code", "caja-comando", u.comando);
    tarjeta.appendChild(caja);
  
    const boton = el("button", "boton boton-primario", "COPIAR");
    boton.type = "button";
    boton.setAttribute("aria-label", "Copiar comando de " + u.nombre);
    let temporizador;
    boton.addEventListener("click", async () => {
      const ok = await copiarTexto(u.comando);
      boton.textContent = ok ? "¡COPIADO!" : "COPIA MANUAL";
      clearTimeout(temporizador);
      temporizador = setTimeout(() => { boton.textContent = "COPIAR"; }, 2000);
    });
    tarjeta.appendChild(boton);
  
    return tarjeta;
  }
  
  function resaltarDesdeHash() {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    const objetivo = document.getElementById(id);
    if (!objetivo || !objetivo.classList.contains("tarjeta-utilitario")) return;
    objetivo.scrollIntoView({ behavior: "smooth", block: "center" });
    objetivo.classList.add("resaltado");
    setTimeout(() => objetivo.classList.remove("resaltado"), 2200);
  }
  
  async function cargarUtilitarios() {
    const contenedor = document.getElementById("lista-utilitarios");
    try {
      const resp = await fetch("./helpdesk/utilitarios/utilitarios.json", { cache: "no-cache" });
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      const datos = await resp.json();
      if (!Array.isArray(datos)) throw new Error("Formato inválido");
      contenedor.replaceChildren(...datos.map(crearTarjeta));
      resaltarDesdeHash();
    } catch (error) {
      contenedor.replaceChildren(el("p", "mensaje-estado", "No se pudieron cargar las herramientas. Intenta más tarde."));
    }
  }
  
  document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("anio").textContent = new Date().getFullYear();
    cargarUtilitarios();
  });
  window.addEventListener("hashchange", resaltarDesdeHash);