<?php
// READ: lista de stands con su posición en el plano, sus votos y el voto de la cuenta actual.
// Solo para cuentas con sesión iniciada.
require_once __DIR__ . '/conexion.php';

$sesion = requerirSesion();
$db = conectar();

$stands = $db->query('SELECT s.id_stand, s.nombre, s.descripcion, s.imagen, s.pos_x, s.pos_y, s.ancho, s.alto,
                             COUNT(v.id_voto) AS votos
                      FROM Stand s
                      LEFT JOIN Voto v ON v.id_stand = s.id_stand
                      GROUP BY s.id_stand
                      ORDER BY s.id_stand')->fetchAll();

foreach ($stands as &$s) {
    foreach (['id_stand', 'pos_x', 'pos_y', 'ancho', 'alto', 'votos'] as $campo) {
        $s[$campo] = (int)$s[$campo];
    }
}
unset($s);

$stmt = $db->prepare('SELECT id_stand FROM Voto WHERE tipo_votante = ? AND id_votante = ?');
$stmt->execute([$sesion['tipo'], $sesion['id']]);
$miVoto = $stmt->fetchColumn();

responder(true, [
    'stands' => $stands,
    'mi_voto' => $miVoto === false ? null : (int)$miVoto,
    'total_votos' => array_sum(array_column($stands, 'votos')),
]);
