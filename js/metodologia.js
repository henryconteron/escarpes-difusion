/* Pestaña de metodología: ecuaciones (KaTeX), supuestos, verificación y referencias. */
/* global katex */
(function (root) {
  "use strict";
  function ec(tex) { return "<div class='ecuacion' data-tex='" + tex.replace(/'/g, "&#39;") + "'></div>"; }
  function i(tex) { return "<span data-texi='" + tex.replace(/'/g, "&#39;") + "'></span>"; }
  function doi(d) { return " <a href='https://doi.org/" + d + "'>doi:" + d + "</a>"; }

  var HTML = [
    "<h2>Metodología</h2>",
    "<p>La herramienta estima el <b>coeficiente de degradación</b> " + i("\\kappa t") + " (m²) de un escarpe a partir de su perfil topográfico, suponiendo que la ladera se degrada por transporte de material proporcional a la pendiente (difusión lineal), y lo convierte en edad dividiéndolo por una difusividad de masa " + i("\\kappa") + " (m²/ka) calibrada en otro lugar. Es el método de Nash (1980), Hanks et al. (1984) y Avouac (1993). Da una edad <b>morfológica</b>: tan buena como el supuesto de difusión y como el valor de κ.</p>",

    "<h3>1. Ecuación de difusión</h3>",
    "<p>Si el flujo de material ladera abajo es proporcional a la pendiente, " + i("q = -\\kappa\\,\\partial z/\\partial x") + ", la conservación de la masa da la ecuación de difusión (Culling, 1960; Hanks et al., 1984, ec. 5):</p>",
    ec("\\frac{\\partial z}{\\partial t} = \\kappa \\frac{\\partial^2 z}{\\partial x^2}"),
    "<p>La solución es la condición inicial convolucionada con una gaussiana de varianza " + i("2\\kappa t") + " (Avouac, 1993, la describe como un suavizado gaussiano). El tiempo y κ solo aparecen como el producto " + i("\\kappa t") + ": el perfil fija " + i("\\kappa t") + ", y la edad sale de " + i("t = \\kappa t / \\kappa") + ".</p>",

    "<h3>2. Condición inicial y solución</h3>",
    "<p>El escarpe nace con un desplazamiento vertical " + i("2a") + " sobre una superficie de pendiente lejana " + i("b") + ". Con " + i("u = x - x_0") + " (" + i("x_0") + " es el centro del escarpe) y " + i("z_0") + " la elevación de referencia:</p>",
    "<p><b>Cara vertical</b> (Hanks et al., 1984, ec. 6):</p>",
    ec("z(u,t) = z_0 + b\\,u + a\\,\\operatorname{erf}\\!\\left(\\frac{u}{2\\sqrt{\\kappa t}}\\right)"),
    "<p><b>Cara inclinada.</b> Un escarpe en aluvión no queda vertical: la cara libre se desmorona en pocos años hasta el ángulo de reposo, unos 30–35° (Wallace, 1977), y desde ahí actúa la difusión. Con la cara a pendiente " + i("c = \\tan\\alpha") + ", la rampa inicial sube " + i("2a") + " por encima del fondo en un semiancho</p>",
    ec("d = \\frac{|a|}{c - \\operatorname{sgn}(a)\\,b}"),
    "<p>y la solución exacta (integral de la gaussiana sobre la rampa) es</p>",
    ec("z(u,t) = z_0 + b\\,u + \\frac{a}{2d}\\Big[F(u+d) - F(u-d)\\Big], \\qquad F(u) = u\\,\\operatorname{erf}\\!\\left(\\frac{u}{s}\\right) + \\frac{s}{\\sqrt{\\pi}}\\,e^{-u^2/s^2}, \\qquad s = 2\\sqrt{\\kappa t}"),
    "<p>" + i("F") + " es la difusión de " + i("|u|") + ", así que con " + i("\\kappa t = 0") + " la fórmula devuelve la rampa, y con " + i("d \\to 0") + " la solución con " + i("\\operatorname{erf}") + ". Hace falta " + i("c > |b|") + ": la cara tiene que ser más empinada que el terreno.</p>",
    "<p><b>Pendiente en el punto medio.</b> Derivando en " + i("u = 0") + ":</p>",
    ec("\\tan\\theta_{\\max} = b + (c - b)\\,\\operatorname{erf}\\!\\left(\\frac{d}{2\\sqrt{\\kappa t}}\\right) \\quad\\xrightarrow{\\;c\\to\\infty\\;}\\quad b + \\frac{a}{\\sqrt{\\pi\\kappa t}}"),
    "<p>El límite es la ecuación 8 de Hanks et al. (1984).</p>",
    "<p><b>Diferencia con la ecuación 21 de Hanks et al. (1984).</b> Su versión con cara inclinada es " + i("\\tan\\theta \\approx (\\alpha-\\beta)\\,\\operatorname{erf}[a/(2\\alpha\\sqrt{\\kappa t})] + \\beta") + ": pone el semiancho de la cara en " + i("a/\\alpha") + " en lugar de " + i("a/(\\alpha-\\beta)") + " (su rampa empieza en " + i("\\alpha x") + " y deja escalones de " + i("\\beta a/\\alpha") + " en los bordes). Las dos fórmulas tienen exactamente la misma forma, así que la de Hanks con " + i("\\kappa t") + " es igual a la exacta con " + i("\\kappa t\\,[\\alpha/(\\alpha-\\beta)]^2") + ". Con los valores de su calibración de la línea Bonneville (" + i("\\alpha = 0.6") + ", " + i("\\beta = 0.1") + "), su " + i("\\kappa t = 16") + " m² corresponde a <b>23.0 m²</b> en esta herramienta. La opción convertida aplica esta equivalencia a la pendiente central. La opción histórica conserva la calibración publicada (sección 7). Las pruebas lo comprueban para 60 combinaciones.</p>",

    "<h3>3. Opciones del modelo</h3>",
    "<p><b>Pendientes lejanas distintas.</b> Si el terreno tiene otra pendiente arriba y abajo del escarpe (por ejemplo una plataforma de abrasión al pie de una línea de costa, o una terraza), se suma " + i("m\\,F(u)") + ": la pendiente queda " + i("b - m") + " a un lado y " + i("b + m") + " al otro, y el quiebre se difunde con el mismo " + i("\\kappa t") + ". Es un parámetro lineal más. El semiancho de la cara usa la pendiente media " + i("b") + ".</p>",
    "<p><b>Dos eventos.</b> En un escarpe compuesto, cada evento aporta su propia rampa con su propio " + i("\\kappa t") + " y, como la ecuación es lineal, los perfiles se suman: " + i("z = z_0 + b u + \\sum_k e(u; a_k, \\kappa t_k)") + ". La parte del desplazamiento de cada evento se fija de antemano (de una trinchera, de la altura de la cara joven o de un salto de pendiente): con un solo perfil no se pueden separar a la vez los dos desplazamientos y las dos edades. Es una aproximación: la rampa del evento nuevo se apoya sobre el perfil ya degradado, no sobre un perfil con su misma forma inicial.</p>",

    "<h3>4. Ajuste</h3>",
    "<p>Se minimiza la suma de cuadrados " + i("S = \\sum_i [z_i - z(x_i)]^2") + " (como Avouac, 1993, con todo el perfil, no solo con la pendiente máxima). Para " + i("\\kappa t") + ", " + i("x_0") + " y el semiancho " + i("d") + " fijos, el modelo es lineal en " + i("z_0") + ", " + i("b") + " y " + i("a") + " (y " + i("m") + "), que salen por mínimos cuadrados; como " + i("d") + " depende de " + i("a") + " y " + i("b") + ", se itera hasta que " + i("a") + " y " + i("b") + " cambian menos de una parte en 10⁷. " + i("x_0") + " se busca por sección áurea. " + i("\\kappa t") + " se recorre en una malla logarítmica de 70 valores y luego en una malla fina de 50 valores donde " + i("\\Delta\\chi^2 < 30") + ", y el mínimo se afina con sección áurea en " + i("\\log\\kappa t") + ". Si menos de cinco nodos entran en el umbral de 95 %, se vuelve a muestrear cerca del mínimo refinado para resolver intervalos estrechos. Así se obtiene la curva de desajuste " + i("S(\\kappa t)") + " con todos los demás parámetros reajustados en cada punto (verosimilitud perfilada).</p>",

    "<h3>5. Incertidumbre de κt</h3>",
    "<p>El ruido de los datos se estima con el residuo del mejor ajuste, " + i("\\hat\\sigma^2 = S_{\\min}/(N - p)") + ", con " + i("p = 5") + " parámetros (6 con quiebre). La curva de desajuste se escala como</p>",
    ec("\\Delta\\chi^2(\\kappa t) = \\frac{S(\\kappa t) - S_{\\min}}{\\hat\\sigma^2}\\cdot\\frac{N_{ef}}{N}, \\qquad N_{ef} = \\frac{L}{\\ell} + 1"),
    "<p>y los intervalos de 68 % y 95 % son donde " + i("\\Delta\\chi^2 \\le 1") + " y " + i("\\le 3.84") + " (razón de verosimilitud con un parámetro de interés; Wilks, 1938). " + i("L") + " es el largo del perfil y " + i("\\ell") + " la longitud de correlación del error: si los puntos están más juntos que " + i("\\ell") + " no son independientes y, sin esta corrección, el intervalo sale demasiado angosto. Por defecto " + i("\\ell") + " es el espaciado (perfil de campo) o el píxel (DEM).</p>",
    "<p>Para la edad se usa la distribución " + i("p(\\kappa t) \\propto e^{-\\Delta\\chi^2/2}") + " con previa uniforme en " + i("\\log\\kappa t") + ".</p>",
    "<p><b>Ángulo inicial.</b> El ángulo de la cara al nacer no se conoce bien y cambia " + i("\\kappa t") + ", sobre todo en escarpes jóvenes. Pelletier et al. (2006) incluyen esa incertidumbre en el ajuste del perfil completo. Aquí el ajuste se repite con el ángulo mínimo, central y máximo, y las tres distribuciones se mezclan con el mismo peso para un evento. Los intervalos de dos eventos se calculan con el ángulo central y el centro del escarpe fijo en el valor de un evento.</p>",
    "<p><b>Varios perfiles.</b> Avouac (1993) recomienda varios perfiles largos del mismo escarpe, porque los cárcavas y la erosión 3D desvían perfiles sueltos. Si todos tienen la misma edad, comparten " + i("\\kappa t") + " (cada uno con su " + i("a") + ", " + i("b") + ", " + i("x_0") + ") y sus " + i("\\Delta\\chi^2") + " se suman. El mínimo de la suma es un χ² de dispersión con " + i("n-1") + " grados de libertad: si es mucho mayor, los perfiles no son coherentes con una sola edad y la página lo avisa.</p>",

    "<h3>6. Perfiles extraídos de un DEM</h3>",
    "<p>Un DEM promedia la elevación dentro de cada píxel y el perfil se interpola entre píxeles. Ambas cosas suavizan el escarpe igual que la difusión. Como la solución es una convolución gaussiana de varianza " + i("2\\kappa t") + ", un suavizado adicional de varianza " + i("\\sigma^2") + " suma " + i("\\sigma^2/2") + " a " + i("\\kappa t") + ". El promedio de un píxel de lado " + i("\\Delta") + " tiene " + i("\\sigma^2 = \\Delta^2/12") + " y la interpolación lineal entre centros, " + i("\\Delta^2/6") + ":</p>",
    ec("\\kappa t_{DEM} \\approx \\frac{\\Delta^2}{24}\\ \\text{(solo píxel)}, \\qquad \\kappa t_{DEM} \\approx \\frac{\\Delta^2}{8}\\ \\text{(píxel e interpolación)}"),
    "<p>Es una aproximación (los núcleos no son gaussianos) que la página resta antes de calcular la edad. Con un DEM de 10 m son 4 a 12 m², tanto como todo el " + i("\\kappa t") + " de un escarpe holoceno: para escarpes de pocos metros hace falta LiDAR o un levantamiento de campo. El ejemplo «DEM de 5 m» lo muestra (κt verdadero 12 m², ajustado ≈ 14–15 m²). El DEM, además, puede venir de una grilla remuestreada cuyo suavizado real no se conoce.</p>",

    "<h3>7. De κt a edad: la difusividad κ</h3>",
    "<p>La edad es " + i("t = (\\kappa t - \\kappa t_{DEM})/\\kappa") + ". Se calcula por Monte Carlo (30 000 muestras): " + i("\\kappa t") + " sale de su distribución y κ de una lognormal cuyo intervalo de 95 % es el rango que pongas, o de una normal truncada en cero si das media y desviación. Cuando κt procede de un perfil se propagan las dos distribuciones. Con la pendiente se fija κt en la mediana y se propaga solo la incertidumbre de κ. El 95 % lognormal y la interpretación del ± de Hotan como desviación son supuestos de la herramienta.</p>",
    "<div class='tabla' tabindex='0' role='region' aria-label='Tabla, se desliza de lado'><table><thead><tr><th>Lugar</th><th class='num'>κ (m²/ka)</th><th>Cómo se obtuvo</th><th>Fuente</th></tr></thead><tbody>",
    "<tr><td>Línea de costa Bonneville, Utah</td><td class='num'>1.1</td><td>κt = 16 m² con su ec. 21 (α = 0.6, β = 0.1), edad 14–15 ka ¹⁴C; ±50 %</td><td>Hanks et al. (1984)</td></tr>",
    "<tr><td>La misma, coherente con esta herramienta</td><td class='num'>≈ 1.3</td><td>κt = 23.0 m² con la solución exacta (sección 2), edad supuesta de 18 ka y ±50 %. Se supone esa edad como aproximación. Miller et al. (2013) discuten fechas discordantes que apuntan a una inundación anterior a 18 ka calibrados. <b>Calculado aquí</b>, no publicado</td><td>—</td></tr>",
    "<tr><td>Escarpes holocenos, zonas áridas</td><td class='num'>1–6</td><td>recopilación</td><td>Avouac (1993)</td></tr>",
    "<tr><td>Hotan-Qira, Xinjiang</td><td class='num'>3.3 ± 1.4</td><td>τ = 33 ± 4 m², terraza de 10 ± 3 ka</td><td>Avouac y Peltzer (1993)</td></tr>",
    "<tr><td>Acantilados marinos de Santa Cruz y falla Raymond, California</td><td class='num'>11 y 16</td><td>formas de decenas de metros, ~10⁵ años</td><td>Hanks et al. (1984)</td></tr>",
    "<tr><td>Alto Rin, clima templado con vegetación continua</td><td class='num'>≈ 1.4</td><td>escarpe hecho por la gente, de edad conocida; el ±50 % lo pone esta herramienta</td><td>Nivière y Marquis (2000)</td></tr>",
    "<tr><td>Bajo Rin (Bélgica y Países Bajos)</td><td class='num'>2–10</td><td>estimación para escarpes de ~1 m</td><td>Camelbeeck et al. (2001)</td></tr>",
    "</tbody></table></div>",
    "<p><b>κ y el tamaño del escarpe.</b> El κ de Hanks et al. (1984) sale de saltos de 1 a 12 m. Hylland (2007, tabla 4) reúne otros de la misma línea de costa Bonneville: 1.8 ± 0.9 m²/ka con saltos de 4 ± 3 m, 1.9 ± 0.5 con 10 ± 4 m, 4.5 ± 0.3 con 16 ± 1 m, 4.7 con 23 m y 12.9 ± 1.7 con 29 ± 3 m. Si tu salto pasa de 12 m y usas el κ de Bonneville, la página avisa que la edad puede salir varias veces mayor que la real.</p>",
    "<p><b>Advertencias sobre κ.</b> κ no es una constante universal: depende del clima, la vegetación, el tamaño de grano y la cohesión. Pierce y Colman (1986) encontraron que el coeficiente de degradación crece hasta diez veces con la altura del escarpe y es 2 a 5 veces mayor en laderas que miran al sur que en las que miran al norte (hemisferio norte); Pelletier et al. (2006), con el ajuste del perfil completo, no vieron efecto de la orientación en la línea Bonneville. Andrews y Bucknam (1987) encontraron que κ depende de la pendiente del abanico (grano). El clima también cambia en el tiempo: un escarpe de 15 ka vivió una transición glacial-interglacial. Casi todas las calibraciones son de zonas áridas o semiáridas y unas pocas, templadas; en clima tropical húmedo y con vegetación densa, como la Amazonía o el piedemonte andino, los procesos dominantes (flujo superficial, deslizamientos, bioturbación) pueden no ser difusivos y κ puede ser mucho mayor. Allí la edad absoluta con un κ ajeno no es confiable: sirve para <b>comparar</b> escarpes de la misma zona (κt relativo) o, mejor, calibrar κ con un escarpe o una terraza datada en la misma unidad.</p>",

    "<h3>8. Método de pendiente y desplazamiento</h3>",
    "<p>La sección «La pendiente» usa solo el desplazamiento y la pendiente máxima: cada escarpe da un " + i("\\kappa t") + " invirtiendo la fórmula de la sección 2. Es el método gráfico de Bucknam y Anderson (1979) y de Hanks et al. (1984). Hanks y Andrews (1989) mostraron que la pendiente lejana tiene un efecto de primer orden y que hay que restarla, por eso el eje vertical es " + i("\\theta_{\\max} - \\theta_b") + ". Pelletier et al. (2006) encontraron que invertir la pendiente perfil por perfil sobreestima la edad de escarpes jóvenes y altos, y que el ajuste del perfil completo es el más exacto. Las curvas de Hanks et al. (1984, fig. 13) se calculan con su ecuación 21. Se muestran como diferencia de ángulos, no en las coordenadas de la figura original.</p>",

    "<h3>9. Difusión no lineal</h3>",
    "<p>Andrews y Bucknam (1987) mostraron que las líneas de costa de Bonneville y Lahontan se ajustan mejor con un transporte que crece más rápido que la pendiente, " + i("q = -k_0(1+5S^2)S") + ". Roering et al. (1999) propusieron " + i("q = -KS/[1-(S/S_c)^2]") + " para laderas. Con estas leyes la forma cambia (los escarpes altos se degradan más rápido) y κ de la difusión lineal no sirve. Pelletier et al. (2006), en cambio, encontraron que la difusión lineal basta hasta 20 m de altura en la línea Bonneville. La página integra la ley de Andrews y Bucknam con diferencias finitas (esquema conservativo explícito, paso " + i("\\Delta t \\le 0.4\\,\\Delta x^2/D_{\\max}") + ", con " + i("D = 1+15S^2") + ", la derivada del flujo respecto de la pendiente) con la geometría del ajuste lineal y compara el RMS. Es un diagnóstico de la forma, no una edad.</p>",

    "<h3>10. Las fichas, el corte y el informe</h3>",
    "<p>Las fichas y las secciones completas son dos vistas de los mismos datos, con el mismo orden, nombre y color. El corte de las fichas dibuja la solución de la sección 2 con los valores que pones; no es una ilustración a mano. Su escala vertical puede estar exagerada, y el informe dice cuánto.</p>",
    "<p>En la ficha «La pendiente», el efecto de un grado más o menos se calcula repitiendo la fórmula de la sección 8 con ese ángulo. La edad que sale de la pendiente solo incluye la incertidumbre de κ, no la de tus medidas. Los años se redondean a dos cifras.</p>",
    "<p>Si no hay un κ publicado para un lugar como el tuyo, la herramienta no da años: deja κt, que sirve para ordenar escarpes de la misma zona y el mismo material.</p>",
    "<p>El informe separa los resultados, lo que se supuso, lo que no cuadra y lo que falta, y cita solo los trabajos usados. «El tiempo» es un modelo para explorar y no entra en él.</p>",

    "<h3>11. Supuestos y límites</h3>",
    "<ul>",
    "<li>Transporte limitado por la difusión, sin erosión ni depósito por agua en la base (un río o un abanico que corta o entierra el pie invalida el ajuste) y material homogéneo.</li>",
    "<li>Perfil perpendicular al escarpe. Un perfil oblicuo con ángulo " + i("\\phi") + " respecto de la normal estira las distancias por " + i("1/\\cos\\phi") + " y multiplica " + i("\\kappa t") + " por " + i("1/\\cos^2\\phi") + " (13 % a 20°).</li>",
    "<li>La etapa de cara libre (caída de bloques en los primeros años o siglos) no es difusiva (Wallace, 1977): escarpes muy frescos no se fechan así.</li>",
    "<li>κ constante en el tiempo y en el espacio. Si no lo es, κt sigue siendo una medida relativa de degradación.</li>",
    "<li>Los perfiles de campo deben llegar lejos a ambos lados para que la pendiente lejana quede bien definida: la página avisa si un lado no alcanza " + i("d + 4\\sqrt{\\kappa t}") + ".</li>",
    "</ul>",

    "<h3>12. Verificación</h3>",
    "<p><code>node tests/pruebas.js</code> corre 312 pruebas (Node 18 o más nuevo; <code>--rapido</code> omite la de cobertura, que tarda unos 20 s):</p>",
    "<ul>",
    "<li><b>erf y erfc</b> contra la biblioteca matemática de Python en 22 valores: error relativo menor que 2·10⁻¹⁵ (erf) y 10⁻¹² (erfc).</li>",
    "<li><b>Solución analítica contra una numérica independiente</b> (diferencias finitas conservativas): diferencia máxima menor que 2·10⁻⁴ del desplazamiento en 12 casos con cara inclinada, pendientes lejanas positivas, negativas y nulas; con cara vertical, menor que 1 cm (el error del escalón en la malla). El esquema conserva la masa.</li>",
    "<li><b>Propiedades:</b> antisimetría, derivada analítica contra numérica, límites " + i("\\kappa t \\to 0") + " (rampa) y " + i("c \\to \\infty") + " (erf), ecuación 8 de Hanks et al. (1984) y su inversa, superposición de eventos.</li>",
    "<li><b>Ecuación 21 de Hanks et al. (1984)</b> igual a la exacta con " + i("\\kappa t\\,[\\alpha/(\\alpha-\\beta)]^2") + " en 60 combinaciones, hasta 10⁻¹³.</li>",
    "<li><b>Ajuste:</b> 5 perfiles sintéticos con ruido (cara vertical e inclinada, escarpe que sube o baja, κt de 3 a 120 m²) recuperan κt con error menor que 8 % y el valor verdadero cae en el intervalo de 95 %; también 2a, b, x₀ y el ruido. El quiebre de pendiente, el ajuste conjunto de tres perfiles y el escarpe de dos eventos (κt 40 y 4 m²) recuperan sus valores dentro del 95 %.</li>",
    "<li><b>Cobertura de los intervalos</b> con 120 perfiles sintéticos por caso: con ruido blanco, el intervalo de 68 % contiene al valor verdadero en ~73 % de los casos y el de 95 % en ~96 %. Con ruido correlacionado (media móvil de 5.5 m) y sin corregir, solo en 16 % y 33 %: los intervalos son falsamente angostos. Con la longitud de correlación puesta, 61 % y 88 %. Por eso conviene declararla para perfiles suavizados o de DEM.</li>",
    "<li><b>DEM:</b> un escarpe de κt = 12 m² muestreado como DEM de 5 m e interpolado da ≈ 14–15 m², cerca de 12 + Δ²/8 = 15.1 m².</li>",
    "<li><b>Conversiones publicadas:</b> Bonneville 16 m²/14.5 ka = 1.1 m²/ka; Drum Mountains κt = 6 m² con κ = 1.1 da 5.5 ka, dentro del rango de 3.6–5.7 ka de Hanks et al. (1984); los tres acantilados de la tabla 1 de Hanks et al. (1984) dan κt/edad ≈ 11 m²/ka; Hotan 33/10 = 3.3 m²/ka.</li>",
    "<li><b>Corte de las fichas:</b> la línea dibujada se aparta menos de 2 cm de la solución analítica con κt de 0.5, 12 y 80 m².</li>",
    "<li>Lectura de archivos: cabeceras, coma decimal, varios perfiles, proyección de x, y y de longitud y latitud.</li>",
    "</ul>",
    "<p><b>Contra una calibración publicada.</b> Hylland (2007) mide dos perfiles de la línea de costa Bonneville en Honeyville, Utah: salto de 17.0 m, pendiente máxima de 32° y lejana de 13° (HVL-6), y 15.8 m, 30° y 10.5° (HVL-7). Con las ecuaciones de Hanks (2000), cara inicial de 35° y 16.8 ka obtiene κ = 4.5 ± 0.3 m²/ka. Con esos mismos datos, «La pendiente» da κt de 83.3 y 84.8 m², que son κ de 4.96 y 5.05 m²/ka: 10 a 12 % más. El informe no da sus κt ni la ecuación que usó, así que la causa de esa diferencia no se conoce. El resultado es muy sensible a la cara inicial en escarpes tan empinados: con 34° salen 4.3 y 4.7 m²/ka.</p>",
    "<p><b>Qué no está verificado.</b> No se pudo validar el ajuste del perfil completo con perfiles reales de escarpes con edad independiente: los puntos de los artículos están en figuras, no en tablas, y las fuentes abiertas que se probaron (un DEM público de 10 m en Utah) no tienen resolución suficiente. Tampoco se pudo leer el texto completo de Avouac (1993) ni de Pelletier et al. (2006): de ellos se usan sus resúmenes. Si tienes perfiles de campo de un escarpe o terraza datada, son la mejor prueba.</p>",

    "<h3>Referencias</h3>",
    "<ul class='referencias'>",
    "<li>Andrews, D. J. y Bucknam, R. C. (1987). Fitting degradation of shoreline scarps by a nonlinear diffusion model. <i>Journal of Geophysical Research</i>, 92(B12), 12857–12867." + doi("10.1029/JB092iB12p12857") + "</li>",
    "<li>Andrews, D. J. y Hanks, T. C. (1985). Scarp degraded by linear diffusion: inverse solution for age. <i>Journal of Geophysical Research</i>, 90(B12), 10193–10208." + doi("10.1029/JB090iB12p10193") + "</li>",
    "<li>Avouac, J.-P. (1993). Analysis of scarp profiles: evaluation of errors in morphologic dating. <i>Journal of Geophysical Research</i>, 98(B4), 6745–6754." + doi("10.1029/92JB01962") + "</li>",
    "<li>Avouac, J.-P. y Peltzer, G. (1993). Active tectonics in southern Xinjiang, China: analysis of terrace riser and normal fault scarp degradation along the Hotan-Qira fault system. <i>Journal of Geophysical Research</i>, 98(B12), 21773–21807." + doi("10.1029/93JB02172") + "</li>",
    "<li>Bucknam, R. C. y Anderson, R. E. (1979). Estimation of fault-scarp ages from a scarp-height–slope-angle relationship. <i>Geology</i>, 7(1), 11." + doi("10.1130/0091-7613(1979)7<11:EOFAFA>2.0.CO;2") + "</li>",
    "<li>Camelbeeck, T., Martin, H., Vanneste, K., Verbeeck, K. y Meghraoui, M. (2001). Morphometric analysis of active normal faulting in slow-deformation areas: examples in the Lower Rhine Embayment. <i>Netherlands Journal of Geosciences</i>, 80(3-4), 95–107." + doi("10.1017/S0016774600023763") + "</li>",
    "<li>Culling, W. E. H. (1960). Analytical theory of erosion. <i>The Journal of Geology</i>, 68(3), 336–344." + doi("10.1086/626663") + "</li>",
    "<li>Hanks, T. C. (2000). The age of scarplike landforms from diffusion-equation analysis. En <i>Quaternary Geochronology: Methods and Applications</i>, AGU Reference Shelf 4, 313–338." + doi("10.1029/RF004p0313") + "</li>",
    "<li>Hanks, T. C. y Andrews, D. J. (1989). Effect of far-field slope on morphologic dating of scarplike landforms. <i>Journal of Geophysical Research</i>, 94(B1), 565–573." + doi("10.1029/JB094iB01p00565") + "</li>",
    "<li>Hanks, T. C., Bucknam, R. C., Lajoie, K. R. y Wallace, R. E. (1984). Modification of wave-cut and faulting-controlled landforms. <i>Journal of Geophysical Research</i>, 89(B7), 5771–5790." + doi("10.1029/JB089iB07p05771") + "</li>",
    "<li>Hylland, M. D. (2007). <i>Surficial-geologic reconnaissance and scarp profiling on the Collinston and Clarkston Mountain segments of the Wasatch fault zone, Box Elder County, Utah</i>. Utah Geological Survey Special Study 121, 18 p.</li>",
    "<li>Miller, D. M., Oviatt, C. G. y McGeehin, J. P. (2013). Stratigraphy and chronology of Provo shoreline deposits and lake-level implications, Late Pleistocene Lake Bonneville, eastern Great Basin, USA. <i>Boreas</i>." + doi("10.1111/j.1502-3885.2012.00297.x") + "</li>",
    "<li>Nash, D. B. (1980). Morphologic dating of degraded normal fault scarps. <i>The Journal of Geology</i>, 88(3), 353–360." + doi("10.1086/628513") + "</li>",
    "<li>Nivière, B. y Marquis, G. (2000). Evolution of terrace risers along the upper Rhine graben inferred from morphologic dating methods: evidence of climatic and tectonic forcing. <i>Geophysical Journal International</i>, 141(3), 577." + doi("10.1046/j.1365-246x.2000.00123.x") + "</li>",
    "<li>Nivière, B., Marquis, G. y Maurin, J.-C. (1998). Morphologic dating of slowly evolving scarps using a diffusive analogue. <i>Geophysical Research Letters</i>, 25." + doi("10.1029/98GL01845") + "</li>",
    "<li>Pelletier, J. D., DeLong, S. B., Al-Suwaidi, A. H., Cline, M., Lewis, Y., Psillas, J. L. y Yanites, B. (2006). Evolution of the Bonneville shoreline scarp in west-central Utah: comparison of scarp-analysis methods and implications for the diffusion model of hillslope evolution. <i>Geomorphology</i>, 74(1–4), 257–270." + doi("10.1016/j.geomorph.2005.08.008") + "</li>",
    "<li>Pierce, K. L. y Colman, S. M. (1986). Effect of height and orientation (microclimate) on geomorphic degradation rates and processes, late-glacial terrace scarps in central Idaho. <i>Geological Society of America Bulletin</i>, 97, 869." + doi("10.1130/0016-7606(1986)97<869:EOHAOM>2.0.CO;2") + "</li>",
    "<li>Roering, J. J., Kirchner, J. W. y Dietrich, W. E. (1999). Evidence for nonlinear, diffusive sediment transport on hillslopes and implications for landscape morphology. <i>Water Resources Research</i>, 35(3), 853–870." + doi("10.1029/1998WR900090") + "</li>",
    "<li>Wallace, R. E. (1977). Profiles and ages of young fault scarps, north-central Nevada. <i>Geological Society of America Bulletin</i>, 88, 1267–1281.</li>",
    "<li>Wilks, S. S. (1938). The large-sample distribution of the likelihood ratio for testing composite hypotheses. <i>The Annals of Mathematical Statistics</i>, 9(1), 60–62." + doi("10.1214/aoms/1177732360") + "</li>",
    "</ul>"
  ].join("");

  function pintar(cont) {
    cont.innerHTML = HTML;
    if (typeof katex === "undefined") return;
    cont.querySelectorAll("[data-tex]").forEach(function (e) { try { katex.render(e.getAttribute("data-tex"), e, { displayMode: true, throwOnError: false }); } catch (x) { e.textContent = e.getAttribute("data-tex"); } var d = e.querySelector(".katex-display"); if (d) d.tabIndex = 0; });
    cont.querySelectorAll("[data-texi]").forEach(function (e) { try { katex.render(e.getAttribute("data-texi"), e, { throwOnError: false }); } catch (x) { e.textContent = e.getAttribute("data-texi"); } });
  }
  root.Metodologia = { pintar: pintar };
})(this);
