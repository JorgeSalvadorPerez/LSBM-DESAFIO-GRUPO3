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
