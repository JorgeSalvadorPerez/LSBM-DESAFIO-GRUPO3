# LSBM-DESAFIO-GRUPO3
Desarrollo de aplicación multiplataforma junto con los alumnos de Santander en Administración y Marketing. Modelo provisional para un posible desarrollo futuro.

Grupo 3: 
Adrián 
Jorge
Markel

## Estructura del proyecto

```
├── index.html, login.html, registro.html,   Páginas de la web (en la raíz para que
│   stands.html, mapa-stands.html,            funcione GitHub Pages y los enlaces)
│   calendario.html, nosotros.html, LaSalle.HTML
├── css/          Estilos (LaSalleCSS.CSS es el común; el resto, uno por página)
├── js/           Scripts (comun.js: sesión y API; uno por página)
├── imagenes/     Imágenes de la web (usuarios/: fotos subidas, no se suben a git)
├── videos/       Spot de la feria
├── api/          PHP: registro, login, perfil, stands y votos (MySQL)
├── Base de Datos/ Script completo y migración de la base de datos
└── PIDAM/        Documentación del desafío
```

## Cómo arrancarlo

```
C:\xampp\php\php.exe -S localhost:8080
```

Desde esta carpeta, y abrir http://localhost:8080. La contraseña de MySQL va en `api/config.local.php`.
