-- Los stands son ahora las empresas registradas y solo votan los visitantes.
--  - Borra la tabla Stand (los 6 stands de prueba) y sus votos de prueba.
--  - Nueva tabla Voto: qué visitante vota a qué empresa (un voto por visitante).
--  - Las empresas sin logo pasan a usar imagenes/Edificio.jpg en vez de la imagen de prueba.
-- Ejecútalo una sola vez (después de migracion_crud_votos.sql y migracion_imagenes.sql).

USE Proyecto_Intermodular;

DROP TABLE IF EXISTS Voto;
DROP TABLE IF EXISTS Stand;

CREATE TABLE Voto (
    id_voto INT AUTO_INCREMENT PRIMARY KEY,
    id_empresa INT NOT NULL,
    id_usuario INT NOT NULL UNIQUE,
    fecha TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (id_empresa) REFERENCES Empresa(id_empresa) ON DELETE CASCADE,
    FOREIGN KEY (id_usuario) REFERENCES Visitante(id_usuario) ON DELETE CASCADE
);

UPDATE Empresa SET logo = 'imagenes/Edificio.jpg' WHERE logo = 'imagenes/stand_1.jpg';
