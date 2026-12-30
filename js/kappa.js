/* Valores publicados de la difusividad de masa κ (m²/ka) para convertir κt en edad.
   Cada valor está tomado del artículo citado; los que calcula la herramienta lo dicen. */
(function (root) {
  "use strict";
  var KAPPA = [
    {
      id: "bonneville-exacta",
      nombre: "Lago Bonneville, coherente con esta herramienta (calculado aquí)",
      kappa: { modo: "rango", min: 0.64, max: 1.92 }, saltoMax: 12,
      texto: "Hanks et al. (1984) calibraron κ = 1.1 m²/ka con su ecuación 21 (cara inicial α = 0.6, pendiente lejana β = 0.1, κt = 16 m², edad 14–15 ka en años radiocarbono). Esa ecuación pone el semiancho de la cara en a/α; la solución exacta que usa esta herramienta lo pone en a/(α − β). Para las mismas pendientes, la curva de Hanks con κt = 16 m² equivale exactamente a κt = 16·(α/(α−β))² = 23.0 m² aquí. Suponiendo 18 ka se obtiene κ ≈ 1.3 m²/ka. Miller et al. (2013) sitúan la inundación antes de 18 ka calibrados según una serie de fechas discordantes. No fijan una edad exacta de la línea. La herramienta interpreta el ±50 % como intervalo del 95 % de una lognormal (0.64–1.92, mediana 1.109 m²/ka). No es un valor publicado: es la conversión que hace esta herramienta para usar la calibración de Hanks sin mezclar fórmulas.",
      clima: "Árido a semiárido (Gran Cuenca), aluvión poco consolidado.",
      ref: "Hanks, Bucknam, Lajoie y Wallace (1984); Miller, Oviatt y McGeehin (2013)"
    },
    {
      id: "bonneville-h84",
      nombre: "Lago Bonneville, tal como se publicó (Hanks et al., 1984)",
      kappa: { modo: "rango", min: 0.55, max: 1.65 }, saltoMax: 12,
      texto: "κ = 1.1 m²/ka, del mejor ajuste κt = 16 m² de los escarpes de la línea Bonneville con la ecuación 21 de Hanks et al. (1984) y una edad de 14–15 ka en años radiocarbono, con una incertidumbre de no más de ±50 % (aquí, intervalo de 95 % de 0.55 a 1.65). Ojo: viene de una fórmula distinta de la que usa esta herramienta y de una edad sin calibrar; con esta herramienta las edades son unas 1.16 veces las de la opción anterior para el mismo κt.",
      clima: "Árido a semiárido (Gran Cuenca), aluvión poco consolidado.",
      ref: "Hanks, Bucknam, Lajoie y Wallace (1984)"
    },
    {
      id: "avouac93",
      nombre: "Escarpes holocenos en zonas áridas (Avouac, 1993)",
      kappa: { modo: "rango", min: 1, max: 6 },
      texto: "Rango de 1 a 6 m²/ka para escarpes holocenos de pocos metros en aluvión poco consolidado de regiones áridas, según la recopilación de Avouac (1993).",
      clima: "Árido.",
      ref: "Avouac (1993)"
    },
    {
      id: "hotan",
      nombre: "Hotan-Qira, Xinjiang, China (Avouac y Peltzer, 1993)",
      kappa: { modo: "normal", media: 3.3, sd: 1.4 },
      texto: "κ = 3.3 ± 1.4 m²/ka, de τ = 33 ± 4 m² en los bordes de la terraza más alta, con una edad inferida de 10 ± 3 ka.",
      clima: "Árido (piedemonte del Kunlun occidental).",
      ref: "Avouac y Peltzer (1993)"
    },
    {
      id: "california",
      nombre: "California costera, formas grandes (Hanks et al., 1984)",
      kappa: { modo: "rango", min: 11, max: 16 },
      texto: "Hanks et al. (1984) obtienen κ = 11 m²/ka en los acantilados marinos de Santa Cruz y 16 m²/ka en la falla Raymond (Pasadena), en formas de decenas de metros y edades de ~10⁵ años. El rango 11–16 lo arma esta herramienta con esos dos valores; los autores no dan una incertidumbre.",
      clima: "Mediterráneo, más húmedo que la Gran Cuenca.",
      ref: "Hanks et al. (1984)"
    },
    {
      id: "rin-alto",
      nombre: "Alto Rin, clima templado con vegetación (Nivière y Marquis, 2000)",
      kappa: { modo: "rango", min: 0.7, max: 2.1 },
      texto: "Nivière y Marquis (2000) obtienen κ cercano a 1.4 m²/ka con un escarpe hecho por la gente, de edad conocida, bajo clima templado y vegetación continua; Nivière et al. (1998) daban cerca de 1.5. Sus resúmenes no dan incertidumbre: el ±50 % (intervalo de 95 % de 0.7 a 2.1) lo pone esta herramienta. Los autores dicen que κ fue menor durante los períodos glaciales.",
      clima: "Templado, con vegetación continua.",
      ref: "Nivière y Marquis (2000)"
    },
    {
      id: "rin-bajo",
      nombre: "Bajo Rin, escarpes de ~1 m (Camelbeeck et al., 2001)",
      kappa: { modo: "rango", min: 2, max: 10 },
      texto: "Camelbeeck et al. (2001) estiman κ de 0.002 a 0.010 m²/año (2 a 10 m²/ka) para escarpes de cerca de 1 m en la depresión del Bajo Rin (Bélgica y Países Bajos). La herramienta lo toma como intervalo de 95 %.",
      clima: "Templado húmedo.",
      ref: "Camelbeeck et al. (2001)"
    },
    {
      id: "humedo",
      nombre: "Clima húmedo, rango muy amplio (Richardson et al., 2019)",
      kappa: { modo: "rango", min: 1.5, max: 29 }, laderas: true,
      texto: "Rango de 95 % de los 36 valores de sitios húmedos (precipitación de al menos 0.65 veces la evapotranspiración potencial) que reúnen Richardson et al. (2019, tabla DR1): de 1.2 a 39 m²/ka, mediana 6.8. El rango lo calcula esta herramienta con el logaritmo de esos valores. Solo 4 de los 36 salen de escarpes o terrazas; los otros 32, de laderas, con otros métodos. Ninguno está en el trópico.",
      clima: "Húmedo, de latitudes medias.",
      ref: "Richardson, Perron y Schurr (2019)"
    },
    {
      id: "ninguno",
      nombre: "No hay un κ para mi zona: dejar solo κt",
      kappa: null,
      texto: "Sin una difusividad κ de un lugar parecido no hay edad en años. κt sirve igual para ordenar escarpes de la misma zona y el mismo material: si comparten κ y cumplen el modelo, el mayor κt indica más tiempo de degradación.",
      clima: "Clima tropical húmedo, como la Amazonía o el piedemonte andino: los valores publicados que reúne esta herramienta no son del trópico. No se conoce el sentido del sesgo sin calibración local.",
      ref: ""
    },
    {
      id: "propio",
      nombre: "Mi propio valor o rango",
      kappa: null,
      texto: "Usa un κ calibrado en tu zona: un escarpe o borde de terraza de edad conocida, con el mismo clima y el mismo material.",
      clima: "",
      ref: ""
    }
  ];
  /* κ crece con el tamaño del escarpe. El de Hanks et al. (1984) sale de saltos de 1 a 12 m; en la misma
     línea de costa, saltos mayores dan bastante más (Hylland, 2007, tabla 4). */
  KAPPA.avisoSalto = function (preset, salto) {
    if (!preset || !preset.saltoMax || !(Math.abs(salto) > preset.saltoMax)) return "";
    return "Este κ sale de escarpes con saltos de 1 a " + preset.saltoMax + " m y el tuyo tiene " + (+Math.abs(salto).toPrecision(3)) + " m. En la misma línea de costa, saltos de 16, 23 y 29 m dieron κ de 4.5, 4.7 y 12.9 m²/ka (Hylland, 2007): con el de 1.1 la edad puede salir varias veces mayor que la real.";
  };
  /* El κ húmedo sale casi todo de laderas: se avisa siempre que da una edad. */
  KAPPA.avisoLaderas = function (preset) {
    return preset && preset.laderas ? "Este κ sale casi todo de laderas, no de escarpes fechados, y ninguno es tropical. La edad que da sirve para un orden de magnitud, no para fechar." : "";
  };
  if (typeof module !== "undefined" && module.exports) module.exports = KAPPA;
  else root.KAPPA = KAPPA;
})(this);
