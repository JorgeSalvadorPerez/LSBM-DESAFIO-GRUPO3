<?php
// CREATE: registro de empresas en la tabla Empresa
require_once __DIR__ . '/conexion.php';
soloPost();

$nombre      = trim($_POST['nombre'] ?? '');
$centro      = trim($_POST['centro'] ?? '');
$localidad   = trim($_POST['localidad'] ?? '');
$email       = strtolower(trim($_POST['correo'] ?? ''));
$pass        = $_POST['password'] ?? '';
$telefono    = normalizarTelefono($_POST['telefono'] ?? '');
$descripcion = trim($_POST['descripcion'] ?? '');

if ($nombre === '' || $centro === '' || $localidad === '') {
    responder(false, ['error' => 'Nombre, centro y localidad son obligatorios'], 400);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    responder(false, ['error' => 'El correo no es válido'], 400);
}
validarPassword($pass);
validarTelefono($telefono);
if (longitudTexto($descripcion) > 500) {
    responder(false, ['error' => 'La descripción no puede superar los 500 caracteres'], 400);
}

$db = conectar();

if (correoOcupado($db, $email)) {
    responder(false, ['error' => 'Ya existe una cuenta con este correo electrónico', 'codigo' => 'duplicado'], 409);
}

$logo = guardarFoto('logo', 'imagenes/Edificio.jpg');
$hash = password_hash($pass, PASSWORD_DEFAULT);
$inscripcion = date('Y-m-d H:i:s'); // fecha de inscripción

try {
    $stmt = $db->prepare('INSERT INTO Empresa (nombre, centro, localidad, telefono, email, inscripcion, contrasena, logo, descripcion)
                          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
    $stmt->execute([$nombre, $centro, $localidad, $telefono, $email, $inscripcion, $hash, $logo, $descripcion]);
} catch (PDOException $e) {
    borrarFotoSubida($logo);
    if ($e->getCode() === '23000') {
        responder(false, ['error' => 'Ya existe una cuenta con este correo electrónico', 'codigo' => 'duplicado'], 409);
    }
    responder(false, ['error' => 'Error al guardar en la base de datos: ' . $e->getMessage()], 500);
}

$id = (int)$db->lastInsertId();
iniciarSesion('empresa', $id);
responder(true, ['usuario' => usuarioPublico('empresa', buscarCuenta($db, 'empresa', $id))]);
