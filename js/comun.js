// Funciones compartidas por todas las páginas: idioma, llamadas a la API y sesión.
// La sesión de verdad vive en el servidor (PHP); en localStorage ("usuarioActual") solo
// guardamos una copia de los datos para pintar la cabecera sin esperar.

function idioma() {
  try { return localStorage.getItem("idiomaSeleccionado") || "es"; } catch (e) { return "es"; }
}

// Devuelve el texto en el idioma actual
function t(es, en) {
  return idioma() === "en" ? en : es;
}

// Llama a la API. Devuelve siempre un objeto { ok, ... }; si no hay servidor PHP, { ok:false, codigo:"sin_servidor" }
async function llamarApi(ruta, datos) {
  try {
    const opciones = datos ? { method: "POST", body: datos } : {};
    opciones.credentials = "same-origin";
    const resp = await fetch("api/" + ruta, opciones);
    return await resp.json();
  } catch (err) {
    return {
      ok: false,
      codigo: "sin_servidor",
      error: t(
        "No se pudo conectar con el servidor. Abre la web desde el servidor PHP (http://localhost), no como archivo.",
        "Could not reach the server. Open the site through the PHP server (http://localhost), not as a file."
      ),
    };
  }
}

function usuarioGuardado() {
  try { return JSON.parse(localStorage.getItem("usuarioActual") || "null"); } catch (e) { return null; }
}

function guardarUsuario(usuario) {
  if (usuario) localStorage.setItem("usuarioActual", JSON.stringify(usuario));
  else localStorage.removeItem("usuarioActual");
}

// Pregunta al servidor quién tiene la sesión iniciada y actualiza la copia local.
// Devuelve el usuario o null.
async function comprobarSesion() {
  const res = await llamarApi("sesion.php");
  if (res.ok) {
    guardarUsuario(res.usuario);
    return res.usuario;
  }
  if (res.codigo === "sin_sesion") guardarUsuario(null);
  return res.codigo === "sin_servidor" ? usuarioGuardado() : null;
}

async function cerrarSesion() {
  await llamarApi("logout.php", new FormData());
  guardarUsuario(null);
  window.location.href = "index.html";
}

// Para páginas privadas: si no hay sesión, manda al login y vuelve aquí después
async function exigirSesion() {
  const res = await llamarApi("sesion.php");
  if (res.ok) {
    guardarUsuario(res.usuario);
    return res.usuario;
  }
  guardarUsuario(null);
  const aqui = location.pathname.split("/").pop() || "index.html";
  location.replace("login.html?volver=" + encodeURIComponent(aqui) + "&motivo=privado");
  return null;
}

// Tras iniciar sesión o registrarse: vuelve a la página que lo pidió (solo páginas de esta web)
function paginaDeVuelta() {
  const volver = new URLSearchParams(location.search).get("volver") || "";
  return /^[a-z0-9_-]+\.html$/i.test(volver) ? volver : "index.html";
}

function escaparHtml(texto) {
  return String(texto ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// Pinta las tarjetas de las empresas registradas (portada y stands.html).
// "limite" opcional: cuántas mostrar como máximo.
async function pintarEmpresas(idContenedor, limite) {
  const contenedor = document.getElementById(idContenedor);
  if (!contenedor) return;
  const res = await llamarApi("empresas.php");
  if (!res.ok) {
    contenedor.innerHTML = `<div class="col-12 text-center text-muted">${escaparHtml(res.error || t("No se pudieron cargar las empresas.", "Could not load the companies."))}</div>`;
    return;
  }
  // La API pública devuelve únicamente las empresas guardadas en la base de datos.
  const empresasRegistradas = Array.isArray(res.empresas) ? res.empresas : [];
  const empresas = limite ? empresasRegistradas.slice(0, limite) : empresasRegistradas;
  if (!empresas.length) {
    contenedor.innerHTML = `
      <div class="col-12">
        <div class="tarjeta-empresa card text-center p-5">
          <i class="bi bi-shop fs-1 text-warning mb-2"></i>
          <h5 class="fw-bold mb-1">${t("Aún no hay empresas registradas", "No companies registered yet")}</h5>
          <p class="text-muted mb-3">${t("Las empresas que se registren aparecerán aquí con su stand.", "Registered companies will appear here with their stand.")}</p>
          <a href="registro.html?tipo=empresa" class="btn btn-amarillo mx-auto">${t("Registrar mi empresa", "Register my company")}</a>
        </div>
      </div>`;
    return;
  }
  contenedor.innerHTML = empresas.map((e) => `
    <div class="col">
      <div class="card h-100 tarjeta-empresa text-center p-4">
        <div class="logo-empresa-wrapper mx-auto mb-3">
          <img src="${escaparHtml(e.logo || 'imagenes/Edificio.jpg')}" class="logo-empresa" alt="${escaparHtml(e.nombre)}" loading="lazy" onerror="this.onerror=null;this.src='imagenes/Edificio.jpg'">
        </div>
        <h5 class="fw-bold mb-1">${escaparHtml(e.nombre)}</h5>
        <p class="small text-secondary mb-2"><i class="bi bi-geo-alt me-1"></i>${escaparHtml(e.localidad)}</p>
        <p class="text-muted small mb-0">${escaparHtml(e.descripcion || "")}</p>
      </div>
    </div>`).join("");
}
