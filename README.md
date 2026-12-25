# Kjaras Sarita

Página para llevar los pedidos de la venta de kjaras del sábado 26 de diciembre. Está pensada para que varias personas la usen al mismo tiempo desde el celular.

## Qué hace

- **Pedidos:** lista por nombre, hora, cantidad y tipo (Simple o Doble), con pago y entrega. Se ordena por hora. Se divide en Por entregar, Entregados y Por cobrar. Un pedido pasa a Entregados cuando lo recogen o se envía, esté pagado o no. Cada parte separa los pedidos para recoger de los que son para delivery.
- **Delivery:** teléfono, dirección, botón de WhatsApp y estado (En progreso, Entregado, Entregado sin pago).
- **Conteo:** total de platos, chuletas y chorizos, lo que falta entregar, dinero pagado y por cobrar. Los precios y lo que lleva cada plato se cambian ahí mismo.
- **Cuentas:** cada gasto con cantidad y monto. Los suma y los resta de lo cobrado para saber cuánto queda.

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
- `public/kjaras.jpg`: foto del encabezado.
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

## Probar en la computadora

```
npm install
npm run dev
```

Los pedidos, nombres, teléfonos y el PIN no van en este repositorio.
