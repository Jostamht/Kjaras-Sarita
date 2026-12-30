# Pedidos de Sarita

Página para llevar los pedidos de las ventas de comida. Está pensada para que varias personas la usen al mismo tiempo desde el celular.

- **Venta actual:** lomitos, sábado 9 de enero de 2027.
- **Archivada:** kjaras, sábado 26 de diciembre de 2026. Se ve en la pestaña Archivo y su código está en la versión [`a0c5b20`](https://github.com/Jostamht/Kjaras-Sarita/tree/a0c5b20c7af20477fc8df32f776b4d49dcdc04d3).

## Qué hace

- **Pedidos:** nombre, hora, cantidad, tipo (Simple o Completo) y pago. Arriba se elige entre:
  - **Para recoger:** Falta que recojan, Ya recogieron y Falta cobrar.
  - **Para delivery:** Falta enviar, Ya se enviaron y Falta cobrar. Cada pedido muestra teléfono, WhatsApp, dirección y ubicación de Google Maps.
- **Conteo:** total de lomitos, panes, filetes y huevos, lo que falta entregar, dinero pagado y por cobrar. Los precios y lo que lleva cada lomito se cambian ahí mismo.
- **Cuentas:** cada gasto con cantidad y monto. Los suma y los resta de lo cobrado para saber cuánto queda.
- **Archivo:** ventas terminadas, con sus pedidos, gastos y lo que quedó. Solo se pueden ver.

## Colores

| Color | Significado |
|---|---|
| Verde | Pagado |
| Naranja | Por cobrar o falta un dato |
| Arena | Pendiente |
| Amarillo | En progreso |
| Azul | Entregado |

## Archivos

- `public/index.html`: la página (HTML, CSS y JavaScript, sin compilar nada).
- `public/nube.js`: conecta la página con la API, pide el PIN y maneja el respaldo.
- `public/lomito.svg`: dibujo del encabezado.
- `public/vista.jpg`: imagen que aparece al compartir el enlace.
- `src/index.js`: API en Cloudflare Workers.
- `src/mapa.js`: saca la ubicación de los links de Google Maps.
- `wrangler.jsonc`: configuración de Cloudflare, con la base de datos D1.

## Publicar en Cloudflare

1. En Cloudflare, entrar a **Workers & Pages**, elegir **Create application** y luego **Import a repository**.
2. Elegir este repositorio, dejar el nombre `kjaras-sarita` y hacer deploy. Usa la base de datos D1 indicada en `wrangler.jsonc` (en otra cuenta hay que cambiar el `database_id`). Las tablas se crean solas.
3. En la consola de la base de datos D1, poner el PIN del equipo (de 4 a 8 números) en lugar de `0000`:

   ```sql
   INSERT INTO ajustes (nombre, valor) VALUES ('pin', '0000')
   ON CONFLICT (nombre) DO UPDATE SET valor = excluded.valor;
   ```

   Lo mismo sirve para cambiarlo después. Si la tabla no existe todavía, abrir la página una vez para que se cree.
4. Abrir el enlace `workers.dev` y entrar con el PIN. Si hay una copia de pedidos, cargarla en **Conteo > Respaldo**.

Cada cambio en `main` se publica solo.

## Cómo funciona

- Los cambios aparecen en los demás celulares en unos 4 segundos.
- Cada cambio guarda solo el campo que se tocó, así dos personas pueden trabajar en el mismo pedido.
- Después de 10 PIN equivocados, esa conexión se bloquea 15 minutos.

## Datos de cada venta

Cada venta guarda sus datos aparte en la tabla `docs`. Los lomitos están en rutas que empiezan con `lomitos/`. Las kjaras quedaron en `pedidos/`, `gastos/` y `config/`, y la API ya no deja escribir ahí.

## Probar en la computadora

```
npm install
npm run dev
```

Los pedidos, nombres, teléfonos y el PIN no van en este repositorio.
