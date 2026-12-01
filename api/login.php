<?php
// READ: inicio de sesión de visitantes y empresas
require_once __DIR__ . '/conexion.php';
soloPost();

$email = strtolower(trim($_POST['correo'] ?? ''));
$pass  = $_POST['password'] ?? '';

$db = conectar();

$stmt = $db->prepare('SELECT * FROM Visitante WHERE email = ?');
$stmt->execute([$email]);
$fila = $stmt->fetch();
$tipo = 'usuario';

if (!$fila) {
    $stmt = $db->prepare('SELECT * FROM Empresa WHERE email = ?');
    $stmt->execute([$email]);
    $fila = $stmt->fetch();
    $tipo = 'empresa';
}

if (!$fila || !password_verify($pass, $fila['contrasena'])) {
    responder(false, ['error' => 'Correo o contraseña incorrectos'], 401);
}

$id = $tipo === 'empresa' ? $fila['id_empresa'] : $fila['id_usuario'];
iniciarSesion($tipo, $id);
responder(true, ['usuario' => usuarioPublico($tipo, $fila)]);
