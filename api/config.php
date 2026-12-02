<?php
// Datos de conexión a la base de datos. Elige solo dónde está funcionando la web:
//
//  - Servidor de clase (http://172.26.10.1:8083/web/): MariaDB de 172.26.10.1, usuario dam2 sin contraseña.
//  - Tu PC (php -S localhost / XAMPP): MySQL local con root. La contraseña va en api/config.local.php
//    (ese archivo no se sube a GitHub):   <?php define('DB_PASS', 'tu_contraseña');
//
// En config.local.php también puedes cambiar cualquier otro dato (DB_HOST, DB_NAME...) para tu PC.

$enServidorClase = isset($_SERVER['SERVER_ADDR']) && $_SERVER['SERVER_ADDR'] !== '127.0.0.1' && $_SERVER['SERVER_ADDR'] !== '::1'
    && !in_array($_SERVER['HTTP_HOST'] ?? '', ['localhost', '127.0.0.1'], true)
    && !str_starts_with($_SERVER['HTTP_HOST'] ?? '', 'localhost:')
    && !str_starts_with($_SERVER['HTTP_HOST'] ?? '', '127.0.0.1:');

if ($enServidorClase) {
    define('DB_HOST', '172.26.10.1');
    define('DB_PORT', '3306');
    define('DB_NAME', 'Proyecto_Intermodular');
    define('DB_USER', 'dam2');
    define('DB_PASS', '');
} elseif (file_exists(__DIR__ . '/config.local.php')) {
    require __DIR__ . '/config.local.php';
}

defined('DB_HOST') || define('DB_HOST', '127.0.0.1');
defined('DB_PORT') || define('DB_PORT', '3306');
defined('DB_NAME') || define('DB_NAME', 'Proyecto_Intermodular');
defined('DB_USER') || define('DB_USER', 'root');
defined('DB_PASS') || define('DB_PASS', '');
