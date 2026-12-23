# Cambios

Lo más reciente va primero. En negrita, lo que puede cambiar un resultado anterior.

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
