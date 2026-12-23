# FZ Electrica · Presupuestos

## 👉 [Abrir la página](https://iangonzalezgarciaa-blip.github.io/fz-electrica/)

https://iangonzalezgarciaa-blip.github.io/fz-electrica/

Arma presupuestos eléctricos y expórtalos en PDF A4. Funciona en computador y celular (en celular, usa las pestañas **Editar** y **Vista previa**).

## Instructivo de uso

### 1. Empezar
Pulsa **Nuevo**. Lo que escribas se guarda solo como borrador.

### 2. Agregar ítems
Elige **Material**, **Mano de obra** o **Descuento**, completa los datos y pulsa **Agregar**.

- **Link del producto:** queda en el PDF como "Ver producto" y se puede pulsar.
- **Observación del ítem:** aparece bajo la descripción.
- **Descuento:** en porcentaje o monto, sobre todo, materiales o mano de obra.
- **Guardar en catálogo:** guarda el producto para elegirlo después en **Desde el catálogo**.

En la lista puedes **Editar**, **Duplicar**, **Eliminar** (con **Deshacer**), mover con ↑ ↓ u **Ordenar por categoría**.

### 3. Boleta de honorarios
Con **Sumar retención a la mano de obra** activado, la retención se suma encima, así recibes el líquido que cobraste. Ejemplo 2026: cobras $100.000, el cliente paga $117.994.

La tasa se elige sola según la fecha: 2026 15,25% · 2027 16% · 2028 en adelante 17%.

### 4. Cliente y proyecto
En **Cliente** activa o desactiva RUT, teléfono, email y dirección. Con **+ Agregar dato** sumas otros. Lo vacío no se imprime.

### 5. Documento y observaciones
- **Fecha:** automática (hoy) o elegida por ti.
- **Mostrar la hora:** apagado por defecto.
- **Incluir portada**, **Vigencia (días)** y **N° presupuesto**.
- **Observaciones:** texto general al final del presupuesto.

### 6. Sacar el PDF
1. Revisa la vista previa.
2. Pulsa **Exportar PDF** (también lo guarda en **Guardados**).
3. En la ventana de impresión: destino **Guardar como PDF**, papel **A4**, escala **100%**.

### 7. Guardados y respaldo
- **Guardar** y **Guardados → Abrir** para retomar un presupuesto.
- **Usar como base** crea uno nuevo a partir de otro.
- Los datos quedan **solo en ese navegador**. Usa **Guardados → Exportar respaldo** de vez en cuando, y **Importar respaldo** para pasarlos a otro equipo.

## Autor
Ian González García, programador · iangonzalezgarciaa@gmail.com · [LinkedIn](https://www.linkedin.com/in/ian-ignacio-gonz%C3%A1lez-garcia-3857533a7/)

## Para modificar la página
El código está en `web/`. GitHub Pages publica la raíz de `main`.

```bash
npm install
npm run dev     # desarrollo
npm test        # cálculos
npm run build   # compila index.html y assets/ en la raíz (incluirlos en el commit)
```
