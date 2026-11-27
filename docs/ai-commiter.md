# ai-commiter

## Propósito
El archivo `ai-commiter` es un script de Bash que genera automáticamente mensajes de commit utilizando un modelo de lenguaje de inteligencia artificial. Este script se utiliza en el contexto de un repositorio Git para sugerir mensajes de commit basados en los cambios realizados.

## Funciones / Clases / Flujo principal
### Variables
- `MODEL`: El nombre del modelo de lenguaje a utilizar. Por defecto es `qwen2.5-coder:7b`.
- `OLLAMA_URL`: La URL del servidor de Ollama que proporciona el servicio de generación de texto.
- `MAX_TOTAL`: El límite total de caracteres del contexto. Por defecto es `12000`.
- `MAX_PER_NEW`: El límite por cada archivo nuevo sin trackear. Por defecto es `2500`.

### Flujo Principal
1. **Determinar los cambios**: El script verifica si hay cambios staged (archivos listados en el índice de Git) y los almacena en la variable `DIFF`. Si no hay cambios staged, se consideran los cambios sin stagear y los archivos nuevos sin trackear.
2. **Generar el mensaje de commit**: Si hay cambios, el script genera un mensaje de commit utilizando el modelo de lenguaje de inteligencia artificial Ollama. El mensaje de commit sigue el formato de Conventional Commits.
3. **Procesar la respuesta**: El script procesa la respuesta de Ollama y extrae el mensaje de commit. Si no se obtiene una respuesta válida, el script termina con un error.

## Uso / Ejemplos
Para ejecutar el script, simplemente lo ejecutas en el terminal:
```bash
./ai-commiter
```

## Notas y edge cases
- **Dependencias**: El script requiere que esté instalado `git`, `jq` y que el servidor de Ollama esté disponible en la URL especificada.
- **Variables de entorno**: No se requieren variables de entorno específicas.
- **Limitaciones**: El script tiene un límite de caracteres para el contexto y por cada archivo nuevo sin trackear. Si los cambios superan estos límites, se truncan.
- **Edge Cases**: Si no hay cambios ni archivos nuevos, el script termina con un error. Si Ollama no devuelve una respuesta válida, el script también termina con un error.
