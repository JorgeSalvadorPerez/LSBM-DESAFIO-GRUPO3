// Intro 3D de la portada: noche de feria. El pabellón (modelado con Three.js) se monta pieza a pieza
// sobre un suelo pulido, con focos y partículas. Al hacer clic (o a los pocos segundos) se abren sus
// puertas y la cámara entra. Three.js se carga con el import map de index.html.
// Si no carga, la intro se cierra con un fundido.

const overlay = document.getElementById("intro3d");
const html = document.documentElement;

const ESPERA_AUTO = 6; // segundos tras montarse para entrar solo
// Versión ligera para móviles y equipos modestos
const LIGERO = window.innerWidth < 768 || (navigator.hardwareConcurrency || 8) <= 4;
const SIN_MOVIMIENTO = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (overlay && html.classList.contains("intro-abierta")) {
  iniciarIntro();
}

function traducirTexto() {
  let idioma = "es";
  try { idioma = localStorage.getItem("idiomaSeleccionado") || "es"; } catch (e) {}
  if (idioma !== "en") return;
  document.getElementById("intro3d-pre").innerText = "Santander Challenge 2026";
  document.getElementById("intro3d-titulo").innerHTML = "La Salle <span>Tech Fair</span>";
  document.getElementById("intro3d-entrar-texto").innerText = "Click to enter";
  document.getElementById("intro3d-saltar").innerText = "Skip";
}

// Parte el título en letras para animarlas una a una
function separarLetras() {
  const titulo = document.getElementById("intro3d-titulo");
  let i = 0;
  const partir = (nodo) => {
    [...nodo.childNodes].forEach((hijo) => {
      if (hijo.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        [...hijo.textContent].forEach((letra) => {
          const span = document.createElement("span");
          span.className = "letra";
          span.style.setProperty("--i", i++);
          span.textContent = letra === " " ? " " : letra;
          frag.appendChild(span);
        });
        hijo.replaceWith(frag);
      } else {
        partir(hijo);
      }
    });
  };
  partir(titulo);
}

// Quita la intro y deja ver la página con su animación de entrada
function cerrarIntro() {
  try { sessionStorage.setItem("introVista", "1"); } catch (e) {}
  overlay.classList.add("saliendo");
  html.classList.add("intro-entrando");
  setTimeout(() => {
    overlay.remove();
    html.classList.remove("intro-abierta");
  }, 800);
  setTimeout(() => html.classList.remove("intro-entrando"), 1200);
}

async function iniciarIntro() {
  traducirTexto();
  separarLetras();
  overlay.style.setProperty("--espera-auto", ESPERA_AUTO + "s");

  let entrando = false;
  let escena3d = null; // se rellena si Three.js carga
  let temporizadorAuto = 0;

  function entrar() {
    if (entrando) return;
    entrando = true;
    clearTimeout(temporizadorAuto);
    overlay.classList.add("entrando");
    if (escena3d && !SIN_MOVIMIENTO) {
      escena3d.lanzarEntrada(cerrarIntro);
    } else {
      cerrarIntro();
    }
  }

  // Cuando el pabellón está montado aparece el texto y empieza la cuenta para entrar solo
  let montado = false;
  function marcarMontado() {
    if (montado) return;
    montado = true;
    overlay.classList.add("montado");
    temporizadorAuto = setTimeout(entrar, (ESPERA_AUTO + 1.2) * 1000);
  }
  setTimeout(marcarMontado, 4000); // por si la escena tarda en cargar

  overlay.addEventListener("click", entrar);
  document.getElementById("intro3d-saltar").addEventListener("click", (e) => {
    e.stopPropagation();
    entrando = true;
    clearTimeout(temporizadorAuto);
    cerrarIntro();
  });
  document.addEventListener("keydown", function teclas(e) {
    if (!document.body.contains(overlay)) {
      document.removeEventListener("keydown", teclas);
      return;
    }
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); entrar(); }
    if (e.key === "Escape") { entrando = true; clearTimeout(temporizadorAuto); cerrarIntro(); }
  });
  document.getElementById("intro3d-entrar").focus({ preventScroll: true });

  try {
    const THREE = await import("three");
    const { RoomEnvironment } = await import("three/addons/environments/RoomEnvironment.js");
    escena3d = crearEscena(THREE, RoomEnvironment, marcarMontado);
  } catch (err) {
    console.warn("Intro 3D: no se pudo cargar Three.js, se usa la versión sin 3D.", err);
    marcarMontado();
  }
}

function crearEscena(THREE, RoomEnvironment, marcarMontado) {
  const canvas = document.getElementById("intro3d-canvas");
  const flash = overlay.querySelector(".intro3d-flash");

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !LIGERO });
  renderer.setPixelRatio(LIGERO ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = !LIGERO;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const COLOR_NOCHE = 0x081428;
  const AMARILLO = 0xfacc15;
  const CALIDA = 0xffd27a;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLOR_NOCHE);
  scene.fog = new THREE.FogExp2(COLOR_NOCHE, 0.045);

  // Reflejos: un entorno de estudio que solo usan el cristal y las superficies pulidas
  const pmrem = new THREE.PMREMGenerator(renderer);
  const entorno = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.05, 200);
  // Distancia de la cámara: en pantallas estrechas (móvil en vertical) se aleja para que quepa el pabellón
  const distanciaReposo = () => Math.max(11.5, 4.8 / (Math.tan(THREE.MathUtils.degToRad(27.5)) * (window.innerWidth / window.innerHeight)));
  let Z_REPOSO = distanciaReposo();
  const CAMARA_REPOSO = new THREE.Vector3(0, 1.6, Z_REPOSO);
  const CAMARA_PRESENTACION = new THREE.Vector3(10, 7, 18).multiplyScalar(Z_REPOSO / 11.5);
  camera.position.copy(SIN_MOVIMIENTO ? CAMARA_REPOSO : CAMARA_PRESENTACION);

  // ---------- Luces de noche ----------
  scene.add(new THREE.HemisphereLight(0x9fb7e6, 0x0b1730, 0.55));
  const luna = new THREE.DirectionalLight(0xc7d7ff, 1.4);
  luna.position.set(-6, 11, 9);
  luna.castShadow = !LIGERO;
  luna.shadow.mapSize.set(2048, 2048);
  luna.shadow.camera.left = -9;
  luna.shadow.camera.right = 9;
  luna.shadow.camera.top = 9;
  luna.shadow.camera.bottom = -9;
  luna.shadow.radius = 4;
  luna.shadow.bias = -0.0005;
  scene.add(luna);

  // ---------- Pabellón ----------
  const grupo = new THREE.Group();
  grupo.position.y = 1.0;
  scene.add(grupo);
  const pabellon = new THREE.Group();
  pabellon.scale.setScalar(0.85);
  grupo.add(pabellon);

  const textura = new THREE.TextureLoader().load("imagenes/Logo_La_Salle.jpg");
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const matBlanco = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.3, metalness: 0.1, envMap: entorno, envMapIntensity: 0.35 });
  const matAzul = new THREE.MeshStandardMaterial({ color: 0x0f2547, roughness: 0.45, metalness: 0.2, envMap: entorno, envMapIntensity: 0.3 });
  const matAmarillo = new THREE.MeshStandardMaterial({ color: AMARILLO, roughness: 0.3, emissive: AMARILLO, emissiveIntensity: 0.35 });
  // Cristal: reflejos del entorno y un brillo cálido, como si la luz de dentro lo atravesara
  const matCristal = new THREE.MeshStandardMaterial({
    color: 0x9cc4ff, roughness: 0.05, metalness: 0.9, envMap: entorno, envMapIntensity: 1.3,
    emissive: CALIDA, emissiveIntensity: 0.18, transparent: true, opacity: 0.55,
  });
  const matPuerta = matCristal.clone();
  matPuerta.opacity = 0.45;
  const matLogo = new THREE.MeshStandardMaterial({ map: textura, roughness: 0.4 });

  function pieza(geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    pabellon.add(m);
    return m;
  }

  const ANCHO = 6, FONDO = 4, SUELO = -1.3, TECHO = 1.5, ALTO = TECHO - SUELO, GROSOR = 0.12;
  const PUERTA_ANCHO = 1.4, PUERTA_ALTO = 1.8;
  const FRENTE = FONDO / 2;

  // Plataforma con escalón de entrada
  pieza(new THREE.BoxGeometry(ANCHO + 1.6, 0.25, FONDO + 1.6), matAzul, 0, SUELO - 0.125, 0);
  pieza(new THREE.BoxGeometry(2.2, 0.12, 0.8), matAmarillo, 0, SUELO - 0.19, FRENTE + 1.15);
  pieza(new THREE.BoxGeometry(ANCHO + 1.62, 0.04, FONDO + 1.62), matAmarillo, 0, SUELO - 0.27, 0);

  // Paredes laterales y trasera
  pieza(new THREE.BoxGeometry(GROSOR, ALTO, FONDO), matBlanco, -ANCHO / 2, SUELO + ALTO / 2, 0);
  pieza(new THREE.BoxGeometry(GROSOR, ALTO, FONDO), matBlanco, ANCHO / 2, SUELO + ALTO / 2, 0);
  pieza(new THREE.BoxGeometry(ANCHO, ALTO, GROSOR), matBlanco, 0, SUELO + ALTO / 2, -FRENTE);

  // Fachada: cristaleras, dintel, franja amarilla y marcos
  const anchoCristal = (ANCHO - PUERTA_ANCHO) / 2;
  const xCristal = PUERTA_ANCHO / 2 + anchoCristal / 2;
  [-1, 1].forEach((lado) => {
    pieza(new THREE.BoxGeometry(anchoCristal, PUERTA_ALTO, 0.06), matCristal, lado * xCristal, SUELO + PUERTA_ALTO / 2, FRENTE).castShadow = false;
  });
  const altoDintel = ALTO - PUERTA_ALTO;
  pieza(new THREE.BoxGeometry(ANCHO, altoDintel, GROSOR), matBlanco, 0, SUELO + PUERTA_ALTO + altoDintel / 2, FRENTE);
  pieza(new THREE.BoxGeometry(ANCHO + 0.05, 0.08, GROSOR + 0.04), matAmarillo, 0, SUELO + PUERTA_ALTO + 0.04, FRENTE);
  [-ANCHO / 2 + 0.05, -xCristal, xCristal, ANCHO / 2 - 0.05].forEach((x) => {
    pieza(new THREE.BoxGeometry(0.07, PUERTA_ALTO, 0.1), matAzul, x, SUELO + PUERTA_ALTO / 2, FRENTE + 0.01);
  });
  [-1, 1].forEach((lado) => {
    pieza(new THREE.CylinderGeometry(0.09, 0.09, ALTO, 16), matAmarillo, lado * (PUERTA_ANCHO / 2 + 0.06), SUELO + ALTO / 2, FRENTE + 0.08);
  });
  pieza(new THREE.BoxGeometry(0.95, 0.95, 0.08), matAzul, 0, SUELO + PUERTA_ALTO + altoDintel / 2, FRENTE + 0.1);
  pieza(new THREE.PlaneGeometry(0.82, 0.82), matLogo, 0, SUELO + PUERTA_ALTO + altoDintel / 2, FRENTE + 0.145);

  // Cúpula con arcos y antena
  const cupula = pieza(new THREE.CylinderGeometry(FONDO / 2, FONDO / 2, ANCHO + 0.1, 48, 1, false, 0, Math.PI), matBlanco, 0, TECHO, 0);
  cupula.rotation.z = Math.PI / 2;
  [-ANCHO / 2, -1, 1, ANCHO / 2].forEach((x) => {
    const arco = pieza(new THREE.TorusGeometry(FONDO / 2 + 0.03, 0.05, 8, 48, Math.PI), matAzul, x, TECHO, 0);
    arco.rotation.y = Math.PI / 2;
  });
  pieza(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8), matAzul, 0, TECHO + FONDO / 2 + 0.3, 0);
  const baliza = pieza(new THREE.SphereGeometry(0.1, 16, 16), new THREE.MeshBasicMaterial({ color: AMARILLO }), 0, TECHO + FONDO / 2 + 0.65, 0);

  // Puertas correderas de cristal
  const puertas = [-1, 1].map((lado) => {
    const p = pieza(new THREE.BoxGeometry(PUERTA_ANCHO / 2 - 0.02, PUERTA_ALTO - 0.04, 0.04), matPuerta, lado * PUERTA_ANCHO / 4, SUELO + PUERTA_ALTO / 2, FRENTE + 0.03);
    p.castShadow = false;
    const tirador = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.5, 0.05), matAmarillo);
    tirador.position.set(-lado * (PUERTA_ANCHO / 4 - 0.08), 0, 0.03);
    p.add(tirador);
    p.userData.lado = lado;
    return p;
  });
  const X_PUERTA_CERRADA = PUERTA_ANCHO / 4;
  const X_PUERTA_ABIERTA = PUERTA_ANCHO / 4 + PUERTA_ANCHO / 2 - 0.05;

  // Interior: stands en miniatura, suelo y pared del fondo iluminada
  const coloresStand = [0x5b8def, 0xfacc15, 0x22c55e, 0xf97316];
  [-2.1, -0.75, 0.75, 2.1].forEach((x, i) => {
    pieza(new THREE.BoxGeometry(0.9, 0.9, 0.08), matBlanco, x, SUELO + 0.45, -FRENTE + 0.6);
    pieza(new THREE.PlaneGeometry(0.7, 0.4), new THREE.MeshBasicMaterial({ color: coloresStand[i] }), x, SUELO + 0.6, -FRENTE + 0.65);
    pieza(new THREE.BoxGeometry(0.5, 0.35, 0.25), matAzul, x, SUELO + 0.18, -FRENTE + 1.0);
  });
  pieza(new THREE.PlaneGeometry(ANCHO - 0.2, FONDO - 0.2), new THREE.MeshStandardMaterial({ color: 0x1a4480 }), 0, SUELO + 0.01, 0).rotation.x = -Math.PI / 2;
  pieza(new THREE.PlaneGeometry(ANCHO - 0.3, ALTO - 0.2), new THREE.MeshBasicMaterial({ color: 0xfff3b0 }), 0, SUELO + ALTO / 2, -FRENTE + 0.08);

  const luzInterior = new THREE.PointLight(CALIDA, 14, 7);
  pabellon.add(luzInterior);
  // Luz cálida que sale por la puerta y dibuja un charco de luz en el suelo
  const luzPuerta = new THREE.SpotLight(CALIDA, 40, 14, 0.62, 0.7, 1.4);
  luzPuerta.position.set(0, SUELO + PUERTA_ALTO - 0.2, FRENTE - 0.6);
  luzPuerta.target.position.set(0, SUELO - 1, FRENTE + 5);
  pabellon.add(luzPuerta, luzPuerta.target);

  const PUERTA = new THREE.Vector3(0, SUELO + PUERTA_ALTO / 2, FRENTE);

  // ---------- Suelo pulido de noche ----------
  const ALTURA_SUELO = grupo.position.y + (SUELO - 0.29) * 0.85;
  const suelo = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 120),
    new THREE.MeshStandardMaterial({ color: 0x0c1d3a, roughness: 0.28, metalness: 0.55, envMap: entorno, envMapIntensity: 0.25 })
  );
  suelo.rotation.x = -Math.PI / 2;
  suelo.position.y = ALTURA_SUELO;
  suelo.receiveShadow = true;
  scene.add(suelo);
  const rejilla = new THREE.GridHelper(120, 80, 0x1f3f75, 0x16305c);
  rejilla.position.y = ALTURA_SUELO + 0.005;
  rejilla.material.transparent = true;
  rejilla.material.opacity = 0.35;
  scene.add(rejilla);

  // Montaje: cada pieza llega volando hasta su sitio
  const piezasMontaje = pabellon.children.filter((m) => m.isMesh).map((m) => {
    const final = m.position.clone();
    const giroFinal = m.quaternion.clone();
    const desde = final.clone().add(new THREE.Vector3((Math.random() - 0.5) * 10, 4 + Math.random() * 5, (Math.random() - 0.5) * 8));
    const giroDesde = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 3, Math.random() * 3, Math.random() * 3));
    return { m, final, giroFinal, desde, giroDesde, retraso: (final.y - SUELO) * 0.12 + Math.random() * 0.25 };
  });
  const DURACION_MONTAJE = 2.6;
  let montajeTerminado = SIN_MOVIMIENTO;

  // Focos que barren el cielo detrás del pabellón
  const focos = [-7, 0, 7].map((x, i) => {
    const geo = new THREE.CylinderGeometry(1.4, 0.08, 34, 24, 1, true);
    geo.translate(0, 17, 0);
    const foco = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    foco.position.set(x, ALTURA_SUELO, -9);
    foco.userData.fase = i * 1.7;
    scene.add(foco);
    return foco;
  });

  // Partículas doradas que suben flotando
  const NUM_MOTAS = LIGERO ? 80 : 240;
  const motas = new Float32Array(NUM_MOTAS * 3);
  for (let i = 0; i < NUM_MOTAS; i++) {
    motas.set([(Math.random() - 0.5) * 18, ALTURA_SUELO + Math.random() * 8, (Math.random() - 0.5) * 12 - 1], i * 3);
  }
  const geoMotas = new THREE.BufferGeometry();
  geoMotas.setAttribute("position", new THREE.BufferAttribute(motas, 3));
  scene.add(new THREE.Points(geoMotas, new THREE.PointsMaterial({ color: AMARILLO, size: 0.06, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })));

  // ---------- Interacción ----------
  const raton = new THREE.Vector2(0, 0);
  const raycaster = new THREE.Raycaster();
  let encima = false;
  overlay.addEventListener("pointermove", (e) => {
    raton.x = (e.clientX / window.innerWidth) * 2 - 1;
    raton.y = -(e.clientY / window.innerHeight) * 2 + 1;
  });

  function alRedimensionar() {
    Z_REPOSO = distanciaReposo();
    CAMARA_REPOSO.z = Z_REPOSO;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  }
  window.addEventListener("resize", alRedimensionar);

  // ---------- Animación ----------
  let inicioEntrada = null;
  let alTerminar = null;
  const DURACION_ENTRADA = 2.6;

  const easeInCubic = (t) => t * t * t;
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const easeOutBack = (t) => { const c = 1.4; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

  function terminarMontaje() {
    if (montajeTerminado) return;
    montajeTerminado = true;
    piezasMontaje.forEach((p) => { p.m.position.copy(p.final); p.m.quaternion.copy(p.giroFinal); p.m.visible = true; });
    marcarMontado();
  }
  if (SIN_MOVIMIENTO) marcarMontado();

  const reloj = new THREE.Clock();
  const camaraInicial = new THREE.Vector3();
  const mirada = new THREE.Vector3(0, 0.6, 0);
  const puertaMundo = new THREE.Vector3();
  let idFrame = 0;

  function lanzarEntrada(callback) {
    terminarMontaje();
    alTerminar = callback;
    inicioEntrada = reloj.getElapsedTime();
    camaraInicial.copy(camera.position);
  }

  function animar() {
    idFrame = requestAnimationFrame(animar);
    const dt = Math.min(reloj.getDelta(), 0.1);
    const ahora = reloj.elapsedTime;

    baliza.material.color.setHSL(0.14, 1, 0.45 + Math.sin(ahora * 4) * 0.2);

    // Focos y partículas
    focos.forEach((f) => {
      f.rotation.z = Math.sin(ahora * 0.5 + f.userData.fase) * 0.45;
      f.rotation.x = -0.25 + Math.cos(ahora * 0.35 + f.userData.fase) * 0.12;
    });
    for (let i = 0; i < NUM_MOTAS; i++) {
      let y = motas[i * 3 + 1] + dt * (0.25 + (i % 5) * 0.06);
      if (y > ALTURA_SUELO + 8) y = ALTURA_SUELO;
      motas[i * 3 + 1] = y;
      motas[i * 3] += Math.sin(ahora + i) * dt * 0.05;
    }
    geoMotas.attributes.position.needsUpdate = true;

    // Montaje del pabellón y plano de presentación
    if (!montajeTerminado) {
      const tm = ahora / DURACION_MONTAJE;
      piezasMontaje.forEach((p) => {
        const k = THREE.MathUtils.clamp((ahora - p.retraso) / 1.1, 0, 1);
        p.m.position.lerpVectors(p.desde, p.final, easeOutBack(k));
        p.m.quaternion.slerpQuaternions(p.giroDesde, p.giroFinal, Math.min(1, k * 1.3));
        p.m.visible = k > 0;
      });
      camera.position.lerpVectors(CAMARA_PRESENTACION, CAMARA_REPOSO, easeOutCubic(Math.min(tm, 1)));
      camera.lookAt(mirada.set(0, 0.6, 0));
      if (tm >= 1.25) terminarMontaje();
    }

    // Puertas: entreabiertas al pasar el ratón, abiertas al entrar
    const abrir = inicioEntrada === null
      ? (encima ? 0.2 : 0)
      : easeOutCubic(Math.min((ahora - inicioEntrada) / (DURACION_ENTRADA * 0.3), 1));
    puertas.forEach((p) => {
      const x = p.userData.lado * THREE.MathUtils.lerp(X_PUERTA_CERRADA, X_PUERTA_ABIERTA, abrir);
      p.position.x += (x - p.position.x) * (inicioEntrada === null ? 0.15 : 1);
    });

    if (inicioEntrada === null) {
      // Reposo: la cámara rodea despacio el pabellón y sigue un poco al ratón
      raycaster.setFromCamera(raton, camera);
      encima = raycaster.intersectObject(pabellon, true).length > 0;
      luzInterior.intensity = THREE.MathUtils.lerp(luzInterior.intensity, encima ? 30 : 14, 0.1);
      luzPuerta.intensity = THREE.MathUtils.lerp(luzPuerta.intensity, encima ? 70 : 40, 0.1);

      if (montajeTerminado) {
        const orbita = SIN_MOVIMIENTO ? 0 : Math.sin(ahora * 0.22) * 2.6;
        camera.position.x = THREE.MathUtils.lerp(camera.position.x, orbita + raton.x * 0.9, 0.04);
        camera.position.y = THREE.MathUtils.lerp(camera.position.y, 1.6 + raton.y * 0.5, 0.04);
        camera.position.z = THREE.MathUtils.lerp(camera.position.z, Z_REPOSO - Math.abs(orbita) * 0.15, 0.04);
        camera.lookAt(mirada.set(0, 0.6, 0));
      }
    } else {
      // Entrada: la cámara se centra en la puerta, la cruza y la luz lo inunda todo
      const t = Math.min((ahora - inicioEntrada) / DURACION_ENTRADA, 1);
      luzInterior.intensity = 14 + t * 80;
      luzPuerta.intensity = 40 + t * 120;

      puertaMundo.copy(PUERTA);
      pabellon.localToWorld(puertaMundo);

      const avance = easeInOut(t);
      camera.position.x = THREE.MathUtils.lerp(camaraInicial.x, puertaMundo.x, Math.min(avance * 1.6, 1));
      camera.position.y = THREE.MathUtils.lerp(camaraInicial.y, puertaMundo.y, Math.min(avance * 1.6, 1));
      camera.position.z = THREE.MathUtils.lerp(camaraInicial.z, puertaMundo.z - 2.6, easeInCubic(t));
      camera.fov = THREE.MathUtils.lerp(55, 90, easeInCubic(t));
      camera.updateProjectionMatrix();
      mirada.lerp(new THREE.Vector3(puertaMundo.x, puertaMundo.y, puertaMundo.z - 10), 0.12);
      camera.lookAt(mirada);
      focos.forEach((f) => { f.material.opacity = 0.06 + avance * 0.08; });

      flash.style.opacity = String(Math.max(0, (t - 0.72) / 0.28));

      if (t >= 1) {
        cancelAnimationFrame(idFrame);
        window.removeEventListener("resize", alRedimensionar);
        const cb = alTerminar;
        alTerminar = null;
        setTimeout(() => { renderer.dispose(); pmrem.dispose(); }, 1000);
        if (cb) cb();
        return;
      }
    }

    overlay.style.cursor = encima && inicioEntrada === null ? "pointer" : "";
    renderer.render(scene, camera);
  }
  animar();

  return { lanzarEntrada };
}
