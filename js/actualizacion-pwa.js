const MIN_UPDATE_CHECK_INTERVAL_MS = 60 * 1000;
const UPDATE_CHECK_STORAGE_KEY = "sueldobodega-sw-last-check";
const PREPARATION_RELEASE_TIMEOUT_MS = 30 * 1000;

let registration = null;
let lastUpdateCheckAt = 0;
let updateActivationPrepared = false;
let reloadTriggered = false;

function eventCameFromForm(event) {
  return event.target instanceof Element && event.target.closest("form");
}

// El resultado de un cálculo también cuenta como información pendiente.
let formWasUsed = false;

for (const eventName of ["input", "change", "submit", "reset"]) {
  document.addEventListener(
    eventName,
    (event) => {
      if (eventCameFromForm(event)) {
        formWasUsed = true;
      }
    },
    true,
  );
}

function formValuesDifferFromDefaults() {
  for (const form of document.forms) {
    for (const control of form.elements) {
      if (!(control instanceof HTMLElement) || control.disabled) {
        continue;
      }

      if (
        control instanceof HTMLInputElement &&
        (control.type === "checkbox" || control.type === "radio") &&
        control.checked !== control.defaultChecked
      ) {
        return true;
      }

      if (
        (control instanceof HTMLInputElement ||
          control instanceof HTMLTextAreaElement) &&
        control.type !== "button" &&
        control.type !== "submit" &&
        control.value !== control.defaultValue
      ) {
        return true;
      }

      if (control instanceof HTMLSelectElement) {
        for (const option of control.options) {
          if (option.selected !== option.defaultSelected) {
            return true;
          }
        }
      }
    }
  }

  return false;
}

function canReloadWithoutLosingFormData() {
  return (
    document.visibilityState === "visible" &&
    "inert" in document.documentElement &&
    !formWasUsed &&
    !formValuesDifferFromDefaults()
  );
}

function releasePreparedPage() {
  if (!updateActivationPrepared) {
    return;
  }

  updateActivationPrepared = false;
  document.documentElement.inert = false;
}

function checkForWaitingWorker() {
  if (!registration?.waiting) {
    return;
  }

  try {
    registration.waiting.postMessage({ type: "CHECK_PWA_UPDATE_SAFETY" });
  } catch (error) {
    console.error("No se pudo coordinar la actualización de la PWA:", error);
  }
}

async function checkForUpdates() {
  if (!registration || !navigator.onLine || !registration.update) {
    checkForWaitingWorker();
    return;
  }

  const now = Date.now();
  if (now - lastUpdateCheckAt < MIN_UPDATE_CHECK_INTERVAL_MS) {
    checkForWaitingWorker();
    return;
  }

  try {
    const lastSharedCheck = Number(
      localStorage.getItem(UPDATE_CHECK_STORAGE_KEY) || 0,
    );

    if (now - lastSharedCheck < MIN_UPDATE_CHECK_INTERVAL_MS) {
      lastUpdateCheckAt = now;
      checkForWaitingWorker();
      return;
    }

    localStorage.setItem(UPDATE_CHECK_STORAGE_KEY, String(now));
  } catch (error) {
    // Continue with an in-memory throttle if browser storage is unavailable.
  }

  lastUpdateCheckAt = now;

  try {
    await registration.update();
  } catch (error) {
    // An offline or failed check must not affect the active worker or its cache.
    console.info("No se pudo comprobar una actualización de SueldoBodega.", error);
  }

  checkForWaitingWorker();
}

function watchInstallingWorker(worker) {
  if (!worker) {
    return;
  }

  worker.addEventListener("statechange", () => {
    if (worker.state === "installed" && registration?.waiting) {
      checkForWaitingWorker();
    }
  });
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.addEventListener("message", (event) => {
    if (event.data?.type === "PREPARE_FOR_PWA_UPDATE") {
      const responsePort = event.ports[0];
      const ready = canReloadWithoutLosingFormData();

      if (ready) {
        updateActivationPrepared = true;
        document.documentElement.inert = true;
        setTimeout(releasePreparedPage, PREPARATION_RELEASE_TIMEOUT_MS);
      }

      responsePort?.postMessage({ ready });
      return;
    }

    if (event.data?.type === "CANCEL_PWA_UPDATE") {
      releasePreparedPage();
    }
  });

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!updateActivationPrepared || reloadTriggered) {
      return;
    }

    reloadTriggered = true;
    window.location.reload();
  });

  navigator.serviceWorker
    .register("./sw.js", { scope: "/", updateViaCache: "none" })
    .then((serviceWorkerRegistration) => {
      registration = serviceWorkerRegistration;
      registration.addEventListener("updatefound", () => {
        watchInstallingWorker(registration.installing);
      });

      watchInstallingWorker(registration.installing);
      checkForWaitingWorker();
      checkForUpdates();
    })
    .catch((error) => {
      console.error("Falló el registro del Service Worker:", error);
    });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      checkForUpdates();
    }
  });

  window.addEventListener("pageshow", checkForUpdates);
  window.addEventListener("online", checkForUpdates);
}
