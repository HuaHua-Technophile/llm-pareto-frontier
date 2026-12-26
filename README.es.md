![LLM Pareto Frontier](https://cdn.jsdelivr.net/gh/HuaHua-Technophile/llm-pareto-frontier@main/docs/banner.svg)

<h1 align="center"><a name="llm-pareto-frontier"></a>📈 LLM Pareto Frontier</h1>

<div align="center">
  <a href="#guide-2"><img alt="LLM" src="https://img.shields.io/badge/LLM-6252ac?style=flat-square"></a>
  <a href="#guide-3"><img alt="Pareto" src="https://img.shields.io/badge/Pareto-087c90?style=flat-square"></a>
  <a href="#guide-5"><img alt="HTML" src="https://img.shields.io/badge/HTML-7250bd?style=flat-square"></a>
</div>

<div align="center">

🌐 [简体中文](README.zh-CN.md) · [English](README.md) · **Español** · [Português](README.pt.md) · [Français](README.fr.md) · [日本語](README.ja.md) · [Русский](README.ru.md)

</div>

<div align="center">

[🚀 Demo en línea](https://pareto.hua31.com/es/?lang=es) · [Modelos globales](https://pareto.hua31.com/es/global.html?lang=es) · [⬇ HTML sin conexión](https://github.com/HuaHua-Technophile/llm-pareto-frontier/releases/download/v2.0.3/llm-pareto-frontier.html) · [Fuentes](https://pareto.hua31.com/es/?lang=es#sources)<br>**v2.0.3** · [HTML](https://github.com/HuaHua-Technophile/llm-pareto-frontier/releases/download/v2.0.3/llm-pareto-frontier.html) · [SHA-256](https://github.com/HuaHua-Technophile/llm-pareto-frontier/releases/download/v2.0.3/SHA256SUMS) · [GitHub Pages](https://huahua-technophile.github.io/llm-pareto-frontier/?lang=es)<br>[Modelos](https://pareto.hua31.com/es/models/) · [Proveedores](https://pareto.hua31.com/es/providers/) · [Pruebas](https://pareto.hua31.com/es/benchmarks/) · [Comparar](https://pareto.hua31.com/es/compare/) · [Metodología](https://pareto.hua31.com/es/methodology/) · [Informes](https://pareto.hua31.com/es/reports/)

</div>

<div align="center">

Busca modelos en la clasificación y selecciona varias configuraciones. En el móvil, usa dos dedos para ampliar el gráfico. El informe usa un presupuesto fijo de 1×. Los cambios de presupuesto solo afectan a tu análisis.

</div>

<div align="center">

¿Qué modelo y esfuerzo de razonamiento se ajustan a su carga de trabajo y presupuesto? Esta comparación interactiva de modelos de IA traza las puntuaciones de referencia de LLM frente al costo por tarea. Compare la configuración de GPT en un gráfico y los modelos internacionales en otro. El sitio web y el archivo sin conexión admiten siete idiomas.

</div>

<div align="center">

[![GPT · 简体中文](https://cdn.jsdelivr.net/gh/HuaHua-Technophile/llm-pareto-frontier@main/docs/preview.png)](https://cdn.jsdelivr.net/gh/HuaHua-Technophile/llm-pareto-frontier@main/docs/preview.png)

</div>

Instantánea del 15 de diciembre de 2026. Ninguna configuración califica para la frontera formal. Tanto el GPT como las páginas globales comienzan con el punto de referencia compuesto y el costo relativo. Cada página muestra un gráfico. Inicialmente, el filtro de múltiples fuentes solo conserva las configuraciones de GPT en esta instantánea. Utilice la opción de fuente única de la página global para ver otros proveedores. La página sin conexión se ejecuta localmente en un navegador moderno.

## ✨ Nuevo en v1.1

[Artificial Analysis](https://pareto.hua31.com/es/?lang=es#aa) · [50 reseñas de fuentes](https://pareto.hua31.com/es/?lang=es#sources)

La aplicación incluye 363 observaciones en 18 conjuntos de tareas, 25 resultados en cuarentena y una comparación separada de 12 configuraciones de Artificial Analysis publicadas. De 94 configuraciones ordinarias, 56 tienen coordenadas exploratorias. De forma predeterminada, 20 califican para la vista de fuentes múltiples. Desmarque el filtro de múltiples fuentes para inspeccionar el resto. Los resultados de una única fuente pueden exagerar el valor aparente cuando faltan otras tareas.

<a name="guide-2"></a>

## 🎯 Cómo elegir un modelo

1. Selecciona Radar 4 con un presupuesto 1×. La referencia es GPT-6.2 Sol medium en esas cuatro tareas. Cambie a VB v4 para inspeccionar el rendimiento de la codificación con respecto a su propia referencia.
2. En la barra de herramientas superior seleccione Codificación. Esto requiere un 70% de codificación y un 30% de trabajo de agente. Un modelo con únicamente evidencia de codificación cubre el 70% de la solicitud. Cualquier puntuación basada en ese subconjunto es exploratoria.
3. Elija Índice compuesto en cualquiera de los gráficos para obtener evidencia entre conjuntos. Para el ajuste preestablecido 70/30, Sol y Terra tienen evidencia de agente y de ingeniería de software. La combinación de costos puede seguir la capacidad o utilizar insumos independientes. Deshabilite una fuente para restablecer la calibración. Despeja un eje para suspenderlo. Los filtros de modelo ordinarios afectan únicamente al conjunto de candidatos.
4. Verifique el recuento de tareas, las participaciones efectivas y las pruebas faltantes antes de aceptar un resultado presupuestario. Guarde sus pesos o use la configuración Compartir para reproducir la vista con la misma instantánea.

<a name="guide-3"></a>

## 📊 Lo que miden los ejes

Los puntos de referencia únicos conservan sus puntuaciones nativas de 0 a 100. Para comparaciones entre evaluadores elegibles, asignamos puntuaciones a percentiles de rango medio en un conjunto de configuración compartido. Dentro de cada dominio, las ponderaciones del evaluador y del punto de referencia determinan la puntuación del dominio. El índice de capacidad es la media ponderada de las puntuaciones de los dominios. No puede predecir una tasa de éxito.

Para cada conjunto de tareas, "R = media de USD por tarea / media de referencia de USD por tarea". Combinamos razones positivas como `exp(Σ w ln R / Σ w)`. Las suites que carecen de la referencia mantienen su propia escala en USD. El costo por éxito requiere recuentos de éxito reales e incluye intentos fallidos dentro del alcance informado. No se asume ninguna conversión de dólares entre suites.

Un punto domina a otro si cuesta lo mismo o menos y obtiene una puntuación igual o superior, con al menos una mejora estricta. Se conservan los empates exactos. Tras normalizar el logaritmo del coste y la puntuación al intervalo [0, 1], el punto de codo es el que más sobresale por encima de la recta que une los extremos. Cambiar los extremos o los pesos puede cambiar el resultado.

La admisión formal requiere una cobertura completa seleccionada, mediciones verificadas, como máximo un 25% de ponderación de capacidad por evaluador, como máximo un 10% por banco de preguntas y dos fuentes de costos independientes, entre otros criterios de calidad. Lea la auditoría de sensibilidad para exclusiones de fuentes, concentración, opciones de presupuesto y comparaciones de clasificación. [METHOD.md](METHOD.md) · [audit.json](docs/audit.json)

## 📚 Datos y límites

- Las tareas visuales y de codificación cubren la calidad del código VulcanBench Frontier v4 y la ronda de cuatro tareas de Codex Radar. La comparación combinada actual utiliza 10 configuraciones comunes en cinco tableros independientes. Cada tarea mantiene su propio entorno de ejecución. Los cargos de subagente desconocidos limitan a ultra a una pequeña comparación separada. [core](data/core.md)
- [LiveBench 2.0 × 7](data/global.md) · USD
- Bug Hunt Bench, Agents' Last Exam y AI BENCHY agregan evidencia de codificación, agentes y tareas mixtas. Vals AI aporta seis vistas de tareas independientes de un editor. [bughunt](data/bughunt.md) · [ale](data/ale.md) · [reason](data/reason.md) · [vals](data/vals.md)
- Los permisos de fuente explican la comparación separada del Índice de Inteligencia de Artificial Analysis v5.0.2. La referencia pública AA no ingresa pesos de dominio personalizados. Compare cuatro combinaciones de ejes en ocho etiquetas de esfuerzo de modelo coincidentes en el panel de sensibilidad. [DATA.md](DATA.md)

<a name="guide-5"></a>

## 🛠 Reproducir v2.0.3

Usa Node.js 24 y pnpm 10.30.3. El HTML incluye los datos y la aplicación. El sitio, la versión sin conexión y los SVG exportados solo usan las fuentes instaladas en el dispositivo de visualización.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm check
pnpm report
pnpm build
```

Abra `dist/llm-pareto-frontier.html` directamente. El sitio crea páginas GPT y HTML globales separadas. El único archivo sin conexión utiliza navegación hash local. Las pruebas incluyen un recálculo independiente de calibración, pesos, costos, dominancia y opciones de presupuesto. El informe escribe `docs/audit.json`. Para un nuevo corte de datos, siga los pasos de recopilación y revisión usando Python 3.10 o posterior. Las fuentes en vivo pueden cambiar después de la publicación. [CONTRIBUTING.md](CONTRIBUTING.md)

[Contribuir](CONTRIBUTING.md) · [Licencia de software del MIT](LICENSE) · [Notas de la versión](CHANGELOG.md)
