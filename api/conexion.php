<?php
// Funciones comunes de la API: conexión, respuestas JSON, sesión, fotos y teléfonos
require_once __DIR__ . '/config.php';

header('Content-Type: application/json; charset=utf-8');

session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax']);
session_start();

function responder($ok, $datos = [], $codigo = 200) {
    http_response_code($codigo);
    echo json_encode(array_merge(['ok' => $ok], $datos), JSON_UNESCAPED_UNICODE);
    exit;
}

function conectar() {
    try {
        $dsn = 'mysql:host=' . DB_HOST . ';port=' . DB_PORT . ';dbname=' . DB_NAME . ';charset=utf8mb4';
        return new PDO($dsn, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
    } catch (PDOException $e) {
        responder(false, ['error' => 'No se pudo conectar con la base de datos: ' . $e->getMessage()], 500);
    }
}

function soloPost() {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        responder(false, ['error' => 'Método no permitido'], 405);
    }
}

// ---------- Sesión ----------

function iniciarSesion($tipo, $id) {
    session_regenerate_id(true);
    $_SESSION['tipo'] = $tipo;
    $_SESSION['id'] = (int)$id;
}

function cerrarSesionServidor() {
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $p = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $p['path'], $p['domain'], $p['secure'], $p['httponly']);
    }
    session_destroy();
}

// Devuelve ['tipo' => 'usuario'|'empresa', 'id' => n] o corta con 401 si no hay sesión
function requerirSesion() {
    if (empty($_SESSION['tipo']) || empty($_SESSION['id'])) {
        responder(false, ['error' => 'Tienes que iniciar sesión', 'codigo' => 'sin_sesion'], 401);
    }
    return ['tipo' => $_SESSION['tipo'], 'id' => (int)$_SESSION['id']];
}

// ---------- Cuentas ----------

// Lee la cuenta de la base de datos (incluye el hash de la contraseña)
function buscarCuenta($db, $tipo, $id) {
    if ($tipo === 'empresa') {
        $stmt = $db->prepare('SELECT * FROM Empresa WHERE id_empresa = ?');
    } else {
        $stmt = $db->prepare('SELECT * FROM Visitante WHERE id_usuario = ?');
    }
    $stmt->execute([$id]);
    return $stmt->fetch() ?: null;
}

// Convierte una fila de la base de datos al objeto que usa la web (sin contraseña)
function usuarioPublico($tipo, $fila) {
    if ($tipo === 'empresa') {
        return [
            'id' => (int)$fila['id_empresa'],
            'tipo' => 'empresa',
            'nombre' => $fila['nombre'],
            'centro' => $fila['centro'],
            'localidad' => $fila['localidad'],
            'telefono' => $fila['telefono'],
            'correo' => $fila['email'],
            'descripcion' => $fila['descripcion'] ?? '',
            'foto' => $fila['logo'] ?: 'imagenes/stand_1.jpg',
        ];
    }
    return [
        'id' => (int)$fila['id_usuario'],
        'tipo' => 'usuario',
        'nombre' => $fila['nombre'],
        'correo' => $fila['email'],
        'telefono' => $fila['telefono'],
        'foto' => $fila['foto'] ?: 'imagenes/avatar_usuario.jpg',
    ];
}

// ¿Está ese correo ya usado por un visitante o una empresa? (se puede excluir la cuenta propia)
function correoOcupado($db, $email, $tipoPropio = null, $idPropio = 0) {
    $stmt = $db->prepare('SELECT id_usuario FROM Visitante WHERE email = ?');
    $stmt->execute([$email]);
    $v = $stmt->fetchColumn();
    if ($v !== false && !($tipoPropio === 'usuario' && (int)$v === $idPropio)) return true;

    $stmt = $db->prepare('SELECT id_empresa FROM Empresa WHERE email = ?');
    $stmt->execute([$email]);
    $e = $stmt->fetchColumn();
    if ($e !== false && !($tipoPropio === 'empresa' && (int)$e === $idPropio)) return true;

    return false;
}

// ---------- Validaciones ----------

// Quita espacios, guiones y el prefijo +34 para quedarse con los 9 dígitos
function normalizarTelefono($tel) {
    $digitos = preg_replace('/\D/', '', $tel);
    if (strlen($digitos) === 11 && str_starts_with($digitos, '34')) {
        $digitos = substr($digitos, 2);
    }
    return $digitos;
}

function validarTelefono($tel) {
    if (!preg_match('/^[0-9]{9}$/', $tel)) {
        responder(false, ['error' => 'El teléfono debe tener 9 dígitos'], 400);
    }
}

function validarPassword($pass) {
    if (strlen($pass) < 6) {
        responder(false, ['error' => 'La contraseña debe tener al menos 6 caracteres'], 400);
    }
}

// Guarda la imagen subida en imagenes/usuarios/ y devuelve su ruta relativa a la web.
// Si no se ha subido nada devuelve $porDefecto.
function guardarFoto($campo, $porDefecto) {
    if (empty($_FILES[$campo]) || $_FILES[$campo]['error'] === UPLOAD_ERR_NO_FILE) {
        return $porDefecto;
    }
    $archivo = $_FILES[$campo];
    if ($archivo['error'] !== UPLOAD_ERR_OK) {
        responder(false, ['error' => 'No se pudo subir la imagen'], 400);
    }
    if ($archivo['size'] > 5 * 1024 * 1024) {
        responder(false, ['error' => 'La imagen no puede superar los 5 MB'], 400);
    }
    $tipos = [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png'];
    $info = @getimagesize($archivo['tmp_name']);
    if (!$info || !isset($tipos[$info[2]])) {
        responder(false, ['error' => 'La imagen debe ser JPG o PNG'], 400);
    }
    $carpeta = dirname(__DIR__) . '/imagenes/usuarios';
    if (!is_dir($carpeta)) {
        mkdir($carpeta, 0777, true);
    }
    $nombreArchivo = bin2hex(random_bytes(8)) . '.' . $tipos[$info[2]];
    if (!move_uploaded_file($archivo['tmp_name'], "$carpeta/$nombreArchivo")) {
        responder(false, ['error' => 'No se pudo guardar la imagen'], 500);
    }
    return 'imagenes/usuarios/' . $nombreArchivo;
}

// Borra una foto subida por el usuario (nunca las imágenes por defecto)
function borrarFotoSubida($ruta) {
    if ($ruta && str_starts_with($ruta, 'imagenes/usuarios/') && !str_contains($ruta, '..')) {
        $archivo = dirname(__DIR__) . '/' . $ruta;
        if (is_file($archivo)) @unlink($archivo);
    }
}
