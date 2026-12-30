# Cambios

Lo más reciente va primero. En negrita, lo que puede cambiar un resultado anterior.

## Sin publicar

- κ de clima húmedo como opción: 1.5 a 29 m²/ka, de los 36 sitios húmedos que reúnen Richardson et al. (2019). Casi todos son laderas y ninguno es tropical, así que la edad sale con aviso y muy abierta. Nunca es el valor inicial.
- **Con perfiles reales, los intervalos de κt y de la edad salen más anchos; el valor central casi no cambia.** Son dos cambios. La longitud de correlación en «auto» se mide en los residuos del ajuste, en vez de suponer que cada punto es independiente. Y si varios perfiles no concuerdan entre sí, el intervalo conjunto se multiplica por el cociente de Birge.
- Se decidió con nueve perfiles reales de un mismo escarpe: el intervalo de 95 % de cada trío contenía la media en 49 de 84 casos; ahora, en 79. Con ruido independiente, como en los ejemplos sintéticos de un evento, el resultado es el mismo de antes.
- Primera validación del ajuste con perfiles reales de edad conocida: la línea de costa Bonneville en Tule Valley, Utah, con lidar público de 1 m. κt = 20.3 m² (15.5–26.8) contra 23.0 de la calibración publicada.
- Ejemplo nuevo con tres de esos perfiles.

## 2026-12-29

- La página abre sin conexión después de la primera visita y se puede instalar en el celular o en el computador.
- **Un perfil plano o recto ya no da una edad.** Se avisa de que no hay un escarpe que ajustar.
- **Con dos eventos se ajusta un solo perfil**, y el CSV y el error del ajuste salen de ese modelo, no del de un evento.
- **Un κ propio empieza vacío y el ejemplo ya no elige κ por ti.**
- **Aviso cuando tu escarpe es más alto que los que calibran el κ de Bonneville (saltos de 1 a 12 m).** En la misma línea de costa, saltos de 16 a 29 m dieron κ de 4.5 a 12.9 m²/ka (Hylland, 2007): sin el aviso, la edad podía salir varias veces mayor que la real.
- Dos κ de clima templado: Alto Rin (Nivière y Marquis, 2000) y Bajo Rin (Camelbeeck et al., 2001).
- Comparación con la calibración publicada de Honeyville, Utah, en Cómo se calcula.
- Desde «La edad» puedes llevar el salto, o las edades de dos sismos, a la calculadora paleosísmica.
- Los intervalos muy estrechos se calculan con más detalle.
- Corregida la explicación de la línea de costa Bonneville. Con el κ original de Hanks et al. (1984) las edades son 1.16 veces las del κ convertido, y no 1.4. Los 18 ka se presentan como supuesto. Las curvas son las de su figura 13.
- En clima húmedo ya no se afirma que los κ publicados den edades demasiado viejas. Sin calibración local no se sabe hacia dónde se desvían.
- Las mediciones de pendiente se guardan al escribirlas. Antes se perdían si no pulsabas «Calcular».
- Al abrir un enlace, tu trabajo guardado queda intacto hasta que decidas guardarlo.
- Tocar un enlace con la página ya abierta ahora lo aplica. Antes no pasaba nada.
- Se incorpora `geo-nucleo` 0.3.0. **Una edad o un κt escrito como «,5» se lee como 0,5.** Antes podía dibujarse la curva de 5. Comprueba las edades y las curvas al abrir un enlace o un guardado antiguo. Para un solo decimal escribe «0.5».
- Con los mismos datos, los ajustes y las edades salen iguales que antes.

## 2026-12-25

- Entrada nueva por fichas: el perfil, la pendiente, el clima, la edad y el tiempo. Cada una muestra el corte del escarpe con la forma que da el modelo.
- **Ya no se da una edad sin que elijas κ.** Antes se usaba de entrada el valor de Utah. También se puede indicar que no hay un κ para la zona y quedarse con κt.
- La edad también sale del salto y la pendiente, sin perfil completo.
- Las secciones completas tienen el mismo orden, nombre y color que las fichas. κ y la edad pasan a tener sección propia.
- Informe con lo que haya, aunque sea una sola medida, en PDF o texto.
- La página ya no abre con datos de ejemplo cargados. El ejemplo se abre con un botón y va marcado.
- Si cambias los datos, el resultado anterior no se exporta ni entra al informe hasta volver a ajustar.
- Los gráficos se leen en celular y el botón «atrás» recorre fichas y secciones.
- Al actualizarse, el navegador ya no puede mezclar archivos de dos versiones.
- Los cálculos no cambian: con los mismos datos y el mismo κ salen los mismos números. Los enlaces y los datos guardados de antes se abren igual.

## 2026-12-23

- **El diagnóstico no lineal (Andrews y Bucknam) usaba un paso de tiempo inestable.** El perfil salía con dientes de sierra de hasta unos 10 cm, el Kt no lineal quedaba entre 4 y 9 % bajo y su RMS, inflado. El ajuste lineal y las edades no cambian.

## 2026-12-21

- **En «Pendiente y desplazamiento», `1,2; 8,0; 0,060` se leía como 1 m, 2° y b = 8 sin avisar.** Si pegaste mediciones con coma decimal, repite el cálculo.
- Las filas que no se entienden se indican por número de línea.
- Usa `geo-nucleo` 0.2.0 para lo común con las otras herramientas.
- Acepta nombres de perfil con texto, columnas en blanco y columnas de notas.
- CSV exportado con comillas cuando hace falta.
- Vista en celular sin desbordes.
- Política de seguridad de contenido en la página y pruebas automáticas en cada cambio.
