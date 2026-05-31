WITH pedidosFiltrados AS (
    SELECT
        p.IdPedido,
        p.IdCliente,
        p.Total
    FROM Pedidos p
    WHERE p.Estado = 'PAGADO'
      AND p.Fecha >= DATEADD(DAY, -90, GETDATE())
),
resumenCliente AS (
    SELECT
        pf.IdCliente,
        SUM(pf.Total) AS TotalFacturado,
        COUNT(pf.IdPedido) AS CantidadPedidos
    FROM PedidosFiltrados pf
    GROUP BY pf.IdCliente
),
ventaProductoCliente AS (
    SELECT
        p.IdCliente,
        dp.IdProducto,
        pr.Nombre AS NombreProducto,
        SUM(dp.Cantidad * dp.PrecioUnitario) AS TotalProducto,
        ROW_NUMBER() OVER (
            PARTITION BY p.IdCliente
            ORDER BY SUM(dp.Cantidad * dp.PrecioUnitario) DESC
        ) AS rn
    FROM PedidosFiltrados pf
    JOIN Pedidos          p  ON  p.IdPedido  = pf.IdPedido
    JOIN DetallePedido    dp ON dp.IdPedido  = p.IdPedido
    JOIN Productos        pr ON pr.IdProducto = dp.IdProducto
    GROUP BY p.IdCliente, dp.IdProducto, pr.Nombre
),
topProducto AS (
    SELECT IdCliente, NombreProducto
    FROM VentaProductoCliente
    WHERE rn = 1
)

SELECT TOP 10
    c.Nombre AS Cliente,
    rc.TotalFacturado,
    rc.CantidadPedidos,
    tp.NombreProducto AS ProductoMasVendido
FROM ResumenCliente rc
JOIN Clientes   c  ON  c.IdCliente = rc.IdCliente
JOIN TopProducto tp ON tp.IdCliente = rc.IdCliente
WHERE c.Activo = 1
ORDER BY rc.TotalFacturado DESC;

