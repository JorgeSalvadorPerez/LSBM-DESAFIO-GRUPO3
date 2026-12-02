<?php
// Muestra una foto de perfil o un logo guardado en la tabla Imagen.
// Se usa como:  api/imagen.php/12.jpg   (o api/imagen.php?id=12)
require_once __DIR__ . '/config.php';

// El número sale de la ruta (PATH_INFO o la propia URL) o de ?id=
$ruta = $_SERVER['PATH_INFO'] ?? parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH);
$id = preg_match('#imagen\.php/(\d+)|^/(\d+)#', (string)$ruta, $m) ? (int)($m[1] ?: $m[2]) : (int)($_GET['id'] ?? 0);

function noEncontrada() {
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Imagen no encontrada';
    exit;
}

if ($id <= 0) noEncontrada();

try {
    $dsn = 'mysql:host=' . DB_HOST . ';port=' . DB_PORT . ';dbname=' . DB_NAME . ';charset=utf8mb4';
    $db = new PDO($dsn, DB_USER, DB_PASS, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    $stmt = $db->prepare('SELECT tipo, datos FROM Imagen WHERE id_imagen = ?');
    $stmt->execute([$id]);
    $fila = $stmt->fetch(PDO::FETCH_ASSOC);
} catch (PDOException $e) {
    http_response_code(500);
    exit;
}

if (!$fila) noEncontrada();

// Cada imagen tiene un número único y no cambia: el navegador la puede guardar en caché
header('Content-Type: ' . (in_array($fila['tipo'], ['image/jpeg', 'image/png'], true) ? $fila['tipo'] : 'application/octet-stream'));
header('Content-Length: ' . strlen($fila['datos']));
header('Cache-Control: public, max-age=31536000, immutable');
header('X-Content-Type-Options: nosniff');
echo $fila['datos'];
