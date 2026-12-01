<?php
// CREATE: registro de visitantes en la tabla Visitante
require_once __DIR__ . '/conexion.php';
soloPost();

$nombre   = trim($_POST['nombre'] ?? '');
$email    = strtolower(trim($_POST['correo'] ?? ''));
$pass     = $_POST['password'] ?? '';
$telefono = normalizarTelefono($_POST['telefono'] ?? '');

if ($nombre === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    responder(false, ['error' => 'Nombre o correo no válidos'], 400);
}
validarPassword($pass);
validarTelefono($telefono);

$db = conectar();

if (correoOcupado($db, $email)) {
    responder(false, ['error' => 'Ya existe una cuenta con este correo electrónico', 'codigo' => 'duplicado'], 409);
}

$foto = guardarFoto('foto', 'imagenes/avatar_usuario.jpg');
$hash = password_hash($pass, PASSWORD_DEFAULT);

try {
    $stmt = $db->prepare('INSERT INTO Visitante (nombre, email, telefono, contrasena, foto) VALUES (?, ?, ?, ?, ?)');
    $stmt->execute([$nombre, $email, $telefono, $hash, $foto]);
} catch (PDOException $e) {
    borrarFotoSubida($foto);
    if ($e->getCode() === '23000') {
        responder(false, ['error' => 'Ya existe una cuenta con este correo electrónico', 'codigo' => 'duplicado'], 409);
    }
    responder(false, ['error' => 'Error al guardar en la base de datos: ' . $e->getMessage()], 500);
}

$id = (int)$db->lastInsertId();
iniciarSesion('usuario', $id);
responder(true, ['usuario' => usuarioPublico('usuario', buscarCuenta($db, 'usuario', $id))]);
