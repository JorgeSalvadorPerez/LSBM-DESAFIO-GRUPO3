// Calendario mensual con la fecha de la feria y botones para añadirla a Google, Outlook o Apple (.ics).
// La fecha es la misma que la cuenta atrás de la portada: 4 de enero a las 18:00 (hora de España).

const DURACION_HORAS = 3; // 18:00 - 21:00

// Próximo 4 de enero (igual que el contador de index.html)
function fechaEvento() {
  const ahora = new Date();
  let evento = new Date(ahora.getFullYear(), 0, 4, 18, 0, 0);
  if (ahora > evento) evento = new Date(ahora.getFullYear() + 1, 0, 4, 18, 0, 0);
  return evento;
}

const EVENTO = fechaEvento();
// En enero España está en UTC+1, así que las 18:00 son las 17:00 UTC
const INICIO_UTC = new Date(Date.UTC(EVENTO.getFullYear(), 0, 4, 17, 0, 0));
const FIN_UTC = new Date(INICIO_UTC.getTime() + DURACION_HORAS * 3600 * 1000);

const LUGAR = "Colegio La Salle Santo Ángel, Calle Tomás Anzano, 1, 50012 Zaragoza";

const TEXTOS = {
  volver: ["Página principal", "Main page"],
  titulo: ["Calendario del evento", "Event calendar"],
  subtitulo: ["Marca la fecha y añade la feria a tu calendario para no perdértela.", "Save the date and add the fair to your calendar so you don't miss it."],
  leyEvento: ["Feria Tecnológica", "Tech Fair"],
  leyHoy: ["Hoy", "Today"],
  irEvento: ["Ir a la fecha del evento", "Go to the event date"],
  evNombre: ["Feria Tecnológica La Salle", "La Salle Tech Fair"],
  evHora: ["18:00 - 21:00 h", "6:00 PM - 9:00 PM"],
  evGrupo: ["Desafío Santander - Grupo 3", "Santander Challenge - Group 3"],
  anadir: ["Añadir a mi calendario", "Add to my calendar"],
  ics: ["Apple / otro calendario (.ics)", "Apple / other calendar (.ics)"],
};

let mesVisible = new Date(EVENTO.getFullYear(), EVENTO.getMonth(), 1);

function locale() {
  return idioma() === "en" ? "en-GB" : "es-ES";
}

function textoEvento() {
  return {
    titulo: t("Feria Tecnológica La Salle", "La Salle Tech Fair"),
    descripcion: t(
      "Presentación de proyectos tecnológicos del Desafío Santander y La Salle: stands de empresas, charlas y votación al mejor stand.",
      "Presentation of tech projects from the Santander Challenge and La Salle: company stands, talks and best-stand voting."
    ),
  };
}

function traducir() {
  const i = idioma() === "en" ? 1 : 0;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const par = TEXTOS[el.dataset.i18n];
    if (par) el.textContent = par[i];
  });
  document.documentElement.lang = idioma();
}

function cambiarIdiomaCal() {
  localStorage.setItem("idiomaSeleccionado", idioma() === "es" ? "en" : "es");
  pintarTodo(false);
}

// ---------- Calendario mensual ----------

function pintarCalendario(animar) {
  const anio = mesVisible.getFullYear();
  const mes = mesVisible.getMonth();
  const nombreMes = mesVisible.toLocaleDateString(locale(), { month: "long", year: "numeric" });
  document.getElementById("cal-mes").textContent = nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1);

  // Cabecera L M X J V S D
  const semana = document.getElementById("cal-dias-semana");
  semana.innerHTML = "";
  for (let i = 0; i < 7; i++) {
    const d = new Date(2024, 0, 1 + i); // 1-ene-2024 fue lunes
    const div = document.createElement("div");
    div.textContent = d.toLocaleDateString(locale(), { weekday: "short" }).replace(".", "");
    semana.appendChild(div);
  }

  const grid = document.getElementById("cal-grid");
  grid.innerHTML = "";
  grid.classList.toggle("anim", animar);

  const primero = new Date(anio, mes, 1);
  const huecos = (primero.getDay() + 6) % 7; // lunes = 0
  const inicio = new Date(anio, mes, 1 - huecos);
  const hoy = new Date();

  for (let i = 0; i < 42; i++) {
    const dia = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i);
    const celda = document.createElement("div");
    celda.className = "cal-dia";
    celda.textContent = dia.getDate();
    celda.style.animationDelay = i * 12 + "ms";
    if (dia.getMonth() !== mes) celda.classList.add("fuera");
    if (dia.getDay() === 0 || dia.getDay() === 6) celda.classList.add("finde");
    if (dia.toDateString() === hoy.toDateString()) celda.classList.add("hoy");
    if (dia.toDateString() === EVENTO.toDateString()) {
      celda.classList.add("evento");
      celda.title = textoEvento().titulo + " · 18:00";
      celda.tabIndex = 0;
      celda.addEventListener("click", () => document.getElementById("btn-google").focus());
    }
    grid.appendChild(celda);
  }
}

function moverMes(delta) {
  mesVisible = new Date(mesVisible.getFullYear(), mesVisible.getMonth() + delta, 1);
  pintarCalendario(true);
}

function irAlEvento() {
  mesVisible = new Date(EVENTO.getFullYear(), EVENTO.getMonth(), 1);
  pintarCalendario(true);
}

// ---------- Ficha del evento y enlaces ----------

function formatoUtc(fecha) {
  return fecha.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function pintarFicha() {
  document.getElementById("ev-dia").textContent = EVENTO.getDate();
  document.getElementById("ev-mes").textContent =
    EVENTO.toLocaleDateString(locale(), { month: "short" }).replace(".", "").toUpperCase() + " " + EVENTO.getFullYear();
  const larga = EVENTO.toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  document.getElementById("ev-fecha-larga").textContent = larga.charAt(0).toUpperCase() + larga.slice(1);

  const dias = Math.ceil((EVENTO - new Date()) / 86400000);
  document.getElementById("ev-faltan").textContent = dias <= 0
    ? t("¡Es hoy!", "It's today!")
    : t(`Faltan ${dias} días`, `${dias} days to go`);

  const { titulo, descripcion } = textoEvento();

  const google = new URL("https://calendar.google.com/calendar/render");
  google.search = new URLSearchParams({
    action: "TEMPLATE",
    text: titulo,
    dates: formatoUtc(INICIO_UTC) + "/" + formatoUtc(FIN_UTC),
    details: descripcion,
    location: LUGAR,
    ctz: "Europe/Madrid",
  });
  document.getElementById("btn-google").href = google.toString();

  const outlook = new URL("https://outlook.live.com/calendar/0/action/compose");
  outlook.search = new URLSearchParams({
    subject: titulo,
    startdt: INICIO_UTC.toISOString(),
    enddt: FIN_UTC.toISOString(),
    body: descripcion,
    location: LUGAR,
    path: "/calendar/action/compose",
    rru: "addevent",
  });
  document.getElementById("btn-outlook").href = outlook.toString();
}

// Archivo .ics: lo abren Apple Calendar, Outlook de escritorio, Thunderbird...
function descargarIcs() {
  const { titulo, descripcion } = textoEvento();
  const escapar = (s) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Feria La Salle//Grupo 3//ES",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    "UID:feria-lasalle-" + EVENTO.getFullYear() + "@ferialasalle.es",
    "DTSTAMP:" + formatoUtc(new Date()),
    "DTSTART:" + formatoUtc(INICIO_UTC),
    "DTEND:" + formatoUtc(FIN_UTC),
    "SUMMARY:" + escapar(titulo),
    "DESCRIPTION:" + escapar(descripcion),
    "LOCATION:" + escapar(LUGAR),
    "BEGIN:VALARM",
    "TRIGGER:-P1D",
    "ACTION:DISPLAY",
    "DESCRIPTION:" + escapar(titulo),
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(blob);
  enlace.download = "feria-lasalle.ics";
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
}

function pintarTodo(animar) {
  traducir();
  pintarCalendario(animar);
  pintarFicha();
}

pintarTodo(true);
