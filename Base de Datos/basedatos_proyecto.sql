-- Esquema completo de la base de datos (instalación desde cero).
-- ¡OJO! Borra las tablas si ya existen. Para actualizar una base con datos usa los archivos migracion_*.sql

CREATE DATABASE IF NOT EXISTS Proyecto_Intermodular;

USE Proyecto_Intermodular;

DROP TABLE IF EXISTS Voto;
DROP TABLE IF EXISTS Stand;

-- Fotos de perfil y logos subidos por los usuarios (se sirven con api/imagen.php)
DROP TABLE IF EXISTS Imagen;
CREATE TABLE Imagen (
    id_imagen INT AUTO_INCREMENT PRIMARY KEY,
    tipo VARCHAR(30) NOT NULL,
    datos MEDIUMBLOB NOT NULL,
    creada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Cada empresa registrada es un stand de la feria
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

-- Votación al mejor stand: solo votan los visitantes, un voto cada uno (se puede cambiar)
CREATE TABLE Voto (
    id_voto INT AUTO_INCREMENT PRIMARY KEY,
    id_empresa INT NOT NULL,
    id_usuario INT NOT NULL UNIQUE,
    fecha TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (id_empresa) REFERENCES Empresa(id_empresa) ON DELETE CASCADE,
    FOREIGN KEY (id_usuario) REFERENCES Visitante(id_usuario) ON DELETE CASCADE
);
