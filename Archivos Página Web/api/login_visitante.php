<?php
// Inicio de sesión de visitantes contra la tabla Visitante
require_once __DIR__ . '/conexion.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    responder(false, ['error' => 'Método no permitido'], 405);
}

$email = strtolower(trim($_POST['correo'] ?? ''));
$pass  = $_POST['password'] ?? '';

$db = conectar();

$stmt = $db->prepare('SELECT id_usuario, nombre, email, telefono, contrasena, foto FROM Visitante WHERE email = ?');
$stmt->execute([$email]);
$fila = $stmt->fetch();

if (!$fila || !password_verify($pass, $fila['contrasena'])) {
    responder(false, ['error' => 'Correo o contraseña incorrectos'], 401);
}

responder(true, ['usuario' => [
    'id' => (int)$fila['id_usuario'],
    'tipo' => 'usuario',
    'nombre' => $fila['nombre'],
    'correo' => $fila['email'],
    'telefono' => $fila['telefono'],
    'foto' => $fila['foto'] ?: 'imagenes/avatar_usuario.jpg',
]]);
