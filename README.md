# FZ Electrica · Presupuestos

Aplicación en React para armar presupuestos eléctricos y exportarlos a PDF A4.

```bash
npm install
npm run dev     # desarrollo
npm test        # cálculos
npm run build   # compila index.html y assets/ en la raíz (súbelos con el commit)
```

El código está en `web/`. GitHub Pages publica la raíz de `main`.

Los presupuestos, borradores y catálogo se guardan en el navegador. Usa **Guardados → Exportar respaldo** para tener una copia.

La retención de boleta de honorarios se elige según el año de la fecha del presupuesto (`web/src/lib/calc.js`).
