# Edad de escarpes por difusión

Herramienta web para estimar la edad morfológica de un escarpe de falla o de terraza a partir de su perfil topográfico. Pegas el perfil (o varios perfiles del mismo escarpe), la página ajusta el modelo de difusión lineal y da el coeficiente de degradación κt con su incertidumbre, y lo convierte en edad con una difusividad κ publicada o propia.

Página: https://henryconteron.github.io/escarpes-difusion/

## Qué hace

- Ajuste del perfil completo con la solución analítica de la difusión para un escarpe con cara inicial vertical (Hanks et al., 1984) o inclinada al ángulo de reposo (solución exacta por convolución), con pendiente lejana y, si hace falta, pendientes distintas arriba y abajo.
- Incertidumbre de κt por verosimilitud perfilada, con corrección por puntos correlacionados (longitud de correlación), incertidumbre del ángulo inicial y ajuste conjunto de varios perfiles con un κt común (y aviso si no son coherentes).
- Escarpes compuestos de dos eventos, con la parte del desplazamiento de cada uno fijada por el usuario.
- Corrección del suavizado de un DEM (Δ²/24 o Δ²/8).
- Edad por Monte Carlo con κ como rango (lognormal) o media ± desviación; valores de referencia de Hanks et al. (1984), Avouac (1993) y Avouac y Peltzer (1993).
- Método de pendiente y desplazamiento (Bucknam y Anderson, 1979; Hanks et al., 1984), con las curvas de la figura 11 de Hanks et al.
- Modelo directo para ver cómo se degrada un escarpe, con comparación con difusión no lineal (Andrews y Bucknam, 1987).
- Lee CSV, TSV, punto y coma o espacios; distancia y elevación, x-y-z o longitud-latitud-elevación (se proyectan). Exporta la figura en PNG o SVG, los resultados y el perfil modelado en CSV, y un enlace con los datos.

La pestaña **Metodología** tiene las ecuaciones, los supuestos, la verificación y las referencias con DOI.

## Un punto importante sobre κ

La ecuación 21 de Hanks et al. (1984), con la que calibraron κ = 1.1 m²/ka en la línea de costa Bonneville, pone el semiancho de la cara en a/α; la solución exacta lo pone en a/(α − β). Las dos tienen la misma forma, así que el κt = 16 m² de Hanks equivale a 23.0 m² con la fórmula exacta. Con la edad calibrada de la línea Bonneville (~18 ka) eso da κ ≈ 1.3 m²/ka, que es el valor por defecto. Es una conversión hecha aquí, no un valor publicado, y la página lo dice.

## Verificación

```
node tests/pruebas.js            # 277 pruebas, ~45 s
node tests/pruebas.js --rapido   # sin la prueba de cobertura
```

Incluye: erf contra Python; la solución analítica contra un integrador numérico independiente; la equivalencia con la ecuación 21 de Hanks; recuperación de parámetros en perfiles sintéticos (uno y dos eventos, varios perfiles, quiebre de pendiente, DEM); cobertura de los intervalos de confianza con ruido blanco y correlacionado; conversiones de los valores publicados; lectura de archivos. Necesita Node 18 o más nuevo.

No se pudo validar con perfiles reales medidos de escarpes de edad conocida: ver la sección 11 de la metodología.

## Archivos

```
index.html            página
js/difusion.js        soluciones analíticas, pendiente máxima, integrador numérico, sesgo del DEM
js/ajuste.js          ajuste, incertidumbre, varios perfiles, dos eventos, edades
js/perfil.js          lectura de perfiles
js/kappa.js           valores de κ con sus fuentes
js/ejemplos.js        perfiles sintéticos de ejemplo
js/graficos.js        gráficos SVG y exportación
js/app.js             interfaz
js/trabajador.js      cálculo en segundo plano (Web Worker)
js/metodologia.js     pestaña de metodología
vendor/katex/         KaTeX para las ecuaciones (MIT)
vendor/nucleo/        geo-nucleo, funciones comunes con mis otras herramientas (MIT; no se edita aquí)
tests/                pruebas
```

## Licencia

Código bajo licencia [MIT](LICENSE). KaTeX bajo su propia licencia MIT (`vendor/katex/LICENSE`). Los ejemplos son sintéticos, generados por la propia herramienta.

## Límites

Difusión lineal en un perfil 2D perpendicular al escarpe, material homogéneo, sin erosión ni depósito en la base y κ constante. La edad absoluta depende por completo de κ, que cambia con el clima, el material y la altura del escarpe; casi todas las calibraciones son de zonas áridas. En climas húmedos conviene usar κt como medida relativa o calibrar κ con un escarpe o una terraza datada de la misma zona.

## Ver también

- [Calculadora paleosísmica](https://henryconteron.github.io/calculadora-paleosismica/)
- [Escenario sísmico](https://henryconteron.github.io/escenario-sismico/)

## Citar y cambios

Los datos para citar están en [CITATION.cff](CITATION.cff) (GitHub los muestra en «Cite this repository») y los cambios, en [CHANGELOG.md](CHANGELOG.md). Cada cambio corre las pruebas de cálculo y `node tests/pagina.mjs`, que abre la página en Chrome y recorre todas las pestañas (necesita Node 22, sin instalar nada más).
