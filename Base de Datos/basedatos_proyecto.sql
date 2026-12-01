-- Esquema completo de la base de datos (instalación desde cero).
-- ¡OJO! Borra las tablas si ya existen. Para actualizar una base con datos usa migracion_crud_votos.sql

CREATE DATABASE IF NOT EXISTS Proyecto_Intermodular;

USE Proyecto_Intermodular;

DROP TABLE IF EXISTS Voto;
DROP TABLE IF EXISTS Stand;

DROP TABLE IF EXISTS Empresa;
CREATE TABLE Empresa (
    id_empresa INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    centro VARCHAR(100) NOT NULL,
    localidad VARCHAR(100) NOT NULL,
    telefono VARCHAR(9),
    email VARCHAR(100) NOT NULL UNIQUE,
    inscripcion VARCHAR(100) NOT NULL,
    contrasena VARCHAR(255) NOT NULL,
    logo VARCHAR(255) NOT NULL,
    descripcion VARCHAR(500),

    CHECK (telefono REGEXP '^[0-9]{9}$'),
    CHECK (email LIKE '%@%'),
    CHECK (logo REGEXP '\\.(jpg|jpeg|png)$')
);

DROP TABLE IF EXISTS Visitante;
CREATE TABLE Visitante (
    id_usuario INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    telefono VARCHAR(9) NOT NULL,
    contrasena VARCHAR(255) NOT NULL,
    foto VARCHAR(255),
    CHECK (telefono REGEXP '^[0-9]{9}$'),
    CHECK (email LIKE '%@%')
);

-- Stands de la feria. pos_x, pos_y, ancho y alto colocan el stand en el plano (lienzo de 1000 x 620)
CREATE TABLE Stand (
    id_stand INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    descripcion VARCHAR(500),
    imagen VARCHAR(255) NOT NULL,
    pos_x INT NOT NULL,
    pos_y INT NOT NULL,
    ancho INT NOT NULL DEFAULT 200,
    alto INT NOT NULL DEFAULT 130
);

-- Un voto por cuenta (visitante o empresa). Si vuelve a votar, se cambia su voto.
CREATE TABLE Voto (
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
