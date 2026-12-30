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
import { showPart, hidePart, showSystem, setPartTransparency, isolatePart } from './viewer/visibility.js';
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

function emitPreloadProgress(detail) {
  window.__ncertPreloadStatus = detail;
  window.dispatchEvent(new CustomEvent('ncert:preload-progress', { detail }));
}

async function preloadRemainingSystems(activeViewer, alreadyLoaded) {
  const remaining = SYSTEM_IDS.filter(id => !alreadyLoaded.includes(id));
  const total = remaining.length;
  if (!total) {
    emitPreloadProgress({ loaded: 0, total: 0, allTotal: SYSTEM_IDS.length, current: null, done: true, failed: [] });
    return;
  }

  let loaded = 0;
  const failed = [];
  for (const sysId of remaining) {
    emitPreloadProgress({ loaded, total, allTotal: SYSTEM_IDS.length, current: sysId, done: false, failed: [...failed] });
    try {
      await loadModel(sysId, activeViewer, { hidden: true });
      loaded++;
    } catch (err) {
      console.warn(`[main] Background preload failed for ${sysId}:`, err);
      failed.push(sysId);
    }
    emitPreloadProgress({ loaded, total, allTotal: SYSTEM_IDS.length, current: sysId, done: false, failed: [...failed] });
    // Yield briefly so orbiting/zooming stays responsive on phones & laptops
    await new Promise(resolve => setTimeout(resolve, 80));
  }

  emitPreloadProgress({ loaded, total, allTotal: SYSTEM_IDS.length, current: null, done: true, failed: [...failed] });
}

async function init() {
  console.log('[main] init() called');
  const loadingOverlay = document.getElementById('loadingOverlay');
  const loadingText = loadingOverlay?.querySelector('.loading-text');
  let initialSystems = [DEFAULT_SYSTEM];
  let hashState = null;

  try {
    const [systemsData, lexicon] = await Promise.all([loadSystemsData(), loadLexicon()]);
    setSystemsData(systemsData);

    // Preload definitions asynchronously without delaying the skeleton
    loadDefinitions();

    const partsData = buildPartsData(systemsData, lexicon);
    setPartsData(partsData);
    setSearchIndex(buildSearchIndex(partsData));
    console.log(`[main] Anatomy data ready: ${Object.keys(partsData).length} NEET/NCERT structures`);

    if (viewer) {
      hashState = readState();
      initialSystems = (hashState?.systems?.length && hashState.systems.length < SYSTEM_IDS.length)
        ? hashState.systems
        : [DEFAULT_SYSTEM];

      // 1) Load ONLY the skeleton (or URL-requested systems) FIRST so it appears right away
      for (let i = 0; i < initialSystems.length; i++) {
        const sysId = initialSystems[i];
        if (loadingText) {
          loadingText.textContent = initialSystems.length === 1
            ? 'Loading Skeletal System (206 bones)...'
            : `Loading ${sysId} (${i + 1}/${initialSystems.length})...`;
        }
        await loadModel(sysId, viewer);
        showSystem(sysId);
      }

      if (hashState) {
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
      // 2) Preload the remaining 6 systems silently in the background (hidden until toggled)
      setTimeout(() => {
        preloadRemainingSystems(viewer, initialSystems);
      }, 250);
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
