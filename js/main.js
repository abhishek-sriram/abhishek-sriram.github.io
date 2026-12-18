import { applyMotionConfig, prefersReducedMotion } from "./core/motion.js";
import { noteFrame, qualityProfile, qualityTier } from "./core/quality.js";

document.documentElement.dataset.motion = prefersReducedMotion() ? "reduce" : "full";
document.documentElement.dataset.tier = qualityTier();
applyMotionConfig();
globalThis.__quality = { tier: qualityTier, profile: qualityProfile, noteFrame };

function debugSlots() {
  try {
    return new URLSearchParams(window.location.search).get("debug") === "slots";
  } catch {
    return false;
  }
}

function loadStageDemos() {
  if (!debugSlots()) return;
  const run = () => {
    import("./core/stage.js")
      .then(async (mod) => {
        if (!mod.mountStage()) return;
        const demos = await import("./core/three/demos.js");
        demos.mountDemoSlots(mod.stage);
      })
      .catch((error) => {
        console.error(error);
      });
  };
  const arm = () => {
    const idle = window.requestIdleCallback;
    if (typeof idle === "function") idle(run, { timeout: 1500 });
    else setTimeout(run, 1);
  };
  requestAnimationFrame(() => requestAnimationFrame(arm));
}

function turn() {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

await turn();

/* Redesign M2: iris, grain, magnet, handoff, velocity, outline, decode, titles, load and tilt
   are no longer initialised (HANDOFF.v2 §0.11). Files stay until M12 cleanup. */
const [
  scrollMod,
  chromeMod,
  heroMod,
  indexMod,
  hydrateMod,
  systemsMod,
  systemsData,
  experienceMod,
  projectsMod,
  toolkitMod,
  aboutMod,
  credentialsMod,
  contactMod,
  footerMod,
  marqueeMod,
  pressMod,
  revealMod,
] = await Promise.all([
  import("./core/scroll.js"),
  import("./core/chrome.js"),
  import("./sections/hero.js"),
  import("./data/index.js"),
  import("./data/hydrate.js"),
  import("./sections/systems.js"),
  import("./data/systems.js"),
  import("./sections/experience.js"),
  import("./sections/projects.js"),
  import("./sections/toolkit.js"),
  import("./sections/about.js"),
  import("./sections/credentials.js"),
  import("./sections/contact.js"),
  import("./sections/footer.js"),
  import("./core/marquee.js"),
  import("./core/press.js"),
  import("./core/reveal.js"),
]);

await turn();

hydrateMod.hydratePage();
await turn();

scrollMod.initScroll();
await turn();

chromeMod.initChrome();
pressMod.initPress();
await turn();

const heroMotion = heroMod.initHero(indexMod.queryIndex);
await turn();

systemsMod.initSystems(systemsData.systems);
await turn();

experienceMod.initExperience();
projectsMod.initProjects();
await turn();

toolkitMod.initToolkit();
aboutMod.initAbout();
credentialsMod.initCredentials();
contactMod.initContact();
footerMod.initFooter();
await turn();

marqueeMod.initMarquee();
revealMod.initReveal();
await turn();

/* No intro sequence: content is visible from first paint. */
heroMotion?.releaseIntro?.();
loadStageDemos();
