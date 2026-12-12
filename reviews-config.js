/*
  Reviews Config — Inca Land Tours
  ─────────────────────────────────
  Para mostrar reseñas REALES de Google y TripAdvisor,
  completá los datos de abajo y las reviews se cargan automáticamente.

  ── GOOGLE PLACES ──
  1. Andá a https://console.cloud.google.com/
  2. Habilitá la "Places API (New)" en tu proyecto.
  3. Creá una API Key con restricción de HTTP referrer (tu dominio).
  4. Buscá el Place ID de tu negocio en:
     https://developers.google.com/maps/documentation/places/web-service/place-id
  5. Pegá los valores acá abajo.

  ── TRIPADVISOR ──
  1. Registrate en https://www.tripadvisor.com/developers
  2. Pedí acceso a la Content API (gratis para propietarios).
  3. Anotá tu Location ID (lo ves en la URL de tu listing).
  4. Pegá los valores acá abajo.

  IMPORTANTE: No se muestran reseñas falsas. Solo reseñas reales
  de Google y TripAdvisor aparecerán en la web.
*/

window.REVIEWS_CONFIG = {

  // ── Google Places API ──
  google: {
    enabled: false,                    // cambiá a true cuando tengas la key
    apiKey: '',                        // tu API key de Google Cloud
    placeId: '',                       // ej: 'ChIJ...' — el Place ID de Inca Land Tours
  },

  // ── TripAdvisor Content API ──
  tripadvisor: {
    enabled: false,                    // cambiá a true cuando tengas la key
    apiKey: '',                        // tu API key de TripAdvisor
    locationId: '',                    // ej: '123456' — el Location ID de tu listing
  },
};
