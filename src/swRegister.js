/**
 * Service Worker registration, live version polling, and persistent in-app update button.
 */

export const UPDATE_POLL_INTERVAL_MS = 60 * 1000;

let currentBuildId = null;
let dismissedBuildId = null;
let userRequestedReload = false;
let latestBuildId = null;

/**
 * Reset internal module state (used by unit tests).
 */
export function _resetUpdateState() {
  currentBuildId = null;
  dismissedBuildId = null;
  userRequestedReload = false;
  latestBuildId = null;
}

/**
 * Apply the pending update cleanly:
 * - If a waiting Service Worker exists, post SKIP_WAITING and wait for controllerchange.
 * - Otherwise clear old gamblehub-* caches and reload directly.
 */
export async function applyPendingUpdate(reloadFn = () => window.location.reload()) {
  userRequestedReload = true;

  if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && reg.waiting) {
        let reloaded = false;
        const doReload = () => {
          if (!reloaded) {
            reloaded = true;
            reloadFn();
          }
        };
        navigator.serviceWorker.addEventListener("controllerchange", doReload, { once: true });
        reg.waiting.postMessage({ type: "SKIP_WAITING" });
        setTimeout(doReload, 600);
        return;
      }
      if (reg && typeof reg.update === "function") {
        await reg.update().catch(() => {});
      }
    } catch (err) {
      console.warn("SW update apply failed:", err);
    }
  }

  if (typeof caches !== "undefined" && typeof caches.keys === "function") {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith("gamblehub-")).map((k) => caches.delete(k)));
    } catch (err) {
      console.warn("Cache clear failed:", err);
    }
  }

  reloadFn();
}

/**
 * Show a persistent neon update banner with an immediate "AKTUALIZOVAT" button.
 * Does not auto-dismiss so active players never miss a newly deployed version.
 */
export function showUpdateNotification(buildId = null) {
  if (buildId && dismissedBuildId === buildId) return;
  if (buildId) latestBuildId = buildId;

  const existing = document.getElementById("update-notification");
  if (existing) {
    // Keep banner visible and track latest buildId if a newer version lands.
    return;
  }

  const notification = document.createElement("div");
  notification.id = "update-notification";
  notification.className = "sw-update-banner";
  notification.setAttribute("role", "status");
  notification.setAttribute("aria-live", "polite");
  notification.innerHTML = `
    <div class="sw-update-label">
      <span aria-hidden="true">🚀</span>
      <span>Nová verze hry</span>
    </div>
    <div class="sw-update-actions">
      <button type="button" id="btn-sw-reload" class="sw-update-btn">
        AKTUALIZOVAT
      </button>
      <button type="button" id="btn-sw-dismiss" class="sw-update-close" aria-label="Zavřít oznámení">
        ✕
      </button>
    </div>
  `;
  document.body.appendChild(notification);

  const reloadBtn = document.getElementById("btn-sw-reload");
  if (reloadBtn) {
    reloadBtn.addEventListener("click", async () => {
      reloadBtn.disabled = true;
      reloadBtn.textContent = "AKTUALIZUJI…";
      await applyPendingUpdate();
    });
  }

  const dismissBtn = document.getElementById("btn-sw-dismiss");
  if (dismissBtn) {
    dismissBtn.addEventListener("click", () => {
      dismissedBuildId = latestBuildId || "__dismissed__";
      notification.remove();
    });
  }
}

/**
 * Fetch version.json from the network (cache-busted) and compare against the running buildId.
 * Returns true if a newer build was detected.
 */
export async function checkVersionUpdate(baseUrl = "/", fetchImpl = fetch) {
  try {
    const versionUrl = `${baseUrl}version.json?t=${Date.now()}`;
    const res = await fetchImpl(versionUrl, { cache: "no-store" });
    if (!res || !res.ok) return false;
    const contentType = res.headers?.get?.("content-type") || "";
    if (!contentType.includes("application/json")) return false;
    const data = await res.json();
    const remoteBuildId = typeof data?.buildId === "string" ? data.buildId.trim() : "";
    if (!remoteBuildId) return false;

    if (!currentBuildId) {
      currentBuildId = remoteBuildId;
      return false;
    }

    if (remoteBuildId !== currentBuildId) {
      showUpdateNotification(remoteBuildId);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Initialize Service Worker registration and live 60-second update polling.
 */
export function initServiceWorker() {
  if (import.meta.env.DEV) return;

  const baseUrl = import.meta.env.BASE_URL || "/";

  const startVersionPolling = () => {
    checkVersionUpdate(baseUrl);
    setInterval(() => checkVersionUpdate(baseUrl), UPDATE_POLL_INTERVAL_MS);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        checkVersionUpdate(baseUrl);
      }
    });
    window.addEventListener("online", () => {
      checkVersionUpdate(baseUrl);
    });
  };

  if (!("serviceWorker" in navigator)) {
    startVersionPolling();
    return;
  }

  const registerSW = async () => {
    startVersionPolling();
    try {
      const expectedScope = new URL(baseUrl, window.location.origin).href;
      const existingRegistrations = await navigator.serviceWorker.getRegistrations();
      for (const registration of existingRegistrations) {
        if (registration.scope !== expectedScope) {
          await registration.unregister();
        }
      }

      const swPath = `${baseUrl}sw.js`;
      const registration = await navigator.serviceWorker.register(swPath, {
        scope: baseUrl,
        updateViaCache: "none",
      });

      // If an updated worker is already waiting when the tab opens, offer the update button immediately.
      if (registration.waiting && navigator.serviceWorker.controller) {
        showUpdateNotification();
      }

      const checkForUpdates = async () => {
        try {
          const ready = await navigator.serviceWorker.ready;
          if (!ready || (!ready.active && !ready.waiting && !ready.installing)) return;
          await ready.update();
        } catch (e) {
          if (e?.name !== "InvalidStateError") {
            console.warn("SW update check failed:", e);
          }
        }
      };

      checkForUpdates();
      setInterval(checkForUpdates, UPDATE_POLL_INTERVAL_MS);
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
          checkForUpdates();
        }
      });
      window.addEventListener("online", checkForUpdates);

      // Only reload on controllerchange when the player explicitly clicked AKTUALIZOVAT.
      let refreshing = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (userRequestedReload && !refreshing) {
          refreshing = true;
          window.location.reload();
        }
      });

      registration.addEventListener("updatefound", () => {
        const newWorker = registration.installing;
        if (newWorker) {
          newWorker.addEventListener("statechange", () => {
            if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
              showUpdateNotification();
            }
          });
        }
      });
    } catch (err) {
      console.warn("Service worker registration failed:", err);
    }
  };

  if (document.readyState === "complete") {
    registerSW();
  } else {
    window.addEventListener("load", registerSW);
  }
}
