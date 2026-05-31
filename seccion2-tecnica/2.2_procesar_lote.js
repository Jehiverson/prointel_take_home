async function procesarLote(items, procesarItem) {
    const exitos = [];
    const fallos = [];

    for (let i = 0; i < items.length; i += 5) {
        const lote = items.slice(i, i + 5);

        const resultados = await Promise.all(
            lote.map(async (item) => {
                try {
                    const res = await procesarItem(item);
                    return { ok: true, data: res };
                } catch (err) {
                    console.error(`Error en item ${item.id}:`, err.message);
                    return { ok: false, item, error: err.message };
                }
            })
        );

        for (const r of resultados) {
            if (r.ok) exitos.push(r.data);
            else fallos.push(r);
        }
    }

    return { exitos, fallos };
}

async function main() {
    const items = [];
    for (let i = 1; i <= 13; i++) {
        items.push({ id: i, valor: (i - 1) * 10 });
    }

    async function procesarItem(item) {
        await new Promise((res) => setTimeout(res, 50));
        if (item.id % 4 === 0) {
            throw new Error(`Fallo simulado para item ${item.id}`);
        }
        return { procesado: item.id, resultado: item.valor * 2 };
    }

    const resultado = await procesarLote(items, procesarItem);

    console.log("exitos:", resultado.exitos.length, resultado.exitos);
    console.log("fallos:", resultado.fallos.length, resultado.fallos);
}

main();

