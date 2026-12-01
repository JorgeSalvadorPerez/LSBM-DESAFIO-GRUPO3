<?php
// CREATE / UPDATE: vota al mejor stand. Un voto por cuenta; si ya habías votado, se cambia.
require_once __DIR__ . '/conexion.php';
soloPost();

$sesion = requerirSesion();
$idStand = (int)($_POST['id_stand'] ?? 0);

$db = conectar();

$stmt = $db->prepare('SELECT 1 FROM Stand WHERE id_stand = ?');
$stmt->execute([$idStand]);
if (!$stmt->fetch()) {
    responder(false, ['error' => 'Ese stand no existe'], 404);
}

$stmt = $db->prepare('INSERT INTO Voto (id_stand, tipo_votante, id_votante) VALUES (?, ?, ?)
                      ON DUPLICATE KEY UPDATE id_stand = VALUES(id_stand)');
$stmt->execute([$idStand, $sesion['tipo'], $sesion['id']]);

responder(true, ['mi_voto' => $idStand]);
