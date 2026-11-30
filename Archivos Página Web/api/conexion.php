<?php
require_once __DIR__ . '/config.php';

header('Content-Type: application/json; charset=utf-8');

function responder($ok, $datos = [], $codigo = 200) {
    http_response_code($codigo);
    echo json_encode(array_merge(['ok' => $ok], $datos), JSON_UNESCAPED_UNICODE);
    exit;
}

function conectar() {
    try {
        $dsn = 'mysql:host=' . DB_HOST . ';port=' . DB_PORT . ';dbname=' . DB_NAME . ';charset=utf8mb4';
        return new PDO($dsn, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
    } catch (PDOException $e) {
        responder(false, ['error' => 'No se pudo conectar con la base de datos: ' . $e->getMessage()], 500);
    }
}
