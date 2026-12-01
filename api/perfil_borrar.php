<?php
// DELETE: borra la cuenta con la sesión iniciada. Pide la contraseña para confirmar.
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

if (!password_verify($_POST['password'] ?? '', $cuenta['contrasena'])) {
    responder(false, ['error' => 'La contraseña no es correcta', 'codigo' => 'password_actual'], 403);
}

$db->beginTransaction();
$db->prepare('DELETE FROM Voto WHERE tipo_votante = ? AND id_votante = ?')->execute([$tipo, $id]);
if ($tipo === 'empresa') {
    $db->prepare('DELETE FROM Empresa WHERE id_empresa = ?')->execute([$id]);
    $foto = $cuenta['logo'];
} else {
    $db->prepare('DELETE FROM Visitante WHERE id_usuario = ?')->execute([$id]);
    $foto = $cuenta['foto'];
}
$db->commit();

borrarFotoSubida($foto);
cerrarSesionServidor();
responder(true);
