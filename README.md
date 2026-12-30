# Edad de escarpes por difusión

Español · [English](README.en.md)

Herramienta web para estimar la edad morfológica de un escarpe de falla o de terraza a partir de su perfil topográfico. Pegas el perfil (o varios perfiles del mismo escarpe), la página ajusta el modelo de difusión lineal y da el coeficiente de degradación κt con su incertidumbre, y lo convierte en edad con una difusividad κ publicada o propia.

Página: https://henryconteron.github.io/escarpes-difusion/

## Cómo se usa

La página abre con cinco fichas: el perfil, la pendiente, el clima, la edad y el tiempo. Eliges lo que tienes, respondes una pregunta y ves el corte de tu escarpe con la forma que da el modelo. Con un perfil, o solo con el salto y la pendiente más fuerte, ya sale un resultado.

«Más detalle» abre la misma sección completa con los mismos datos y «Menos detalle» vuelve a la ficha. Al inicio puedes poner el nombre de la falla y el sitio. El informe se arma con lo que haya: resultados, qué se supuso, qué no cuadra, qué falta y las referencias usadas, en PDF o texto.

Si no hay un κ publicado para un lugar como el tuyo, por ejemplo en el trópico húmedo, la herramienta no inventa años: deja κt para comparar escarpes de la misma zona. Hay un κ de clima húmedo de latitudes medias, muy abierto y con aviso, porque sale casi todo de laderas.

## Qué hace

- Ajuste del perfil completo con la solución analítica de la difusión para un escarpe con cara inicial vertical (Hanks et al., 1984) o inclinada al ángulo de reposo (solución exacta por convolución), con pendiente lejana y, si hace falta, pendientes distintas arriba y abajo.
- Incertidumbre de κt por verosimilitud perfilada, con corrección por puntos correlacionados (longitud de correlación), incertidumbre del ángulo inicial y ajuste conjunto de varios perfiles con un κt común (y aviso si no son coherentes).
- Escarpes compuestos de dos eventos, con la parte del desplazamiento de cada uno fijada por el usuario.
- Corrección del suavizado de un DEM (Δ²/24 o Δ²/8).
- Edad por Monte Carlo con κ como rango (lognormal) o media ± desviación; valores de referencia de Hanks et al. (1984), Avouac (1993), Avouac y Peltzer (1993), Nivière y Marquis (2000) y Camelbeeck et al. (2001), con aviso cuando el salto pasa de los que calibran el valor.
- Método de pendiente y desplazamiento (Bucknam y Anderson, 1979; Hanks et al., 1984), con las curvas de la figura 13 de Hanks et al.
- Modelo directo para ver cómo se degrada un escarpe, con comparación con difusión no lineal (Andrews y Bucknam, 1987).
- Lee CSV, TSV, punto y coma o espacios; distancia y elevación, x-y-z o longitud-latitud-elevación (se proyectan). Exporta la figura en PNG o SVG, los resultados y el perfil modelado en CSV, y un enlace con los datos.

La sección **Cómo se calcula** tiene las ecuaciones, los supuestos, la verificación y las referencias con DOI.

## Un punto importante sobre κ

La ecuación 21 de Hanks et al. (1984), con la que calibraron κ = 1.1 m²/ka en la línea de costa Bonneville, pone el semiancho de la cara en a/α. La solución exacta lo pone en a/(α − β). Para la misma pendiente central, con α = 0.6 y β = 0.1, el κt = 16 m² de Hanks equivale a 23.04 m² con esta fórmula. Suponiendo 18 ka se obtiene κ = 1.28 m²/ka. Es una conversión de la herramienta. El intervalo 0.64–1.92 se trata como el 95 % de una lognormal con mediana 1.109 m²/ka. Solo se calcula una edad cuando eliges κ.

## Verificación

```
node tests/pruebas.js            # 338 pruebas, duración según el equipo
node tests/pruebas.js --rapido   # sin la prueba de cobertura
```

Incluye: erf contra Python; la solución analítica contra un integrador numérico independiente; la equivalencia con la ecuación 21 de Hanks; recuperación de parámetros en perfiles sintéticos (uno y dos eventos, varios perfiles, quiebre de pendiente, DEM); cobertura de los intervalos de confianza con ruido blanco y correlacionado; conversiones de los valores publicados; lectura de archivos. Necesita Node 18 o más nuevo.

Con dos perfiles publicados de la línea de costa Bonneville (Hylland, 2007), el método de la pendiente da κ de 4.96 y 5.05 m²/ka contra los 4.5 ± 0.3 del informe. Con nueve perfiles reales de esa misma línea de costa en Tule Valley (lidar público de 1 m del USGS, `tests/bonneville.json`), el ajuste del perfil completo da κt = 20.3 m² (95 %: 15.5–26.8); la calibración de Hanks et al. (1984) equivale a 23.0. Detalles y límites en la sección 12 de «Cómo se calcula».

## Archivos

```
index.html            página
js/difusion.js        soluciones analíticas, pendiente máxima, integrador numérico, sesgo del DEM
js/ajuste.js          ajuste, incertidumbre, varios perfiles, dos eventos, edades
js/perfil.js          lectura de perfiles
js/kappa.js           valores de κ con sus fuentes
js/ejemplos.js        perfiles de ejemplo, sintéticos y reales
js/graficos.js        gráficos SVG y exportación
js/app.js             secciones completas
js/paisaje.js         corte del escarpe, con la solución del modelo
js/fichas.js          inicio y fichas
js/informe.js         informe
js/trabajador.js      cálculo en segundo plano (Web Worker)
js/metodologia.js     texto de «Cómo se calcula»
vendor/letras/        letras Fredoka y Nunito Sans
vendor/katex/         KaTeX para las ecuaciones (MIT)
vendor/nucleo/        geo-nucleo, funciones comunes con mis otras herramientas (MIT; no se edita aquí)
tests/                pruebas
```

## Licencia

Código bajo licencia [MIT](LICENSE). KaTeX bajo su propia licencia MIT (`vendor/katex/LICENSE`). Las letras Fredoka y Nunito Sans llevan licencia SIL OFL 1.1 (`vendor/letras/`). Los ejemplos son sintéticos, generados por la propia herramienta, salvo el de Bonneville, que sale del lidar 3DEP del USGS (dominio público).

## Límites

Difusión lineal en un perfil 2D perpendicular al escarpe, material homogéneo, sin erosión ni depósito en la base y κ constante. La edad absoluta depende por completo de κ, que cambia con el clima, el material y la altura del escarpe; casi todas las calibraciones son de zonas áridas y unas pocas, templadas. En clima tropical húmedo conviene usar κt como medida relativa o calibrar κ con un escarpe o una terraza datada de la misma zona.

## Ver también

- [Calculadora paleosísmica](https://henryconteron.github.io/calculadora-paleosismica/)
- [Escenario sísmico](https://henryconteron.github.io/escenario-sismico/)

## Sin conexión

Abre [la página](https://henryconteron.github.io/escarpes-difusion/) una vez con internet. Después abre también sin conexión, y el navegador ofrece instalarla («Agregar a pantalla de inicio» en el celular). Todos los cálculos se hacen en el equipo.

`sw.js` guarda la copia. La lista de archivos y la versión las escribe `node tests/version.cjs --poner`: córrelo después de cambiar cualquier archivo de la página. `node tests/sinconexion.cjs` comprueba que la copia está completa, que no mezcla versiones y que no toca las de otras páginas del mismo dominio.

## Citar y cambios

Los datos para citar están en [CITATION.cff](CITATION.cff) (GitHub los muestra en «Cite this repository») y los cambios, en [CHANGELOG.md](CHANGELOG.md). Cada cambio corre las pruebas de cálculo y `node tests/pagina.mjs`, que abre la página en Chrome y recorre todas las secciones, las fichas y el informe (necesita Node 22, sin instalar nada más). `node tests/version.cjs` comprueba que la página pide sus archivos con la huella de su contenido; después de cambiar un `.js` o el `.css` se actualiza con `node tests/version.cjs --poner`.

Para avisar de un error o proponer un cambio, mira [CONTRIBUTING.md](CONTRIBUTING.md).
