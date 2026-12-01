-- Actualiza una base Proyecto_Intermodular ya existente SIN borrar los datos:
--  - Empresa: añade la descripción y hace el correo único
--  - Crea las tablas Stand y Voto y mete los 6 stands
-- Ejecútalo una sola vez (en Workbench o con: mysql -u root -p < migracion_crud_votos.sql)

USE Proyecto_Intermodular;

ALTER TABLE Empresa ADD COLUMN descripcion VARCHAR(500);
ALTER TABLE Empresa ADD UNIQUE (email);

CREATE TABLE IF NOT EXISTS Stand (
    id_stand INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    descripcion VARCHAR(500),
    imagen VARCHAR(255) NOT NULL,
    pos_x INT NOT NULL,
    pos_y INT NOT NULL,
    ancho INT NOT NULL DEFAULT 200,
    alto INT NOT NULL DEFAULT 130
);

CREATE TABLE IF NOT EXISTS Voto (
    id_voto INT AUTO_INCREMENT PRIMARY KEY,
    id_stand INT NOT NULL,
    tipo_votante ENUM('usuario', 'empresa') NOT NULL,
    id_votante INT NOT NULL,
    fecha TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE (tipo_votante, id_votante),
    FOREIGN KEY (id_stand) REFERENCES Stand(id_stand) ON DELETE CASCADE
);

INSERT INTO Stand (nombre, descripcion, imagen, pos_x, pos_y, ancho, alto) VALUES
('Banco Santander', 'Servicios financieros globales e impulso al talento tecnológico e innovador.', 'imagenes/stand_1.jpg', 60, 60, 220, 130),
('La Salle Campus', 'Formación universitaria de vanguardia en ingeniería, computación y proyectos.', 'imagenes/stand_2.jpg', 720, 60, 220, 130),
('NextGen Cloud', 'Infraestructura de servidores en la nube y escalabilidad para negocios digitales.', 'imagenes/stand_3.jpg', 60, 245, 220, 130),
('CyberShield Security', 'Seguridad informática avanzada, protección contra ciberataques y auditorías.', 'imagenes/stand_4.jpg', 720, 245, 220, 130),
('Innova Robotics', 'Automatización de procesos, robótica aplicada y diseño de dispositivos IoT.', 'imagenes/stand_5.jpg', 60, 430, 220, 130),
('DataCore Analytics', 'Ciencia de datos y modelos predictivos para análisis de mercado e inversión.', 'imagenes/stand_6.jpg', 720, 430, 220, 130);
