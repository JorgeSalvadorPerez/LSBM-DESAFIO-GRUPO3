-- Las fotos de perfil y los logos se guardan dentro de la base de datos (tabla Imagen),
-- así no hace falta dar permisos de escritura a ninguna carpeta del servidor.
-- Ejecútalo una sola vez en una base Proyecto_Intermodular que ya exista.

USE Proyecto_Intermodular;

CREATE TABLE IF NOT EXISTS Imagen (
    id_imagen INT AUTO_INCREMENT PRIMARY KEY,
    tipo VARCHAR(30) NOT NULL,
    datos MEDIUMBLOB NOT NULL,
    creada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
