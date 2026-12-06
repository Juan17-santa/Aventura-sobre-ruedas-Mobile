# Selección del GLB móvil

Se adoptó **sin Meshopt y con texturas PNG de 1024 × 1024**, la variante aprobada tras las pruebas físicas en Android con Expo Go. El archivo definitivo es [sports-car-mobile.glb](../assets/models/vehicles/sports-car/sports-car-mobile.glb), de 24.060.004 bytes. Conserva los nodos, las mallas, los materiales, los accessors y las referencias del original web, incluidas las piezas del vehículo necesarias para trabajos posteriores.

## Resultados en Android con Expo Go

| Variante | Asset (ms) | GLB (ms) | Meshopt (ms) | Preparación total (ms) | Primer cuadro (ms) | Envío GL (ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Original 2048 | 0,8 | 14.350,7 | 10.284,5 | 14.459,0 | 707,1 | 516,7 |
| Sin Meshopt 2048 | 12.039,8 | 4.098,8 | 0 | 16.277,7 | 900,3 | 690,1 |
| Meshopt 1024 | 9.556,2 | 11.543,8 | 10.289,7 | 21.191,2 | 593,6 | 401,1 |
| Sin Meshopt 1024 | 11.233,9 | 1.262,1 | 0 | 12.620,8 | 585,1 | 374,8 |

El GLB elegido pasó de 14,35 a 1,26 s de procesamiento en esta prueba, una reducción aproximada del 91 %. También obtuvo el menor tiempo observado de primer cuadro. Expo Go resolvió el original desde caché. En las variantes nuevas, la resolución del asset fue compatible con una primera transferencia por el túnel. Los tiempos totales de esas aperturas incluyen condiciones de caché distintas y no representan una predicción del arranque de un APK.

La app importa un único GLB local a través de Metro. Expo Asset resuelve el archivo y Expo FileSystem lo lee como binario. La caché conserva la escena, sus materiales y sus texturas durante la sesión. El cargador prepara el modelo sin decodificador Meshopt y la pantalla inicial espera el primer cuadro del garaje.
