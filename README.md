# Formateador de tratamientos para historia clínica

Utilidad web estática para transformar tratamientos copiados desde la aplicación hospitalaria en una línea horizontal, en minúsculas y lista para pegar en la historia clínica.

## Qué hace

- Elimina prefijos administrativos tipo `(C)`, `(D)`, `(A)` o `C)`.
- Convierte el texto a minúsculas.
- Mantiene la pauta entre paréntesis.
- Separa cada fármaco con punto y coma.
- Corrige comas accidentales antes de guion, por ejemplo `1,-0-0-0` → `1-0-0-0`.
- Conserva decimales válidos como `0,5`.
- Tiene botón de copiar y ejemplo de prueba.

## Ejemplo

Entrada:

```txt
(C) ADIRO 100 MG... (0-1-0-0)
(C) BISOPROLOL 5... (1-0-0-0)
(C) EZETIMIBA 10... (1-0-0-0)
```

Salida:

```txt
adiro 100 mg... (0-1-0-0); bisoprolol 5... (1-0-0-0); ezetimiba 10... (1-0-0-0)
```

## Uso local

Abre `index.html` directamente en el navegador.

## Publicación en GitHub Pages

1. Crea un repositorio nuevo, por ejemplo `tratamiento-hc-formatter`.
2. Sube estos archivos a la rama principal.
3. En GitHub, ve a `Settings` → `Pages`.
4. Selecciona `Deploy from a branch`.
5. Rama: `main`, carpeta: `/root`.
6. Guarda los cambios.

## Nota clínica

La herramienta no interpreta, valida ni recomienda tratamientos. Solo transforma texto para facilitar el pegado en la historia clínica.
