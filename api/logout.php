<?php
// Cierra la sesión en el servidor
require_once __DIR__ . '/conexion.php';
soloPost();
cerrarSesionServidor();
responder(true);
