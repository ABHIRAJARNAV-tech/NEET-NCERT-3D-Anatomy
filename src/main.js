import '@fontsource-variable/inter';
import './styles/main.css';
import { createScene } from './viewer/createScene.js';
import { loadSystems } from './viewer/loadModel.js';
import { initSelection } from './viewer/selection.js';
import { initUI } from './ui/sidebar.js';
import { initNcertOverlay } from './ui/ncertOverlay.js';
import { setViewer, setPartsData, setSystemsData, setTranslations, setSearchIndex, setLanguage, subscribe } from './state/store.js';
import { readState, storedState, applyState, scheduleStateWrite } from './state/urlState.js';
import { loadModel } from './viewer/loadModel.js';
import { selectPartById } from './viewer/selection.js';
import { showPart, hidePart, hideSystem, showSystem, setPartTransparency, isolatePart } from './viewer/visibility.js';
import { setView } from './viewer/camera.js';
import { loadSystemsData, loadLexicon, loadDefinitions, buildPartsData, DEFAULT_SYSTEM, SYSTEM_IDS } from './data/anatomy.js';
import { translationsIt, translationsEn } from './data/translations.js';

setTranslations({ it: translationsIt, en: translationsEn });
setLanguage('en');

function buildSearchIndex(parts) {
  const index = [];
  Object.entries(parts).forEach(([partId, info]) => {
    const terms = [partId.toLowerCase()];
    if (info.name?.en) terms.push(info.name.en.toLowerCase());
    if (info.baseName) terms.push(info.baseName.toLowerCase());
    index.push({ partId, name: info.name?.en || partId, system: info.system || 'unknown', terms: [...new Set(terms)] });
  });
  return index;
}

let viewer;
try {
  console.log('[main] Creating scene...');
  viewer = createScene();
  console.log('[main] Scene created:', !!viewer);
  setViewer(viewer);
  window.viewer = viewer;
  viewer.canvas.__viewer = viewer;
  viewer.startRenderLoop();
  console.log('[main] Render loop started');
} catch (err) {
  console.error('Scene creation error:', err);
}

async function init() {
  console.log('[main] init() called');
  const loadingOverlay = document.getElementById('loadingOverlay');
  const loadingText = loadingOverlay?.querySelector('.loading-text');

  try {
    const [systemsData, lexicon] = await Promise.all([loadSystemsData(), loadLexicon()]);
    setSystemsData(systemsData);

    // Preload definitions immediately alongside the 3D systems
    loadDefinitions();

    const partsData = buildPartsData(systemsData, lexicon);
    setPartsData(partsData);
    setSearchIndex(buildSearchIndex(partsData));
    console.log(`[main] Anatomy data ready: ${Object.keys(partsData).length} NEET/NCERT structures`);

    if (viewer) {
      const hashState = readState();
      const saved = hashState || storedState();
      const visibleSystems = (hashState?.systems?.length && hashState.systems.length < SYSTEM_IDS.length)
        ? hashState.systems
        : [DEFAULT_SYSTEM];

      // Preload ALL 7 NCERT-filtered systems upfront so switching tabs/views is instant
      let done = 0;
      for (const sysId of SYSTEM_IDS) {
        if (loadingText) loadingText.textContent = `Preloading NEET 3D systems (${done + 1}/7): ${sysId}...`;
        await loadModel(sysId, viewer);
        done++;
      }

      // Show only the initial target systems cleanly (default: Skeletal 206 ONLY!)
      SYSTEM_IDS.forEach(sysId => {
        if (visibleSystems.includes(sysId)) {
          showSystem(sysId);
        } else {
          hideSystem(sysId);
        }
      });

      if (saved && hashState) {
        await applyState(hashState, {
          loadSystem: id => loadModel(id, viewer),
          selectPart: id => selectPartById(id, viewer),
          setVisible: (id, visible) => (visible ? showPart(id) : hidePart(id)),
          setTransparency: (id, opacity) => setPartTransparency(id, opacity),
          isolate: id => isolatePart(id)
        });
      }
    }
  } catch (error) {
    console.error('[main] Initialization error:', error);
  } finally {
    if (loadingOverlay) {
      loadingOverlay.classList.add('hidden');
      setTimeout(() => { loadingOverlay.style.display = 'none'; }, 300);
    }
    if (viewer) {
      await initUI(viewer);
      initSelection(viewer);
      initNcertOverlay(viewer);
      if (!readState()?.cam && !storedState()?.cam) {
        setView('front', viewer, false);
      }
      trackViewState(viewer);
    }
    console.log('[main] NEET / NCERT 3D initialization complete');
  }
}

// Anything that changes what the link should reproduce schedules a rewrite.
function trackViewState(activeViewer) {
  ['selectedPart', 'partStates', 'systemShown', 'systemHidden', 'partIsolated',
   'allPartsRestored', 'language'].forEach(key => subscribe(key, scheduleStateWrite));

  activeViewer.controls?.addEventListener('end', scheduleStateWrite);
}

console.log('[main] Calling init()...');
init();

document.addEventListener('visibilitychange', () => {
  if (!viewer) return;
  if (document.hidden) { viewer.stopRenderLoop(); } else { viewer.startRenderLoop(); }
});

window.ZAnatomy = { viewer, loadSystems };
