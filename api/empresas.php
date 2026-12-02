<?php
// READ (público): empresas registradas para mostrarlas en la portada y en stands.html.
// No incluye datos de contacto (correo, teléfono) ni contraseñas.
require_once __DIR__ . '/conexion.php';

$db = conectar();
$empresas = $db->query('SELECT id_empresa AS id, nombre, descripcion, logo, centro, localidad
                        FROM Empresa
                        ORDER BY id_empresa')->fetchAll();

foreach ($empresas as &$e) {
    $e['id'] = (int)$e['id'];
}
unset($e);

responder(true, ['empresas' => $empresas]);
