import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  UPDATE_POLL_INTERVAL_MS,
  _resetUpdateState,
  applyPendingUpdate,
  checkVersionUpdate,
  showUpdateNotification,
} from "../src/swRegister.js";

function createMockDom() {
  const elementsById = new Map();
  const bodyChildren = [];

  const makeEl = (tag) => {
    const attrs = new Map();
    const listeners = new Map();
    const el = {
      tagName: tag.toUpperCase(),
      id: "",
      className: "",
      innerHTML: "",
      textContent: "",
      disabled: false,
      parentNode: null,
      setAttribute: (k, v) => attrs.set(k, v),
      getAttribute: (k) => attrs.get(k),
      addEventListener: (ev, fn) => listeners.set(ev, fn),
      click: () => listeners.get("click")?.(),
      remove: () => {
        const idx = bodyChildren.indexOf(el);
        if (idx >= 0) bodyChildren.splice(idx, 1);
        if (el.id) elementsById.delete(el.id);
        for (const key of Array.from(elementsById.keys())) {
          if (key === "btn-sw-reload" || key === "btn-sw-dismiss") {
            elementsById.delete(key);
          }
        }
        el.parentNode = null;
      },
    };
    return el;
  };

  const mockDoc = {
    body: {
      appendChild: (node) => {
        bodyChildren.push(node);
        node.parentNode = mockDoc.body;
        if (node.id) elementsById.set(node.id, node);
        if (node.innerHTML.includes('id="btn-sw-reload"')) {
          const reloadBtn = makeEl("button");
          reloadBtn.id = "btn-sw-reload";
          elementsById.set("btn-sw-reload", reloadBtn);
        }
        if (node.innerHTML.includes('id="btn-sw-dismiss"')) {
          const dismissBtn = makeEl("button");
          dismissBtn.id = "btn-sw-dismiss";
          elementsById.set("btn-sw-dismiss", dismissBtn);
        }
      },
    },
    createElement: (tag) => makeEl(tag),
    getElementById: (id) => elementsById.get(id) || null,
  };

  return { mockDoc, elementsById, bodyChildren };
}

describe("swRegister update notifications", () => {
  let originalDocument;
  let originalNavigator;
  let originalCaches;

  beforeEach(() => {
    _resetUpdateState();
    originalDocument = globalThis.document;
    originalNavigator = globalThis.navigator;
    originalCaches = globalThis.caches;

    const { mockDoc } = createMockDom();
    globalThis.document = mockDoc;
  });

  afterEach(() => {
    globalThis.document = originalDocument;
    if (originalNavigator !== undefined) {
      Object.defineProperty(globalThis, "navigator", { value: originalNavigator, configurable: true });
    }
    globalThis.caches = originalCaches;
    vi.restoreAllMocks();
  });

  it("uses a 60-second poll interval for live players", () => {
    expect(UPDATE_POLL_INTERVAL_MS).toBe(60000);
  });

  it("shows persistent accessible update banner with AKTUALIZOVAT button", () => {
    showUpdateNotification("1.0.0-100");
    const banner = globalThis.document.getElementById("update-notification");
    expect(banner).toBeTruthy();
    expect(banner.getAttribute("role")).toBe("status");
    expect(banner.getAttribute("aria-live")).toBe("polite");
    expect(banner.innerHTML).toContain("AKTUALIZOVAT");
    expect(banner.className).toBe("sw-update-banner");
  });

  it("suppresses dismissed buildId but shows again when a newer buildId arrives", () => {
    showUpdateNotification("1.0.0-100");
    const dismissBtn = globalThis.document.getElementById("btn-sw-dismiss");
    dismissBtn.click();
    expect(globalThis.document.getElementById("update-notification")).toBeNull();

    // Same buildId stays dismissed
    showUpdateNotification("1.0.0-100");
    expect(globalThis.document.getElementById("update-notification")).toBeNull();

    // Newer buildId immediately prompts again
    showUpdateNotification("1.0.0-200");
    expect(globalThis.document.getElementById("update-notification")).toBeTruthy();
  });

  it("checkVersionUpdate records baseline silently and detects a newer deploy", async () => {
    const makeRes = (body, contentType = "application/json; charset=utf-8", ok = true) => ({
      ok,
      headers: { get: (h) => (h.toLowerCase() === "content-type" ? contentType : null) },
      json: async () => body,
    });

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(makeRes({ version: "1.0.0", buildId: "1.0.0-1" }))
      .mockResolvedValueOnce(makeRes({ version: "1.0.0", buildId: "1.0.0-1" }))
      .mockResolvedValueOnce(makeRes("<html></html>", "text/html"))
      .mockResolvedValueOnce(makeRes({ version: "1.0.0", buildId: "1.0.0-2" }));

    expect(await checkVersionUpdate("/", fetchMock)).toBe(false);
    expect(globalThis.document.getElementById("update-notification")).toBeNull();

    expect(await checkVersionUpdate("/", fetchMock)).toBe(false);
    expect(globalThis.document.getElementById("update-notification")).toBeNull();

    // Non-JSON HTML fallback must not trigger false update
    expect(await checkVersionUpdate("/", fetchMock)).toBe(false);
    expect(globalThis.document.getElementById("update-notification")).toBeNull();

    // New buildId triggers banner
    expect(await checkVersionUpdate("/", fetchMock)).toBe(true);
    expect(globalThis.document.getElementById("update-notification")).toBeTruthy();
  });

  it("applyPendingUpdate posts SKIP_WAITING and waits for controllerchange before reloading", async () => {
    let controllerChangeHandler = null;
    const postMessage = vi.fn();
    const reloadFn = vi.fn();

    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: {
        serviceWorker: {
          getRegistration: vi.fn().mockResolvedValue({
            waiting: { postMessage },
          }),
          addEventListener: vi.fn((event, cb) => {
            if (event === "controllerchange") controllerChangeHandler = cb;
          }),
        },
      },
    });

    await applyPendingUpdate(reloadFn);
    expect(postMessage).toHaveBeenCalledWith({ type: "SKIP_WAITING" });
    expect(reloadFn).not.toHaveBeenCalled();

    controllerChangeHandler();
    expect(reloadFn).toHaveBeenCalledTimes(1);
  });

  it("applyPendingUpdate clears gamblehub caches and reloads when no waiting SW exists", async () => {
    const deleteMock = vi.fn().mockResolvedValue(true);
    const reloadFn = vi.fn();

    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: {},
    });
    globalThis.caches = {
      keys: vi.fn().mockResolvedValue(["gamblehub-1.0.0-old", "other-cache"]),
      delete: deleteMock,
    };

    await applyPendingUpdate(reloadFn);
    expect(deleteMock).toHaveBeenCalledWith("gamblehub-1.0.0-old");
    expect(deleteMock).not.toHaveBeenCalledWith("other-cache");
    expect(reloadFn).toHaveBeenCalledTimes(1);
  });
});
