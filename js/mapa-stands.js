// Mapa interactivo de stands + votación al mejor stand.
// Solo para cuentas con sesión iniciada (visitante o empresa). Datos: api/stands.php y api/votar.php

const SVG_NS = "http://www.w3.org/2000/svg";
const VISTA_COMPLETA = { x: 0, y: 0, w: 1000, h: 620 };

const TEXTOS = {
  volver: ["Página principal", "Main page"],
  salir: ["Salir", "Logout"],
  zona: ["Zona de participantes", "Participants area"],
  titulo: ["Mapa interactivo de stands", "Interactive stands map"],
  subtitulo: ["Pulsa un stand para ver su información y votar al mejor de la feria.", "Click a stand to see its details and vote for the best one of the fair."],
  chipStands: ["stands", "stands"],
  chipVotos: ["votos", "votes"],
  escenario: ["ESCENARIO", "STAGE"],
  charlas: ["Charlas y presentaciones", "Talks and presentations"],
  info: ["INFO", "INFO"],
  entrada: ["ENTRADA", "ENTRANCE"],
  estasAqui: ["Estás aquí", "You are here"],
  leyStand: ["Stand", "Stand"],
  leyLider: ["Más votado", "Most voted"],
  leyMio: ["Tu voto", "Your vote"],
  leyAyuda: ["Rueda para zoom · arrastra para moverte", "Scroll to zoom · drag to move"],
  panelVacio: ["Selecciona un stand en el mapa para ver sus detalles y votar.", "Select a stand on the map to see its details and vote."],
  ranking: ["Votación al mejor stand", "Best stand voting"],
  reglas: ["Solo votan los visitantes: un voto por cuenta, que puedes cambiar hasta que acabe la feria. Cada empresa registrada tiene su stand.", "Only visitors vote: one vote per account, which you can change until the fair ends. Every registered company has its stand."],
};

let stands = [];
let miVoto = null;
let miStand = null; // si la sesión es de una empresa, su propio stand
let puedeVotar = false; // solo votan los visitantes
let totalVotos = 0;
let seleccionado = null;
let usuario = null;

const plano = document.getElementById("plano");
const capaStands = document.getElementById("capa-stands");
let vista = { ...VISTA_COMPLETA };

// ---------- Arranque ----------

(async function iniciar() {
  usuario = await exigirSesion();
  if (!usuario) return; // se está redirigiendo al login

  traducir();
  pintarUsuario();
  document.getElementById("mapa-cargando").remove();
  document.getElementById("mapa-contenido").classList.remove("d-none");

  await cargarStands();
  activarZoomYArrastre();
})();

function traducir() {
  const i = idioma() === "en" ? 1 : 0;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const par = TEXTOS[el.dataset.i18n];
    if (par) el.textContent = par[i];
  });
  document.documentElement.lang = idioma();
}

function cambiarIdiomaMapa() {
  localStorage.setItem("idiomaSeleccionado", idioma() === "es" ? "en" : "es");
  traducir();
  pintarTodo();
}

function pintarUsuario() {
  const zona = document.getElementById("mapa-usuario");
  zona.innerHTML = `<img src="${escaparHtml(usuario.foto)}" alt=""> <span>${escaparHtml(usuario.nombre)}</span>`;
}

async function cargarStands() {
  const res = await llamarApi("stands.php");
  if (!res.ok) {
    if (res.codigo === "sin_sesion") { exigirSesion(); return; }
    avisar(res.error || t("No se pudieron cargar los stands.", "Could not load the stands."));
    return;
  }
  const listaStands = Array.isArray(res.stands) ? res.stands : [];
  const idsAnteriores = stands.map((s) => Number(s.id_stand)).join(",");
  const idsNuevos = listaStands.map((s) => Number(s.id_stand)).join(",");
  const cambioStands = idsAnteriores !== idsNuevos;
  stands = colocarStands(listaStands);
  if (seleccionado !== null && !stands.some((s) => s.id_stand === seleccionado)) seleccionado = null;
  miVoto = res.mi_voto;
  miStand = res.mi_stand;
  puedeVotar = res.puede_votar;
  totalVotos = res.total_votos;
  if (!dibujado || cambioStands) dibujarStands();
  pintarTodo();
}

// Coloca los stands (empresas registradas) a lo largo de las dos paredes del plano.
// Con muchas empresas se usan dos columnas por lado y los stands se hacen más bajos.
let dibujado = false;
function colocarStands(lista) {
  const n = lista.length;
  const porLado = [Math.ceil(n / 2), Math.floor(n / 2)];
  const columnas = Math.ceil(n / 2) > 4 ? 2 : 1;
  const filas = Math.max(1, Math.ceil(porLado[0] / columnas));
  const hueco = 16;
  const ancho = columnas === 1 ? 230 : 120;
  const alto = Math.min(130, Math.floor((540 - (filas - 1) * hueco) / filas));
  const yInicio = 40 + (540 - (filas * alto + (filas - 1) * hueco)) / 2;
  const xColumnas = [
    columnas === 1 ? [40] : [30, 30 + ancho + hueco], // pared izquierda
    columnas === 1 ? [1000 - 40 - ancho] : [1000 - 30 - 2 * ancho - hueco, 1000 - 30 - ancho], // derecha
  ];
  let indice = 0;
  return lista.map((s) => {
    const lado = indice < porLado[0] ? 0 : 1;
    const enLado = lado === 0 ? indice : indice - porLado[0];
    indice++;
    return {
      ...s,
      pos_x: xColumnas[lado][enLado % columnas],
      pos_y: Math.round(yInicio + Math.floor(enLado / columnas) * (alto + hueco)),
      ancho,
      alto,
    };
  });
}

// ---------- Dibujo del plano ----------

function crear(etiqueta, atributos = {}, padre = null) {
  const el = document.createElementNS(SVG_NS, etiqueta);
  for (const [k, v] of Object.entries(atributos)) el.setAttribute(k, v);
  if (padre) padre.appendChild(el);
  return el;
}

function dibujarStands() {
  dibujado = true;
  capaStands.innerHTML = "";

  // Aún no hay empresas registradas
  if (!stands.length) {
    const aviso = crear("g", { class: "zona-aparece", style: "--retraso: 0.6s" }, capaStands);
    crear("rect", { x: 300, y: 180, width: 400, height: 72, rx: 16, fill: "#0f2547", stroke: "#facc15", "stroke-width": 2, opacity: 0.92 }, aviso);
    crear("text", { x: 500, y: 212, class: "texto-sin-stands" }, aviso).textContent = t("Aún no hay empresas registradas", "No companies registered yet");
    crear("text", { x: 500, y: 236, class: "texto-sin-stands-sub" }, aviso).textContent = t("Cuando una empresa se registre, su stand aparecerá aquí", "When a company registers, its stand will appear here");
    return;
  }

  stands.forEach((s, i) => {
    const g = crear("g", {
      class: "stand",
      transform: `translate(${s.pos_x} ${s.pos_y})`,
      tabindex: "0",
      role: "button",
      "data-id": s.id_stand,
    }, capaStands);

    const cuerpo = crear("g", { class: "stand-cuerpo", style: `--retraso: ${0.6 + i * 0.12}s` }, g);
    // Al terminar la caída se quita la animación para que funcione el efecto al pasar el ratón
    cuerpo.addEventListener("animationend", (e) => {
      if (e.target === cuerpo) cuerpo.classList.add("listo");
    });
    const w = s.ancho, h = s.alto;
    const radio = Math.min(14, h / 4);
    const barra = Math.min(38, Math.max(22, h * 0.35)); // franja del nombre
    const altoImagen = h - barra - 12;

    crear("rect", { class: "stand-base", width: w, height: h, rx: radio, filter: "url(#sombra)" }, cuerpo);

    // Logo de la empresa (si el stand es muy bajo, solo se ve el nombre)
    if (altoImagen >= 18) {
      const clip = crear("clipPath", { id: "clip-stand-" + s.id_stand }, cuerpo);
      crear("rect", { x: 8, y: 8, width: w - 16, height: altoImagen, rx: Math.min(8, radio) }, clip);
      const logoStand = crear("image", {
        href: s.imagen, x: 8, y: 8, width: w - 16, height: altoImagen,
        preserveAspectRatio: "xMidYMid slice", "clip-path": `url(#clip-stand-${s.id_stand})`,
      }, cuerpo);
      logoStand.addEventListener("error", () => logoStand.setAttribute("href", "imagenes/Edificio.jpg"), { once: true });
    }

    crear("rect", { class: "stand-barra", x: 0, y: h - barra, width: w, height: barra, rx: 0 }, cuerpo);
    crear("rect", { class: "stand-barra", x: 0, y: h - barra / 2, width: w, height: barra / 2, rx: radio }, cuerpo);
    const tamLetra = Math.max(9, Math.min(15, (w - 12) / Math.max(6, s.nombre.length) * 1.7, barra * 0.45));
    const nombre = crear("text", { class: "stand-nombre", x: w / 2, y: h - barra / 2 + tamLetra * 0.35, style: `font-size:${tamLetra}px` }, cuerpo);
    nombre.textContent = s.nombre.length > 28 ? s.nombre.slice(0, 26) + "…" : s.nombre;

    crear("circle", { class: "stand-num-fondo", cx: 0, cy: 0, r: 16 }, cuerpo);
    crear("text", { class: "stand-num", x: 0, y: 5 }, cuerpo).textContent = i + 1;

    crear("rect", { class: "stand-votos-fondo", x: w - 46, y: -14, width: 56, height: 28, rx: 14 }, cuerpo);
    crear("text", { class: "stand-votos", x: w - 18, y: 5 }, cuerpo);

    crear("text", { class: "stand-corona", x: w / 2, y: -10 }, cuerpo).textContent = "👑";

    const titulo = crear("title", {}, g);
    titulo.textContent = s.nombre;

    g.addEventListener("click", () => { if (!huboArrastre) seleccionar(s.id_stand, true); });
    g.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); seleccionar(s.id_stand, true); }
    });
  });
}

// Actualiza votos, líder, "mi voto", panel y ranking
function pintarTodo() {
  const maxVotos = Math.max(0, ...stands.map((s) => s.votos));

  capaStands.querySelectorAll(".stand").forEach((g) => {
    const s = stands.find((x) => x.id_stand === Number(g.dataset.id));
    if (!s) return;
    g.querySelector(".stand-votos").textContent = "♥ " + s.votos;
    g.classList.toggle("lider", maxVotos > 0 && s.votos === maxVotos);
    g.classList.toggle("mio", s.id_stand === (puedeVotar ? miVoto : miStand));
    g.classList.toggle("seleccionado", s.id_stand === seleccionado);
    g.setAttribute("aria-label", `${s.nombre}: ${s.votos} ${t("votos", "votes")}`);
  });

  document.getElementById("chip-stands").textContent = stands.length;
  document.getElementById("chip-votos").textContent = totalVotos;
  const marcado = stands.find((s) => s.id_stand === (puedeVotar ? miVoto : miStand));
  document.getElementById("chip-mi-voto").innerHTML = marcado
    ? `<i class="bi bi-check-circle-fill text-success"></i> ${puedeVotar ? t("Tu voto", "Your vote") : t("Tu stand", "Your stand")}: <strong>${escaparHtml(marcado.nombre)}</strong>`
    : "";
  // En la leyenda, el verde es "tu voto" para visitantes y "tu stand" para empresas
  const leyMio = document.querySelector('[data-i18n="leyMio"]');
  if (leyMio) leyMio.textContent = puedeVotar ? t("Tu voto", "Your vote") : t("Tu stand", "Your stand");

  pintarPanel();
  pintarRanking();
}

function pintarPanel() {
  const s = stands.find((x) => x.id_stand === seleccionado);
  document.getElementById("panel-vacio").classList.toggle("d-none", !!s);
  document.getElementById("panel-detalle").classList.toggle("d-none", !s);
  if (!s) return;

  const posicion = stands.indexOf(s) + 1;
  const imagen = document.getElementById("det-imagen");
  imagen.onerror = () => { imagen.onerror = null; imagen.src = "imagenes/Edificio.jpg"; };
  imagen.src = s.imagen || "imagenes/Edificio.jpg";
  imagen.alt = s.nombre;
  document.getElementById("det-numero").textContent = posicion;
  document.getElementById("det-nombre").textContent = s.nombre;
  document.getElementById("det-descripcion").textContent = s.descripcion || "";
  document.getElementById("det-votos").textContent = s.votos;
  document.getElementById("det-porcentaje").textContent = totalVotos
    ? t(`${Math.round((s.votos / totalVotos) * 100)} % de los votos`, `${Math.round((s.votos / totalVotos) * 100)}% of the votes`)
    : t("Aún no hay votos", "No votes yet");

  const boton = document.getElementById("btn-votar");
  if (!puedeVotar) {
    // Las empresas ven los stands pero no votan
    boton.innerHTML = s.id_stand === miStand
      ? `<i class="bi bi-shop me-2"></i>${t("Este es tu stand", "This is your stand")}`
      : `<i class="bi bi-info-circle me-2"></i>${t("Solo votan los visitantes", "Only visitors can vote")}`;
    boton.disabled = true;
  } else if (s.id_stand === miVoto) {
    boton.innerHTML = `<i class="bi bi-check-circle-fill me-2"></i>${t("Has votado a este stand", "You voted for this stand")}`;
    boton.disabled = true;
  } else {
    boton.innerHTML = `<i class="bi bi-hand-thumbs-up-fill me-2"></i>${miVoto ? t("Cambiar mi voto a este stand", "Change my vote to this stand") : t("Votar a este stand", "Vote for this stand")}`;
    boton.disabled = false;
  }
}

function pintarRanking() {
  const lista = document.getElementById("ranking");
  const ordenados = [...stands].sort((a, b) => b.votos - a.votos || a.id_stand - b.id_stand);
  const maxVotos = Math.max(1, ...stands.map((s) => s.votos));

  // Se reutilizan los <li> para que las barras se animen al cambiar
  ordenados.forEach((s, i) => {
    let li = lista.querySelector(`li[data-id="${s.id_stand}"]`);
    if (!li) {
      li = document.createElement("li");
      li.dataset.id = s.id_stand;
      li.innerHTML = `<div class="ranking-fila"><span><span class="ranking-pos"></span><span class="ranking-nombre"></span></span><span class="ranking-votos small fw-bold"></span></div><div class="ranking-barra"><span></span></div>`;
      li.addEventListener("click", () => seleccionar(s.id_stand, true));
    }
    lista.appendChild(li); // lo coloca en su posición
    li.classList.toggle("mio", s.id_stand === (puedeVotar ? miVoto : miStand));
    li.querySelector(".ranking-pos").textContent = i + 1 + ".";
    li.querySelector(".ranking-nombre").textContent = s.nombre + (s.id_stand === (puedeVotar ? miVoto : miStand) ? " ✓" : "");
    li.querySelector(".ranking-votos").textContent = `${s.votos} ${s.votos === 1 ? t("voto", "vote") : t("votos", "votes")}`;
    requestAnimationFrame(() => {
      li.querySelector(".ranking-barra span").style.width = (s.votos / maxVotos) * 100 + "%";
    });
  });
  const idsPresentes = new Set(ordenados.map((s) => String(s.id_stand)));
  lista.querySelectorAll("li[data-id]").forEach((li) => {
    if (!idsPresentes.has(li.dataset.id)) li.remove();
  });
}

// ---------- Selección y votación ----------

function seleccionar(id, enfocar) {
  seleccionado = id;
  pintarTodo();
  if (enfocar) {
    const s = stands.find((x) => x.id_stand === id);
    if (!s) return;
    // Acerca la cámara al stand
    const w = 560, h = 347;
    animarVista({
      x: Math.min(Math.max(s.pos_x + s.ancho / 2 - w / 2, 0), 1000 - w),
      y: Math.min(Math.max(s.pos_y + s.alto / 2 - h / 2, 0), 620 - h),
      w, h,
    });
    if (window.innerWidth < 992) {
      document.getElementById("panel-stand").scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }
}

async function votarSeleccionado() {
  if (!seleccionado) return;
  const boton = document.getElementById("btn-votar");
  boton.disabled = true;
  const datos = new FormData();
  datos.append("id_stand", seleccionado);
  const res = await llamarApi("votar.php", datos);
  if (!res.ok) {
    boton.disabled = false;
    if (res.codigo === "sin_sesion") { exigirSesion(); return; }
    avisar(res.error);
    return;
  }
  const cambio = miVoto !== null;
  await cargarStands();
  lanzarConfeti();
  avisar(cambio ? t("¡Voto cambiado!", "Vote changed!") : t("¡Gracias por tu voto!", "Thanks for your vote!"));
}

function lanzarConfeti() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const caja = document.getElementById("confeti");
  caja.innerHTML = "";
  const colores = ["#facc15", "#0f2547", "#5b8def", "#22c55e", "#f97316"];
  for (let i = 0; i < 28; i++) {
    const p = document.createElement("i");
    const ang = Math.random() * Math.PI * 2;
    const dist = 60 + Math.random() * 90;
    p.style.background = colores[i % colores.length];
    p.style.setProperty("--dx", Math.cos(ang) * dist + "px");
    p.style.setProperty("--dy", Math.sin(ang) * dist - 40 + "px");
    p.style.setProperty("--giro", Math.random() * 720 + "deg");
    caja.appendChild(p);
  }
  setTimeout(() => (caja.innerHTML = ""), 1000);
}

function avisar(texto) {
  document.getElementById("aviso-texto").textContent = texto;
  bootstrap.Toast.getOrCreateInstance(document.getElementById("aviso"), { delay: 2500 }).show();
}

// ---------- Zoom y desplazamiento del plano ----------

function aplicarVista() {
  plano.setAttribute("viewBox", `${vista.x} ${vista.y} ${vista.w} ${vista.h}`);
}

function limitarVista(v) {
  const w = Math.min(Math.max(v.w, 250), 1000);
  const h = w * 0.62;
  return {
    w, h,
    x: Math.min(Math.max(v.x, 0), 1000 - w),
    y: Math.min(Math.max(v.y, 0), 620 - h),
  };
}

let animacionVista = 0;
function animarVista(destino, duracion = 650) {
  cancelAnimationFrame(animacionVista);
  destino = limitarVista(destino);
  const inicio = { ...vista };
  const t0 = performance.now();
  const paso = (ahora) => {
    const p = Math.min((ahora - t0) / duracion, 1);
    const e = 1 - Math.pow(1 - p, 3);
    vista = {
      x: inicio.x + (destino.x - inicio.x) * e,
      y: inicio.y + (destino.y - inicio.y) * e,
      w: inicio.w + (destino.w - inicio.w) * e,
      h: inicio.h + (destino.h - inicio.h) * e,
    };
    aplicarVista();
    if (p < 1) animacionVista = requestAnimationFrame(paso);
  };
  animacionVista = requestAnimationFrame(paso);
}

function zoomEn(factor, cx, cy) {
  const w = vista.w * factor;
  const h = vista.h * factor;
  return { x: cx - (cx - vista.x) * factor, y: cy - (cy - vista.y) * factor, w, h };
}

function zoomBoton(factor) {
  animarVista(zoomEn(factor, vista.x + vista.w / 2, vista.y + vista.h / 2), 350);
}

function vistaCompleta() {
  animarVista(VISTA_COMPLETA);
}

// Pasa coordenadas de pantalla a coordenadas del plano
function puntoPlano(clientX, clientY) {
  const r = plano.getBoundingClientRect();
  return {
    x: vista.x + ((clientX - r.left) / r.width) * vista.w,
    y: vista.y + ((clientY - r.top) / r.height) * vista.h,
  };
}

let huboArrastre = false;
function activarZoomYArrastre() {
  plano.addEventListener("wheel", (e) => {
    e.preventDefault();
    cancelAnimationFrame(animacionVista);
    const p = puntoPlano(e.clientX, e.clientY);
    vista = limitarVista(zoomEn(e.deltaY > 0 ? 1.12 : 0.89, p.x, p.y));
    aplicarVista();
  }, { passive: false });

  let origen = null;
  plano.addEventListener("pointerdown", (e) => {
    origen = { x: e.clientX, y: e.clientY, vista: { ...vista } };
    huboArrastre = false;
  });
  window.addEventListener("pointermove", (e) => {
    if (!origen) return;
    const dx = e.clientX - origen.x;
    const dy = e.clientY - origen.y;
    if (!huboArrastre && Math.hypot(dx, dy) < 5) return;
    if (!huboArrastre) {
      huboArrastre = true;
      plano.classList.add("arrastrando");
      cancelAnimationFrame(animacionVista);
    }
    const r = plano.getBoundingClientRect();
    vista = limitarVista({
      ...origen.vista,
      x: origen.vista.x - (dx / r.width) * origen.vista.w,
      y: origen.vista.y - (dy / r.height) * origen.vista.h,
    });
    aplicarVista();
  });
  window.addEventListener("pointerup", () => {
    origen = null;
    plano.classList.remove("arrastrando");
    // huboArrastre se mira en el "click" que llega justo después
    setTimeout(() => (huboArrastre = false), 0);
  });
}
