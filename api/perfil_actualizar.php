<?php
// UPDATE: edita los datos de la cuenta con la sesión iniciada (visitante o empresa).
// Para cambiar la contraseña hay que mandar la actual en "password_actual" y la nueva en "password_nueva".
require_once __DIR__ . '/conexion.php';
soloPost();

$sesion = requerirSesion();
$tipo = $sesion['tipo'];
$id = $sesion['id'];

$db = conectar();
$cuenta = buscarCuenta($db, $tipo, $id);
if (!$cuenta) {
    cerrarSesionServidor();
    responder(false, ['error' => 'La cuenta ya no existe', 'codigo' => 'sin_sesion'], 401);
}

$nombre   = trim($_POST['nombre'] ?? '');
$email    = strtolower(trim($_POST['correo'] ?? ''));
$telefono = normalizarTelefono($_POST['telefono'] ?? '');
$passNueva = $_POST['password_nueva'] ?? '';

if ($nombre === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    responder(false, ['error' => 'Nombre o correo no válidos'], 400);
}
validarTelefono($telefono);
if (correoOcupado($db, $email, $tipo, $id)) {
    responder(false, ['error' => 'Ya existe otra cuenta con este correo electrónico', 'codigo' => 'duplicado'], 409);
}

// Contraseña: solo se cambia si se pide, y comprobando la actual
$hash = $cuenta['contrasena'];
if ($passNueva !== '') {
    if (!password_verify($_POST['password_actual'] ?? '', $cuenta['contrasena'])) {
        responder(false, ['error' => 'La contraseña actual no es correcta', 'codigo' => 'password_actual'], 403);
    }
    validarPassword($passNueva);
    $hash = password_hash($passNueva, PASSWORD_DEFAULT);
}

if ($tipo === 'empresa') {
    $centro      = trim($_POST['centro'] ?? '');
    $localidad   = trim($_POST['localidad'] ?? '');
    $descripcion = trim($_POST['descripcion'] ?? '');
    if ($centro === '' || $localidad === '') {
        responder(false, ['error' => 'Centro y localidad son obligatorios'], 400);
    }
    if (longitudTexto($descripcion) > 500) {
        responder(false, ['error' => 'La descripción no puede superar los 500 caracteres'], 400);
    }
    $logoAnterior = $cuenta['logo'];
    $logo = guardarFoto('foto', $logoAnterior);

    $stmt = $db->prepare('UPDATE Empresa SET nombre = ?, centro = ?, localidad = ?, telefono = ?, email = ?,
                          descripcion = ?, logo = ?, contrasena = ? WHERE id_empresa = ?');
    $stmt->execute([$nombre, $centro, $localidad, $telefono, $email, $descripcion, $logo, $hash, $id]);
    if ($logo !== $logoAnterior) borrarFotoSubida($logoAnterior);
} else {
    $fotoAnterior = $cuenta['foto'];
    $foto = guardarFoto('foto', $fotoAnterior);

    $stmt = $db->prepare('UPDATE Visitante SET nombre = ?, telefono = ?, email = ?, foto = ?, contrasena = ? WHERE id_usuario = ?');
    $stmt->execute([$nombre, $telefono, $email, $foto, $hash, $id]);
    if ($foto !== $fotoAnterior) borrarFotoSubida($fotoAnterior);
}

responder(true, ['usuario' => usuarioPublico($tipo, buscarCuenta($db, $tipo, $id))]);
