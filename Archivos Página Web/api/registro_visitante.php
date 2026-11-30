<?php
// Registro de visitantes en la tabla Visitante
require_once __DIR__ . '/conexion.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    responder(false, ['error' => 'Método no permitido'], 405);
}

$nombre   = trim($_POST['nombre'] ?? '');
$email    = strtolower(trim($_POST['correo'] ?? ''));
$pass     = $_POST['password'] ?? '';
$telefono = normalizarTelefono($_POST['telefono'] ?? '');

if ($nombre === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    responder(false, ['error' => 'Nombre o correo no válidos'], 400);
}
if (strlen($pass) < 6) {
    responder(false, ['error' => 'La contraseña debe tener al menos 6 caracteres'], 400);
}
if (!preg_match('/^[0-9]{9}$/', $telefono)) {
    responder(false, ['error' => 'El teléfono debe tener 9 dígitos'], 400);
}

$db = conectar();

$stmt = $db->prepare('SELECT 1 FROM Visitante WHERE email = ?');
$stmt->execute([$email]);
if ($stmt->fetch()) {
    responder(false, ['error' => 'Ya existe una cuenta con este correo electrónico', 'codigo' => 'duplicado'], 409);
}

$foto = guardarFoto('foto', 'imagenes/avatar_usuario.jpg');
$hash = password_hash($pass, PASSWORD_DEFAULT);

try {
    $stmt = $db->prepare('INSERT INTO Visitante (nombre, email, telefono, contrasena, foto) VALUES (?, ?, ?, ?, ?)');
    $stmt->execute([$nombre, $email, $telefono, $hash, $foto]);
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        responder(false, ['error' => 'Ya existe una cuenta con este correo electrónico', 'codigo' => 'duplicado'], 409);
    }
    responder(false, ['error' => 'Error al guardar en la base de datos: ' . $e->getMessage()], 500);
}

responder(true, ['usuario' => [
    'id' => (int)$db->lastInsertId(),
    'tipo' => 'usuario',
    'nombre' => $nombre,
    'correo' => $email,
    'telefono' => $telefono,
    'foto' => $foto,
]]);

// Quita espacios, guiones y el prefijo +34 para quedarse con los 9 dígitos
function normalizarTelefono($tel) {
    $digitos = preg_replace('/\D/', '', $tel);
    if (strlen($digitos) === 11 && str_starts_with($digitos, '34')) {
        $digitos = substr($digitos, 2);
    }
    return $digitos;
}

// Guarda la foto subida en imagenes/usuarios/ y devuelve su ruta relativa a la web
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
