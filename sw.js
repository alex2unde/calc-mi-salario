const CACHE_NAME = "bodega-cache-v28";
const CACHE_PREFIX = "bodega-cache-";
const CLIENT_PREPARATION_TIMEOUT_MS = 3000;
const URLS_TO_CACHE = [
  "/",
  "/index.html",
  "/calculadora.html",
  "/calculadora-contrato.html",
  "/calculadora-viña.html",
  "/indemnizacion.html",
  "/indemnizacion-viña.html",
  "/indemnizacion-contrato.html",
  "/css/Estylos.css",
  "/js/controlador-landing.js",
  "/js/controlador-calculadora.js",
  "/js/componentes/indemnizacion-rapida.js",
  "/js/controlador-calculadora-contrato.js",
  "/js/controlador-calculadora-viña.js",
  "/js/pdf-compartido.js",
  "/js/controlador-Indemnizacion.js",
  "/js/controlador-indemnizacion-contrato.js",
  "/js/navegacion-compartida.js",
  "/js/modelo.js",
  "/js/modelo-indemnizacion-contrato.js",
  "/js/feriados.js",
  "/js/actualizacion-pwa.js",
  "/datos/feriados-iniciales.json",
  "/manifest.json",
  "/assets/imagenes/bandera-brasil.svg",
  "/assets/imagenes/bandera-chile.svg",
  "/assets/imagenes/bandera-eeuu.svg",
  "/assets/imagenes/logo-png-192.png",
  "/assets/imagenes/logo-png-512.png",
  "/assets/imagenes/trabajadores-bodega-card-cropped.webp",
  "/assets/imagenes/trabajadores-contrato-card-cropped.webp",
  "/assets/imagenes/trabajadores-viña-card-cropped.webp",
];

let activationCheckInProgress = false;

function askClientToPrepareForUpdate(client) {
  return new Promise((resolve) => {
    if (typeof MessageChannel !== "function") {
      resolve(false);
      return;
    }

    const channel = new MessageChannel();
    const timeout = setTimeout(() => {
      channel.port1.close();
      resolve(false);
    }, CLIENT_PREPARATION_TIMEOUT_MS);

    channel.port1.onmessage = (event) => {
      clearTimeout(timeout);
      channel.port1.close();
      resolve(event.data?.ready === true);
    };

    try {
      client.postMessage({ type: "PREPARE_FOR_PWA_UPDATE" }, [channel.port2]);
    } catch (error) {
      clearTimeout(timeout);
      channel.port1.close();
      resolve(false);
    }
  });
}

function cancelClientPreparation(client) {
  try {
    client.postMessage({ type: "CANCEL_PWA_UPDATE" });
  } catch (error) {
    // The client may have closed while the update was being coordinated.
  }
}

self.addEventListener("message", (event) => {
  if (event.data?.type !== "CHECK_PWA_UPDATE_SAFETY") {
    return;
  }

  event.waitUntil(
    (async () => {
      if (activationCheckInProgress) {
        return;
      }

      activationCheckInProgress = true;
      let clients = [];

      try {
        clients = await self.clients.matchAll({
          type: "window",
          includeUncontrolled: true,
        });

        if (clients.length === 0) {
          await self.skipWaiting();
          return;
        }

        const readyClients = await Promise.all(
          clients.map(askClientToPrepareForUpdate),
        );

        if (readyClients.every(Boolean)) {
          await self.skipWaiting();
          return;
        }

        // Clientes antiguos o con formularios usados conservan la espera normal.
        clients.forEach(cancelClientPreparation);
      } catch (error) {
        clients.forEach(cancelClientPreparation);
        console.error(
          "No se pudo coordinar la actualización de la PWA:",
          error,
        );
      } finally {
        activationCheckInProgress = false;
      }
    })(),
  );
});

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(CACHE_NAME);
        const requests = URLS_TO_CACHE.map(
          (url) => new Request(url, { cache: "reload" }),
        );
        await cache.addAll(requests);
      } catch (error) {
        await caches.delete(CACHE_NAME);
        throw error;
      }
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();
      const oldAppCaches = cacheNames.filter(
        (cacheName) =>
          cacheName.startsWith(CACHE_PREFIX) && cacheName !== CACHE_NAME,
      );

      const deletions = await Promise.allSettled(
        oldAppCaches.map((cacheName) => caches.delete(cacheName)),
      );

      if (deletions.some((result) => result.status === "rejected")) {
        console.warn("No se pudieron eliminar todas las cachés anteriores.");
      }

      await self.clients.claim();
    })(),
  );
});

async function getCachedResponse(request) {
  const cache = await caches.open(CACHE_NAME);
  const cachedResponse = await cache.match(request, {
    ignoreSearch: request.mode === "navigate",
  });

  if (cachedResponse) {
    return cachedResponse;
  }

  const networkResponse = await fetch(request);

  if (networkResponse.status === 200 && networkResponse.type === "basic") {
    try {
      await cache.put(request, networkResponse.clone());
    } catch (error) {
      console.error(
        "No se pudo guardar el recurso en caché:",
        request.url,
        error,
      );
    }
  }

  return networkResponse;
}

self.addEventListener("fetch", (event) => {
  const requestUrl = new URL(event.request.url);

  if (
    event.request.method !== "GET" ||
    requestUrl.origin !== self.location.origin
  ) {
    return;
  }

  event.respondWith(
    getCachedResponse(event.request).catch(async (error) => {
      if (event.request.mode === "navigate") {
        const cache = await caches.open(CACHE_NAME);
        const offlinePage = await cache.match("/index.html");

        if (offlinePage) {
          return offlinePage;
        }
      }

      throw error;
    }),
  );
});
