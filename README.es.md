![LLM Pareto Frontier](docs/banner.svg)

# LLM Pareto Frontier

🌐 [简体中文](README.zh-CN.md) · [English](README.md) · **Español** · [Português](README.pt.md) · [Français](README.fr.md) · [日本語](README.ja.md) · [Русский](README.ru.md)

[🚀 Demo en línea](https://huahua-technophile.github.io/llm-pareto-frontier/?lang=es) · [Modelos globales](https://huahua-technophile.github.io/llm-pareto-frontier/global.html?lang=es) · [⬇ HTML sin conexión](https://huahua-technophile.github.io/llm-pareto-frontier/llm-pareto-frontier.html) · [Fuentes](https://huahua-technophile.github.io/llm-pareto-frontier/?lang=es#sources)

¿Qué modelo y esfuerzo de razonamiento se ajustan a su carga de trabajo y presupuesto? Esta comparación interactiva de modelos de IA traza las puntuaciones de referencia de LLM frente al costo por tarea. Compare la configuración de GPT en un gráfico y los modelos internacionales en otro. El sitio web y el archivo sin conexión admiten siete idiomas.

![GPT · 简体中文](docs/preview.png)

Instantánea del 15 de diciembre de 2026. Ninguna configuración califica para la frontera formal. Tanto el GPT como las páginas globales comienzan con el punto de referencia compuesto y el costo relativo. Cada página muestra un gráfico. Inicialmente, el filtro de múltiples fuentes solo conserva las configuraciones de GPT en esta instantánea. Utilice la opción de fuente única de la página global para ver otros proveedores. La página sin conexión se ejecuta localmente en un navegador moderno.

## ✨ Nuevo en v1.1

[Artificial Analysis](https://huahua-technophile.github.io/llm-pareto-frontier/?lang=es#aa) · [50 reseñas de fuentes](https://huahua-technophile.github.io/llm-pareto-frontier/?lang=es#sources)

La aplicación incluye 380 observaciones en 19 conjuntos de tareas, 25 resultados en cuarentena y una comparación separada de 12 configuraciones de Artificial Analysis publicadas. De 111 configuraciones ordinarias, 56 tienen coordenadas exploratorias. De forma predeterminada, 20 califican para la vista de fuentes múltiples. Desmarque el filtro de múltiples fuentes para inspeccionar el resto. Los resultados de una única fuente pueden exagerar el valor aparente cuando faltan otras tareas.

## 🎯 Cómo elegir un modelo

1. Selecciona Radar 4 con un presupuesto 1×. La referencia es GPT-6.2 Sol medium en esas cuatro tareas. Cambie a VB v4 para inspeccionar el rendimiento de la codificación con respecto a su propia referencia.
2. En la barra de herramientas superior seleccione Codificación. Esto requiere un 70% de codificación y un 30% de trabajo de agente. Un modelo con únicamente evidencia de codificación cubre el 70% de la solicitud. Cualquier puntuación basada en ese subconjunto es exploratoria.
3. Elija Índice compuesto en cualquiera de los gráficos para obtener evidencia entre conjuntos. Para el ajuste preestablecido 70/30, Sol y Terra tienen evidencia de agente y de ingeniería de software. La combinación de costos puede seguir la capacidad o utilizar insumos independientes. Deshabilite una fuente para restablecer la calibración. Despeja un eje para suspenderlo. Los filtros de modelo ordinarios afectan únicamente al conjunto de candidatos.
4. Verifique el recuento de tareas, las participaciones efectivas y las pruebas faltantes antes de aceptar un resultado presupuestario. Guarde sus pesos o use la configuración Compartir para reproducir la vista con la misma instantánea.

## 📊 Lo que miden los ejes

Los puntos de referencia únicos conservan sus puntuaciones nativas de 0 a 100. Para comparaciones entre evaluadores elegibles, asignamos puntuaciones a percentiles de rango medio en un conjunto de configuración compartido. Dentro de cada dominio, las ponderaciones del evaluador y del punto de referencia determinan la puntuación del dominio. El índice de capacidad es la media ponderada de las puntuaciones de los dominios. No puede predecir una tasa de éxito.

Para cada conjunto de tareas, "R = media de USD por tarea / media de referencia de USD por tarea". Combinamos razones positivas como `exp(Σ w ln R / Σ w)`. Las suites que carecen de la referencia mantienen su propia escala en USD. El costo por éxito requiere recuentos de éxito reales e incluye intentos fallidos dentro del alcance informado. No se asume ninguna conversión de dólares entre suites.

Un punto domina a otro si cuesta lo mismo o menos y obtiene una puntuación igual o superior, con al menos una mejora estricta. Se conservan los empates exactos. Tras normalizar el logaritmo del coste y la puntuación al intervalo [0, 1], el punto de codo es el que más sobresale por encima de la recta que une los extremos. Cambiar los extremos o los pesos puede cambiar el resultado.

La admisión formal requiere una cobertura completa seleccionada, mediciones verificadas, como máximo un 25% de ponderación de capacidad por evaluador, como máximo un 10% por banco de preguntas y dos fuentes de costos independientes, entre otros criterios de calidad. Lea la auditoría de sensibilidad para exclusiones de fuentes, concentración, opciones de presupuesto y comparaciones de clasificación. [METHOD.md](METHOD.md) · [audit.json](docs/audit.json)

## 📚 Datos y límites

- Las tareas visuales y de codificación cubren la calidad del código VulcanBench Frontier v4 y la ronda de cuatro tareas de Codex Radar. La comparación combinada actual utiliza 10 configuraciones comunes en cinco tableros independientes. Cada tarea mantiene su propio entorno de ejecución. Los cargos de subagente desconocidos limitan a ultra a una pequeña comparación separada. [core](data/core.md)
- La evidencia global cubre siete suites LiveBench y Terminal-Bench 4.1. Ambos carecen de la referencia media. ByteDance carece de datos coincidentes sobre costos y calidad en esta versión. [global](data/global.md)
- Bug Hunt Bench, Agents' Last Exam y AI BENCHY agregan evidencia de codificación, agentes y tareas mixtas. Vals AI aporta seis vistas de tareas independientes de un editor. [bughunt](data/bughunt.md) · [ale](data/ale.md) · [reason](data/reason.md) · [vals](data/vals.md)
- Los permisos de fuente explican la comparación separada del Índice de Inteligencia de Artificial Analysis v5.0.2. La referencia pública AA no ingresa pesos de dominio personalizados. Compare cuatro combinaciones de ejes en ocho etiquetas de esfuerzo de modelo coincidentes en el panel de sensibilidad. [DATA.md](DATA.md)

## 🛠 Reproducir v1.2.0

Utilice Node.js 24 y pnpm 10.30.3 al finalizar esta versión. La compilación lee datos registrados y no tiene dependencias de tiempo de ejecución.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm build
pnpm report
```

Abra `dist/llm-pareto-frontier.html` directamente. El sitio crea páginas GPT y HTML globales separadas. El único archivo sin conexión utiliza navegación hash local. Las pruebas incluyen un recálculo independiente de calibración, pesos, costos, dominancia y opciones de presupuesto. El informe escribe `docs/audit.json`. Para un nuevo corte de datos, siga los pasos de recopilación y revisión usando Python 3.10 o posterior. Las fuentes en vivo pueden cambiar después de la publicación. [CONTRIBUTING.md](CONTRIBUTING.md)

[Contribuir](CONTRIBUTING.md) · [Licencia de software del MIT](LICENSE) · [Notas de la versión](CHANGELOG.md)
