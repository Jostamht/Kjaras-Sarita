# Kjaras Sarita

Página para llevar los pedidos de la venta de kjaras del sábado 26 de diciembre. Está pensada para que varias personas la usen al mismo tiempo desde el celular.

## Qué hace

- **Pedidos:** lista por nombre, cantidad y tipo (Simple o Doble), con pago y entrega. Se divide en Abiertos, Por cobrar, Por entregar y Cerrados. Un pedido se cierra cuando está pagado y entregado.
- **Delivery:** teléfono, dirección, botón de WhatsApp y estado (Pendiente, En progreso, Enviado).
- **Conteo:** total de platos, chuletas y chorizos, dinero pagado y por cobrar. Los precios y lo que lleva cada plato se cambian ahí mismo.

## Colores

| Color | Significado |
|---|---|
| Verde | Pagado |
| Naranja | Por cobrar o falta un dato |
| Arena | Pendiente |
| Amarillo | En progreso |
| Azul | Entregado o enviado |

## Archivos

- `public/index.html`: la página (HTML, CSS y JavaScript, sin compilar nada).
- `public/nube.js`: conecta la página con la API, pide el PIN y maneja el respaldo.
- `public/kjaras.jpg`: foto del encabezado.
- `src/index.js`: API en Cloudflare Workers.
- `wrangler.jsonc`: configuración de Cloudflare, con la base de datos D1.

## Publicar en Cloudflare

1. En Cloudflare, entrar a **Workers & Pages**, elegir **Create application** y luego **Import a repository**.
2. Elegir este repositorio, dejar el nombre `kjaras-sarita` y hacer deploy. Usa la base de datos D1 indicada en `wrangler.jsonc` (en otra cuenta hay que cambiar el `database_id`). Las tablas se crean solas.
3. Abrir el enlace `workers.dev` apenas termine: la primera persona que entra crea el PIN del equipo (de 4 a 8 números).
4. Si hay una copia de pedidos, cargarla en **Conteo > Respaldo**.

Para cambiar el PIN, ejecutar esto en la consola de la base de datos D1 y volver a abrir la página:

```sql
DELETE FROM ajustes WHERE nombre = 'pin';
```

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
