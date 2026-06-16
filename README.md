# TratamientoFormatter

Utilidad web estática para transformar tratamientos pegados desde el sistema hospitalario en texto limpio para historia clínica o informe de alta.

## Funciones

- Pegar tratamiento en formato hospitalario.
- Subir imagen/captura para OCR con Tesseract.js.
- Formato historia clínica en una línea horizontal.
- Formato informe de alta comprensible para paciente.
- Limpieza de prefijos `(C)`, `(D)`, `(A)`, puntos suspensivos y saltos de línea.
- Diccionario editable para expandir nombres truncados frecuentes.

## Personalización

Las expansiones están en `script.js`, variable:

```js
const drugExpansions = [
  ['acido acetil', 'ácido acetilsalicílico 100 mg'],
  ['atorvastatin 4', 'atorvastatina 40 mg'],
];
```

Añade nuevas entradas con el comienzo truncado del sistema y el nombre completo deseado.

## Publicación

Subir `index.html`, `styles.css`, `script.js`, `README.md` y `sample.txt` a GitHub Pages.
