# Merger

## Propósito
El archivo `merger` es un script de Bash que automatiza el proceso de fusionar una rama de origen (`SOURCE`) en una rama de destino (`TARGET`). Además, actualiza la versión del proyecto en un archivo específico y realiza un commit aparte para este cambio.

## Funciones / Clases / Flujo principal
El script no contiene funciones específicas o clases. Su flujo principal se compone de los siguientes pasos:

1. **Configuración de variables:**
   - `TARGET`: Rama de destino, por defecto `master`.
   - `SOURCE`: Rama de origen, por defecto `develop`.

2. **Fusión de ramas:**
   - Se cambia al contexto de la rama `TARGET`.
   - Se fusiona la rama `SOURCE` en `TARGET` sin unión rápida (`--no-ff`).
   - Se crea un mensaje de commit descriptivo.

3. **Actualización de versión:**
   - Se lee la versión actual desde un archivo específico (`src/environments/version.ts`).
   - Se incrementa la versión según el tipo de rama fusionada (`hotfix`, `feat`, `feature`, `develop`).
   - Se actualiza el archivo con la nueva versión.
   - Se realiza un commit aparte para la actualización de la versión.

## Uso / Ejemplos
Para ejecutar el script, use el siguiente comando en la terminal:

```bash
./merger [TARGET] [SOURCE]
```

- `TARGET`: Rama de destino (opcional, por defecto `master`).
- `SOURCE`: Rama de origen (opcional, por defecto `develop`).

Ejemplos:

```bash
./merger
```

Fusiona la rama `develop` en `master` y actualiza la versión.

```bash
./merger feature/new-feature
```

Fusiona la rama `feature/new-feature` en `master` y actualiza la versión.

## Notas y edge cases
- El script requiere que esté instalado y configurado `git`.
- El archivo de versión (`src/environments/version.ts`) debe seguir un formato específico (`version = 'x.y.z'`).
- El script no maneja errores en la fusión de ramas, por lo que es recomendable ejecutarlo en un entorno controlado.
- Las ramas `hotfix`, `feat`, `feature`, y `develop` son reconocidas para determinar el incremento de versión. Otros tipos de ramas no causarán un incremento de versión.
