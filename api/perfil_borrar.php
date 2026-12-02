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
// Votos: los que hizo el visitante, o los que recibió la empresa
$db->prepare($tipo === 'empresa' ? 'DELETE FROM Voto WHERE id_empresa = ?' : 'DELETE FROM Voto WHERE id_usuario = ?')->execute([$id]);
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
