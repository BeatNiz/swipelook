# SwipeLook

Guardarropa personal para iPhone con iOS 17 o posterior. Proyecto nativo de SwiftUI y SwiftData. Abre **SwipeLook.xcodeproj** con Xcode 16 o posterior. El proyecto usa grupos sincronizados y modo de lenguaje Swift 5.

## Desde Windows

Edita las fuentes en Windows y sube los cambios a GitHub. El flujo **Verificar iOS** compila en macOS y arranca la app en un simulador. El resultado se consulta en Actions. Para recibir una beta en un iPhone 13 sin tener Mac propio, se necesita una compilación para dispositivo firmada por un equipo del Apple Developer Program, subirla a App Store Connect e instalarla con TestFlight. El flujo incluido es de verificación en simulador.

Con un Mac prestado, abre el proyecto, conecta el iPhone, autoriza el equipo, activa el modo de desarrollador en el teléfono y selecciona tu equipo en Signing & Capabilities. Ajusta el identificador si Xcode indica que está ocupado. Selecciona el iPhone como destino y pulsa Run. Una cuenta personal gratuita permite pruebas temporales.

## Archivos

| Archivo Swift | Función |
| --- | --- |
| SwipeLookApp | Contenedor de datos y navegación |
| Models/Wardrobe | Modelos de prenda, look y primera apertura |
| Views/FittingRoom | Carriles, selección, háptica y favoritos |
| Views/Closet | Cuadrícula, filtros y eliminación |
| Views/AddGarment | Importación, reducción de fotos y categoría |
| Views/SavedLooks | Tarjetas de combinaciones guardadas |
| Components/GarmentArt | Imágenes y símbolos adaptables |
| Components/CameraPicker | Cámara nativa de UIKit |

Las fuentes están en SwipeLook/. SwiftData conserva las fotos localmente. Eliminar una prenda también elimina los looks que la usan, con confirmación. Los ejemplos se cargan una sola vez.

## Prueba en el iPhone

En el primer arranque deben aparecer nueve prendas. Desliza un solo carril, prueba Aleatorio y guarda un look. En Mi Clóset importa una foto vertical y otra horizontal, toma una foto y asigna categoría y nota. Cierra y abre la app y comprueba las fotos y el favorito. Elimina una prenda del favorito y verifica que desaparezca ese look. Comprueba la háptica, el encuadre y ambos modos de apariencia en el dispositivo.
