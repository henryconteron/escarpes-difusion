# Cambios

Lo más reciente va primero. En negrita, lo que puede cambiar un resultado anterior.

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
