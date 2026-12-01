<?php
// READ: devuelve la cuenta con la sesión iniciada, o { ok:false, codigo:"sin_sesion" } si no hay
// (sin código de error HTTP, porque no tener sesión es normal en la portada)
require_once __DIR__ . '/conexion.php';

if (empty($_SESSION['tipo']) || empty($_SESSION['id'])) {
    responder(false, ['codigo' => 'sin_sesion']);
}

$db = conectar();
$fila = buscarCuenta($db, $_SESSION['tipo'], (int)$_SESSION['id']);

if (!$fila) {
    // La cuenta ya no existe (por ejemplo, se borró)
    cerrarSesionServidor();
    responder(false, ['codigo' => 'sin_sesion']);
}

responder(true, ['usuario' => usuarioPublico($_SESSION['tipo'], $fila)]);
