import { lockCanvasFallback, onQualityChange, qualityProfile } from "../../core/quality.js";

const emptyStats = {
  n: 0,
  median: 0,
  p95: 0,
  max: 0,
  count: 0,
  mode: "none",
  draws: 0,
};

function webglFieldSupported() {
  try {
    const probe = document.createElement("canvas");
    const attrs = {
      alpha: true,
      antialias: false,
      depth: true,
      stencil: false,
      failIfMajorPerformanceCaveat: false,
    };
    if (probe.getContext("webgl2", attrs)) return true;
    const gl = probe.getContext("webgl", attrs);
    return Boolean(gl && gl.getExtension("ANGLE_instanced_arrays"));
  } catch {
    return false;
  }
}

function replaceCanvas(node) {
  const next = document.createElement("canvas");
  next.className = "hero-field";
  next.setAttribute("aria-hidden", "true");
  next.width = 300;
  next.height = 200;
  node.replaceWith(next);
  return next;
}

function isPhone() {
  return window.matchMedia("(max-width: 719px)").matches;
}

function isCompact() {
  return window.matchMedia("(max-width: 899px)").matches;
}

function preferStage(profile, options, webglOk) {
  if (options.reduced) return false;
  if (!webglOk) return false;
  if (profile.renderer !== "webgl" || profile.tier === "low") return false;
  if (isPhone()) return false;
  if (isCompact() && window.matchMedia("(pointer: coarse)").matches) return false;
  return true;
}

export function initHeroField(canvas, index, options = {}) {
  const section = canvas?.closest(".hero") || document.querySelector(".hero");
  const stageHost = section?.querySelector(".hero-stage");
  const visualHost = stageHost || section?.querySelector(".hero-visual") || section;
  if (!section) {
    return {
      retrieve() {},
      reset() {},
      frameMs() {
        return emptyStats;
      },
      releaseIntro() {},
      dispose() {},
    };
  }

  const webglOk = webglFieldSupported();
  let node = canvas;
  let current = null;
  let mode = "";
  let tags = [];
  let hits = [];
  let introReleased = false;
  let mounting = false;
  let pending = null;
  let disposed = false;

  function sharedOptions(profile) {
    const phone = isPhone();
    const compact = isCompact();
    return {
      reduced: options.reduced,
      holdIntro: Boolean(options.holdIntro) && !introReleased,
      tier: profile.tier,
      count: phone
        ? Math.min(profile.count, 520)
        : compact
          ? Math.min(Math.max(profile.count, 900), 1600)
          : Math.max(profile.count, 900),
      dprCap: profile.dprCap,
      links: profile.links,
      ambient: phone ? 64 : compact ? 120 : 160,
    };
  }

  function showFallbackCanvas(show) {
    if (!node) return;
    if (show) node.removeAttribute("hidden");
    else node.setAttribute("hidden", "");
  }

  function retire() {
    const previous = current;
    current = null;
    if (!previous) return;
    previous.dispose();
    if (mode === "2d" && node && node.isConnected) node = replaceCanvas(node);
  }

  async function realise(profile) {
    const wantStage = preferStage(profile, options, webglOk);
    let renderer = wantStage ? "webgl" : "2d";
    if (profile.renderer === "webgl" && !wantStage && !profile.locked && profile.tier !== "low" && !isPhone()) {
      if (lockCanvasFallback()) return;
      renderer = "2d";
    }
    const nextMode = renderer === "webgl" ? "stage" : "2d";
    if (current && mode === nextMode && current.configure) {
      current.configure(sharedOptions(profile));
      return;
    }
    const shared = sharedOptions(profile);
    if (renderer === "webgl") {
      const imported = await import("./scene.js");
      if (disposed) return;
      retire();
      showFallbackCanvas(false);
      const created = imported.initHeroScene(stageHost, index, shared);
      if (!created) {
        if (!profile.locked && lockCanvasFallback()) return;
        const fallback = await import("./field2d.js");
        if (disposed) return;
        showFallbackCanvas(true);
        if (!node || !node.isConnected) {
          node = visualHost.querySelector(".hero-field") || replaceCanvas(document.createElement("canvas"));
          if (!node.isConnected) visualHost.prepend(node);
        }
        current = fallback.initHeroField2d(node, index, shared);
        mode = "2d";
      } else {
        current = created;
        mode = "stage";
      }
    } else {
      const imported = await import("./field2d.js");
      if (disposed) return;
      retire();
      showFallbackCanvas(true);
      if (!node || !node.isConnected) {
        node = document.createElement("canvas");
        node.className = "hero-field";
        node.setAttribute("aria-hidden", "true");
        node.width = 300;
        node.height = 200;
        visualHost.prepend(node);
      }
      current = imported.initHeroField2d(node, index, shared);
      mode = "2d";
    }
    if (tags.length) current?.retrieve(tags, hits);
  }

  async function mount(profile) {
    pending = profile;
    if (mounting) return;
    mounting = true;
    while (pending && !disposed) {
      const next = pending;
      pending = null;
      await realise(next);
    }
    mounting = false;
  }

  const stop = onQualityChange((profile) => {
    mount(profile);
  });
  mount(qualityProfile());

  const desktopQuery = window.matchMedia("(min-width: 720px)");
  const onBreakpoint = () => {
    if (disposed) return;
    mode = "";
    mount(qualityProfile());
  };
  if (typeof desktopQuery.addEventListener === "function") {
    desktopQuery.addEventListener("change", onBreakpoint);
  } else {
    desktopQuery.addListener(onBreakpoint);
  }

  return {
    retrieve(next, nextHits = []) {
      tags = [...next];
      hits = [...nextHits];
      current?.retrieve(tags, hits);
    },
    reset() {
      tags = [];
      hits = [];
      current?.reset();
    },
    frameMs() {
      return current?.frameMs() || emptyStats;
    },
    releaseIntro() {
      introReleased = true;
      current?.releaseIntro();
    },
    dispose() {
      disposed = true;
      pending = null;
      if (typeof desktopQuery.removeEventListener === "function") {
        desktopQuery.removeEventListener("change", onBreakpoint);
      } else {
        desktopQuery.removeListener(onBreakpoint);
      }
      stop();
      current?.dispose();
      current = null;
    },
  };
}
