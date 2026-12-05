# Calendario Adventure

Calendario de adviento con una caja por día (1–24 de diciembre), productos sorpresa con imágenes y descripciones, perfil, colores y álbum de fotos.

## Estructura

```
calendario-adventure/
├── index.html          # página principal + login
├── generar-hash.html   # utilidad para crear contraseñas (hash)
├── css/style.css
├── js/
│   ├── config.js       # contraseñas (hash) y año/mes
│   ├── data.js         # productos y descripciones por defecto de los 24 días
│   ├── content.js      # contenido publicado (lo reemplazas al exportar)
│   └── app.js          # lógica
└── img/                # imágenes de productos y tus imágenes
```

El calendario incluye 24 productos disponibles del catálogo de [Diosa BQ](https://www.diosabq.com/collections/all), con sus imágenes guardadas localmente en `img/`. Las descripciones son resúmenes breves basados en los nombres y referencias del catálogo.

## Contraseñas por defecto

| Rol | Contraseña |
|---|---|
| Administrador | `admin123` |
| Invitado/a | `amor2026` |

Cámbialas: abre `generar-hash.html`, escribe la nueva contraseña, copia el hash en `js/config.js`.

## Flujo de trabajo

1. Abre la carpeta en **VS Code** y ejecuta con la extensión **Live Server** (clic derecho en `index.html` → *Open with Live Server*).
2. Entra como **Administrador**. En cada día pulsa **✎ Editar** para cambiar foto, título, frase y descripción. Todo se guarda como *borrador* en tu navegador.
3. Abre el menú (☰) → **Administración** → **Exportar content.js**.
4. Reemplaza `js/content.js` con el archivo descargado.
5. Haz commit y push a GitHub. El invitado verá tus cambios.

Para usar fotos como archivos (más ligero que base64): copia las imágenes a `img/` y en `content.js` pon `"img": "img/dia1.jpg"`.

## Publicar en GitHub Pages

```bash
git init
git add .
git commit -m "Calendario Adventure"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/calendario-adventure.git
git push -u origin main
```

Luego en GitHub: **Settings → Pages → Branch: main / (root) → Save**.
Tu página quedará en `https://TU_USUARIO.github.io/calendario-adventure/`.

## Nota de seguridad

Es un sitio estático (sin servidor). Las contraseñas se comprueban en el navegador con hash SHA-256, así que sirven para separar roles y evitar ediciones accidentales, pero **no son seguridad real**: alguien con conocimientos técnicos podría saltárselas. Los invitados no pueden modificar el contenido publicado, porque este solo cambia cuando tú subes un nuevo `content.js` al repositorio. No pongas datos realmente privados en el repositorio si es público.
