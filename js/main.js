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

const [
  scrollMod,
  irisMod,
  chromeMod,
  grainMod,
  magnetMod,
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
  handoffMod,
  velocityMod,
  outlineMod,
  decodeMod,
  marqueeMod,
  titlesMod,
  loadMod,
  tiltMod,
  pressMod,
] = await Promise.all([
  import("./core/scroll.js"),
  import("./core/iris.js"),
  import("./core/chrome.js"),
  import("./core/grain.js"),
  import("./core/magnet.js"),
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
  import("./core/handoff.js"),
  import("./core/velocity.js"),
  import("./core/outline.js"),
  import("./core/decode.js"),
  import("./core/marquee.js"),
  import("./core/titles.js"),
  import("./core/load.js"),
  import("./core/tilt.js"),
  import("./core/press.js"),
]);

await turn();

hydrateMod.hydratePage();
await turn();

scrollMod.initScroll();
irisMod.initIris();
await turn();

chromeMod.initChrome();
grainMod.initGrain();
magnetMod.initMagnet();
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

handoffMod.initHandoff();
velocityMod.initVelocity();
outlineMod.initOutline();
decodeMod.initDecode();
marqueeMod.initMarquee();
titlesMod.initTitles();
tiltMod.initTilt(".publication-panel, .contact-panel, .credential-block, .hero-building, .hero-query-panel, .brief, .project-more-row", {
  max: 9,
  shadowBase: 4,
  shadowReach: 5,
  xVar: "--tilt-x",
  yVar: "--tilt-y",
});
await turn();

loadMod.initLoad(heroMotion);
loadStageDemos();
