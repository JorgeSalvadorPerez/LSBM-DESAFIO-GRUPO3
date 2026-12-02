<?php
// READ: los stands de la feria son las empresas registradas, con sus votos.
// Solo para cuentas con sesión iniciada. Los visitantes pueden votar; las empresas solo ven su stand.
require_once __DIR__ . '/conexion.php';

$sesion = requerirSesion();
$db = conectar();

$stands = $db->query('SELECT e.id_empresa AS id_stand, e.nombre, e.descripcion, e.logo AS imagen,
                             e.centro, e.localidad, COUNT(v.id_voto) AS votos
                      FROM Empresa e
                      LEFT JOIN Voto v ON v.id_empresa = e.id_empresa
                      GROUP BY e.id_empresa
                      ORDER BY e.id_empresa')->fetchAll();

foreach ($stands as &$s) {
    $s['id_stand'] = (int)$s['id_stand'];
    $s['votos'] = (int)$s['votos'];
}
unset($s);

$puedeVotar = $sesion['tipo'] === 'usuario';
$miVoto = null;
if ($puedeVotar) {
    $stmt = $db->prepare('SELECT id_empresa FROM Voto WHERE id_usuario = ?');
    $stmt->execute([$sesion['id']]);
    $v = $stmt->fetchColumn();
    $miVoto = $v === false ? null : (int)$v;
}

responder(true, [
    'stands' => $stands,
    'puede_votar' => $puedeVotar,
    'mi_voto' => $miVoto,
    'mi_stand' => $sesion['tipo'] === 'empresa' ? $sesion['id'] : null,
    'total_votos' => array_sum(array_column($stands, 'votos')),
]);
