<?php
// CREATE / UPDATE: un visitante vota al mejor stand (empresa). Un voto por visitante; si vuelve a votar, se cambia.
// Las empresas no pueden votar.
require_once __DIR__ . '/conexion.php';
soloPost();

$sesion = requerirSesion();
if ($sesion['tipo'] !== 'usuario') {
    responder(false, ['error' => 'Las empresas no pueden votar: solo votan los visitantes', 'codigo' => 'empresa_no_vota'], 403);
}

$idEmpresa = (int)($_POST['id_stand'] ?? 0);
$db = conectar();

$stmt = $db->prepare('SELECT 1 FROM Empresa WHERE id_empresa = ?');
$stmt->execute([$idEmpresa]);
if (!$stmt->fetch()) {
    responder(false, ['error' => 'Ese stand no existe'], 404);
}

$stmt = $db->prepare('INSERT INTO Voto (id_empresa, id_usuario) VALUES (?, ?)
                      ON DUPLICATE KEY UPDATE id_empresa = VALUES(id_empresa)');
$stmt->execute([$idEmpresa, $sesion['id']]);

responder(true, ['mi_voto' => $idEmpresa]);
