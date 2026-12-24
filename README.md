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

- `index.html`: toda la página (HTML, CSS y JavaScript, sin compilar nada).
- `kjaras.jpg`: foto del encabezado.

## Dónde funciona

La lista compartida usa la base de datos de los artifacts de Claude (`claude.use("db")`), así que la página funciona completa solo desde su enlace en Claude. Abierta desde GitHub Pages o desde el archivo se ve el diseño, pero no carga ni guarda pedidos. Para usarla en otro lugar hay que conectarla a otra base de datos.

Este repositorio no contiene pedidos, nombres ni teléfonos de clientes.
