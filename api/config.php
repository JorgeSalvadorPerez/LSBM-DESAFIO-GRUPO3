<?php
// Datos de conexión a MySQL.
// La contraseña NO se pone aquí (este archivo se sube a GitHub).
// Ponla en api/config.local.php, que git no sube:
//   <?php define('DB_PASS', 'tu_contraseña');
if (file_exists(__DIR__ . '/config.local.php')) {
    require __DIR__ . '/config.local.php';
}

defined('DB_HOST') || define('DB_HOST', '127.0.0.1');
defined('DB_PORT') || define('DB_PORT', '3306');
defined('DB_NAME') || define('DB_NAME', 'Proyecto_Intermodular');
defined('DB_USER') || define('DB_USER', 'root');
defined('DB_PASS') || define('DB_PASS', '');
