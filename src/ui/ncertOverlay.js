// NEET / NCERT 3D Overlay — Two clean separate tabs: Colour & Movement.
// Removed Menu tab, Groups tab, and skeletal classification from the drawer.
// Keeps true C1/C2 rig HUD, Show Only Moving Bones toggle, and floating Move 3D pad.
import * as THREE from 'three';
import {
  SKULL_COLOR_GROUPS,
  THORAX_SPINE_COLOR_GROUPS,
  UPPER_LIMB_COLOR_GROUPS,
  LOWER_LIMB_COLOR_GROUPS,
  EXPLODE_REGIONS
} from '../data/ncert.js';
import {
  NEET_MOVEMENTS,
  NEET_MOVEMENT_CATEGORIES,
  searchMovements
} from '../data/neetMovements.js';
import {
  setRegionColorMode,
  setRegionColorStates,
  setAllRegionColors,
  isRegionColorActive,
  areAllRegionsColored,
  getRegionColorStates,
  setMovementColorOverrides,
  getRegionExplode,
  setRegionExplode,
  getAllExplodeStates,
  setAllExplodeStates,
  resetAllExplodes,
  focusParts,
  focusRegion
} from '../viewer/skullColors.js';
import {
  startMovement,
  toggleAnimationPlay,
  setAnimationSpeed,
  stopAndResetAnimation,
  getAnimationState,
  subscribeAnimation,
  getMovingPartIds,
  getMovementBadge,
  getMovementHighlightColors
} from '../viewer/animations.js';
import {
  registerHistoryAdapter,
  subscribeHistory,
  recordAction,
  undo,
  redo,
  initHistoryShortcuts
} from '../state/history.js';
import { setSceneBackground } from '../viewer/createScene.js';
import { selectPartById, deselectPart } from '../viewer/selection.js';
import { focusOnMesh, setView } from '../viewer/camera.js';
import { getMeshRegistry, loadModel } from '../viewer/loadModel.js';
import { showSystem, setPartVisibility, setPartTransparency, clearGhost } from '../viewer/visibility.js';
import { state, batchPartStates, notify, getPartState, setPartState, setIsolatedPart } from '../state/store.js';
import { resetDepthSlider } from './depthSlider.js';
import { clearSavedState } from '../state/urlState.js';
import { SYSTEM_IDS } from '../data/anatomy.js';

let isLightStudio = true;
let drawerOpen = false;
let activeTab = 'colors';
let activeExplodeRegion = 'skull';
let explodeStartSnapshot = null;
let isolateMovingOnly = false;
let preMoveHiddenBackup = null;
let autoOrbitOn = false;
let autoOrbitRaf = null;

function esc(str) {
  const div = document.createElement('div');
  div.textContent = String(str ?? '');
  return div.innerHTML;
}

function renderLegendChips(groups, region) {
  return groups.map(g => `
    <button type="button" class="ncert-bone-chip" data-region-chip="${region}" data-part-id="${esc(g.primaryId)}" title="${esc(g.division)} — ${esc(g.note || '')}">
      <span class="ncert-swatch" style="background:${g.color}"></span>
      <span>${esc(g.label)}</span>
    </button>
  `).join('');
}

function rotateCamera(viewer, dTheta, dPhi) {
  const { camera, controls } = viewer;
  const offset = camera.position.clone().sub(controls.target);
  const sph = new THREE.Spherical().setFromVector3(offset);
  sph.theta -= dTheta;
  sph.phi = THREE.MathUtils.clamp(sph.phi - dPhi, 0.08, Math.PI - 0.08);
  camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sph));
  controls.update();
  viewer.render();
}

function zoomCamera(viewer, factor) {
  const { camera, controls } = viewer;
  const offset = camera.position.clone().sub(controls.target).multiplyScalar(factor);
  const dist = THREE.MathUtils.clamp(offset.length(), controls.minDistance, controls.maxDistance);
  camera.position.copy(controls.target).add(offset.setLength(dist));
  controls.update();
  viewer.render();
}

export function initNcertOverlay(viewer) {
  const headerRight = document.querySelector('.header-right');
  const viewerContainer = document.getElementById('viewerContainer');
  if (!headerRight || !viewerContainer) return;

  document.documentElement.dataset.ncertTheme = 'light';
  setSceneBackground(viewer.scene, 0xf7f5f0);

  registerHistoryAdapter({
    capture() {
      const transparent = [];
      state.transparentParts.forEach(id => {
        transparent.push([id, getPartState(id)?.opacity ?? 1]);
      });
      return {
        hiddenParts: Array.from(state.hiddenParts),
        transparentParts: transparent,
        isolatedPart: state.isolatedPart,
        selectedPartId: state.selectedPart?.id || null,
        colorRegions: getRegionColorStates(),
        regionExplodes: getAllExplodeStates()
      };
    },
    apply(snap) {
      if (!snap) return;
      stopAndResetAnimation(viewer);
      setMovementColorOverrides(null, viewer);
      clearGhost();

      const hiddenSet = new Set(snap.hiddenParts || []);
      const transMap = new Map(snap.transparentParts || []);
      batchPartStates(() => {
        getMeshRegistry().forEach((_, id) => {
          const vis = !hiddenSet.has(id);
          setPartVisibility(id, vis);
          const targetOp = transMap.has(id) ? transMap.get(id) : 1;
          if ((getPartState(id)?.opacity ?? 1) !== targetOp) {
            setPartTransparency(id, targetOp);
          }
          setPartState(id, { selected: id === snap.selectedPartId });
        });
      });
      state.isolatedPart = snap.isolatedPart || null;
      notify('partStates', state.partStates);

      setRegionColorStates(snap.colorRegions, viewer);
      setAllExplodeStates(snap.regionExplodes || { skull: snap.skullExplode || 0 }, viewer);

      if (snap.selectedPartId) selectPartById(snap.selectedPartId, viewer);
      else deselectPart();
      syncUI();
      viewer.render();
    }
  });
  initHistoryShortcuts();

  // --- CLEAN HEADER BUTTONS: Undo | Redo | Colour | Movement | Theme ---
  const undoBtn = document.createElement('button');
  undoBtn.id = 'ncertUndoBtn';
  undoBtn.type = 'button';
  undoBtn.className = 'btn-icon ncert-undo-btn';
  undoBtn.title = 'Undo (Ctrl+Z)';
  undoBtn.setAttribute('aria-label', 'Undo');
  undoBtn.textContent = '↶';

  const redoBtn = document.createElement('button');
  redoBtn.id = 'ncertRedoBtn';
  redoBtn.type = 'button';
  redoBtn.className = 'btn-icon ncert-undo-btn';
  redoBtn.title = 'Redo (Ctrl+Y)';
  redoBtn.setAttribute('aria-label', 'Redo');
  redoBtn.textContent = '↷';

  const colorBtn = document.createElement('button');
  colorBtn.id = 'ncertColorSkullBtn';
  colorBtn.type = 'button';
  colorBtn.className = 'ncert-header-btn';
  colorBtn.title = 'Color-code bones (same bone = same colour)';
  colorBtn.innerHTML = `<span class="ncert-wheel"></span><span class="ncert-btn-label">Colour</span>`;

  const moveBtn = document.createElement('button');
  moveBtn.id = 'ncertMoveBtn';
  moveBtn.type = 'button';
  moveBtn.className = 'ncert-header-btn';
  moveBtn.title = 'Accurate NCERT Movements & Reflexes';
  moveBtn.innerHTML = `<span class="ncert-btn-label">Movement</span>`;

  const themeBtn = document.createElement('button');
  themeBtn.id = 'ncertThemeBtn';
  themeBtn.type = 'button';
  themeBtn.className = 'btn-icon';
  themeBtn.title = 'Toggle Light / Dark studio';
  themeBtn.textContent = '🌙';

  headerRight.prepend(themeBtn);
  headerRight.prepend(moveBtn);
  headerRight.prepend(colorBtn);
  headerRight.prepend(redoBtn);
  headerRight.prepend(undoBtn);

  // --- LIVE MOVEMENT HUD BANNER (TOP-CENTER OF CANVAS) ---
  const moveHud = document.createElement('div');
  moveHud.id = 'ncertMoveHud';
  moveHud.className = 'ncert-move-hud hidden';
  moveHud.innerHTML = `
    <div class="ncert-move-hud-text">
      <strong id="ncertHudTitle"></strong>
      <span id="ncertHudDetail"></span>
    </div>
    <div class="ncert-move-hud-legend hidden" id="ncertHudLegend">
      <span><i style="background:#10b981"></i>Occipital / Skull</span>
      <span><i style="background:#ef476f"></i>Atlas (C1)</span>
      <span><i style="background:#f59e0b"></i>Axis (C2)</span>
    </div>
    <button type="button" class="ncert-hud-stop" id="ncertHudStop" aria-label="Stop movement">Stop</button>
  `;
  viewerContainer.appendChild(moveHud);

  // --- FLOATING EASY 3D MOVE PAD (ROTATE / ZOOM / AUTO-SPIN / C1-C2 FOCUS) ---
  const pad = document.createElement('div');
  pad.id = 'ncertMovePad';
  pad.className = 'ncert-move-pad';
  pad.innerHTML = `
    <button type="button" class="pad-toggle" id="padToggleBtn" title="Show/Hide Easy Move Pad">Move 3D</button>
    <div class="pad-body" id="padBody">
      <div class="pad-dpad">
        <span></span>
        <button type="button" data-cam-act="up" title="Tilt Up" aria-label="Tilt Up">▲</button>
        <span></span>
        <button type="button" data-cam-act="left" title="Rotate Left" aria-label="Rotate Left">◀</button>
        <button type="button" data-cam-act="spin" id="padSpinBtn" title="Auto Spin" aria-label="Auto Spin">⟳</button>
        <button type="button" data-cam-act="right" title="Rotate Right" aria-label="Rotate Right">▶</button>
        <span></span>
        <button type="button" data-cam-act="down" title="Tilt Down" aria-label="Tilt Down">▼</button>
        <span></span>
      </div>
      <div class="pad-zoom">
        <button type="button" data-cam-act="zin" title="Zoom In" aria-label="Zoom In">＋</button>
        <button type="button" data-cam-act="zout" title="Zoom Out" aria-label="Zoom Out">－</button>
      </div>
      <button type="button" class="pad-head-btn" data-cam-act="head" title="Zoom to Head / Atlas C1 / Axis C2">Head / C1–C2</button>
    </div>
  `;
  viewerContainer.appendChild(pad);

  if (window.innerWidth <= 768) {
    pad.classList.add('is-collapsed');
  }
  pad.querySelector('#padToggleBtn').addEventListener('click', () => {
    pad.classList.toggle('is-collapsed');
  });

  let holdTimer = null;
  const doPadAction = act => {
    if (act === 'left') rotateCamera(viewer, 0.14, 0);
    else if (act === 'right') rotateCamera(viewer, -0.14, 0);
    else if (act === 'up') rotateCamera(viewer, 0, -0.12);
    else if (act === 'down') rotateCamera(viewer, 0, 0.12);
    else if (act === 'zin') zoomCamera(viewer, 0.88);
    else if (act === 'zout') zoomCamera(viewer, 1.14);
    else if (act === 'head') {
      const ids = [];
      getMeshRegistry().forEach((_, id) => {
        if (/^(Frontal|Parietal|Temporal|Occipital|Sphenoid|Ethmoid|Maxilla|Zygomatic|Mandible|Atlas \(C1\)|Axis \(C2\))/.test(id)) ids.push(id);
      });
      focusParts(ids, viewer, new THREE.Vector3(0.95, 0.12, 0.45), 2.25);
    } else if (act === 'spin') {
      autoOrbitOn = !autoOrbitOn;
      pad.querySelector('#padSpinBtn').classList.toggle('is-active', autoOrbitOn);
      if (autoOrbitOn) {
        const stepSpin = () => {
          if (!autoOrbitOn) { autoOrbitRaf = null; return; }
          rotateCamera(viewer, -0.012, 0);
          autoOrbitRaf = requestAnimationFrame(stepSpin);
        };
        autoOrbitRaf = requestAnimationFrame(stepSpin);
      } else if (autoOrbitRaf) {
        cancelAnimationFrame(autoOrbitRaf);
        autoOrbitRaf = null;
      }
    }
  };
  pad.querySelectorAll('[data-cam-act]').forEach(btn => {
    const act = btn.dataset.camAct;
    if (act === 'spin' || act === 'head') {
      btn.addEventListener('click', () => doPadAction(act));
      return;
    }
    const stopHold = () => { if (holdTimer) { clearInterval(holdTimer); holdTimer = null; } };
    btn.addEventListener('pointerdown', e => {
      e.preventDefault();
      doPadAction(act);
      stopHold();
      holdTimer = setInterval(() => doPadAction(act), 65);
    });
    btn.addEventListener('pointerup', stopHold);
    btn.addEventListener('pointerleave', stopHold);
    btn.addEventListener('pointercancel', stopHold);
  });

  // --- CLEAN 2-TAB DRAWER: Colour | Movement ---
  const drawer = document.createElement('aside');
  drawer.id = 'ncertDrawer';
  drawer.className = 'ncert-drawer hidden';
  drawer.innerHTML = `
    <div class="ncert-drawer-head">
      <div>
        <h3>NEET / NCERT 3D Atlas</h3>
        <div class="ncert-sub" id="ncertPreloadSub">Skeleton ready · Loading other systems...</div>
      </div>
      <button type="button" class="ncert-close" id="ncertDrawerClose" aria-label="Close">×</button>
    </div>

    <div class="ncert-tabs" role="tablist">
      <button type="button" class="ncert-tab is-active" data-ncert-tab="colors" role="tab">Colour</button>
      <button type="button" class="ncert-tab" data-ncert-tab="move" role="tab">Movement</button>
    </div>

    <div class="ncert-drawer-body">
      <!-- TAB: COLOUR -->
      <div class="ncert-tab-panel" data-ncert-panel="colors">
        <div class="ncert-controls-box">
          <div class="ncert-toggle-row">
            <button type="button" class="ncert-pill" id="ncertColorAllBtn">Colour All Bones</button>
            <button type="button" class="ncert-pill" id="ncertActualColorBtn">Actual Colour</button>
          </div>
          <div class="ncert-toggle-row">
            <button type="button" class="ncert-pill" data-toggle-region="skull">Skull (29)</button>
            <button type="button" class="ncert-pill" data-toggle-region="thorax">Ribs & Spine</button>
          </div>
          <div class="ncert-toggle-row">
            <button type="button" class="ncert-pill" data-toggle-region="upper">Forelimb / Girdle</button>
            <button type="button" class="ncert-pill" data-toggle-region="lower">Hindlimb / Pelvis</button>
          </div>
          <div class="ncert-hint">Same bone pair (L & R) uses the exact same colour.</div>
          <div class="ncert-explode-box">
            <div class="ncert-explode-head">
              <span>Separate Specific Bones</span>
              <strong id="ncertExplodeVal">0%</strong>
            </div>
            <div class="ncert-cat-row" id="ncertExplodeRegions">
              ${EXPLODE_REGIONS.map((r, i) => `
                <button type="button" class="ncert-cat-pill${i === 0 ? ' is-active' : ''}" data-explode-region="${r.id}">${esc(r.label)}</button>
              `).join('')}
            </div>
            <div class="ncert-slider-row">
              <input type="range" id="ncertExplodeRange" min="0" max="100" value="0" aria-label="Separate selected bones" />
              <button type="button" class="ncert-mini-btn" id="ncertExplodeResetBtn" title="Reassemble all separated bones to 0%">Reassemble</button>
            </div>
          </div>
        </div>

        <details class="ncert-accordion" open>
          <summary>Skull Bones (29) <span class="ncert-focus-link" data-focus-region="skull">Focus</span></summary>
          <div class="ncert-chip-grid">${renderLegendChips(SKULL_COLOR_GROUPS, 'skull')}</div>
        </details>

        <details class="ncert-accordion" open>
          <summary>Ribs & Vertebral Column <span class="ncert-focus-link" data-focus-region="thorax">Focus</span></summary>
          <div class="ncert-chip-grid">${renderLegendChips(THORAX_SPINE_COLOR_GROUPS, 'thorax')}</div>
        </details>

        <details class="ncert-accordion">
          <summary>Pectoral Girdle & Forelimb <span class="ncert-focus-link" data-focus-region="upper">Focus</span></summary>
          <div class="ncert-chip-grid">${renderLegendChips(UPPER_LIMB_COLOR_GROUPS, 'upper')}</div>
        </details>

        <details class="ncert-accordion">
          <summary>Pelvis & Hindlimb <span class="ncert-focus-link" data-focus-region="lower">Focus</span></summary>
          <div class="ncert-chip-grid">${renderLegendChips(LOWER_LIMB_COLOR_GROUPS, 'lower')}</div>
        </details>
      </div>

      <!-- TAB: MOVEMENT (ACCURATE C1/C2 + SHOW ONLY MOVING BONES) -->
      <div class="ncert-tab-panel hidden" data-ncert-panel="move">
        <div class="ncert-controls-box">
          <label class="ncert-switch-row" for="ncertIsolateMovingToggle">
            <span>
              <strong>Show Only Moving Bones</strong>
              <small>Auto-isolates just the bones in this movement</small>
            </span>
            <input type="checkbox" id="ncertIsolateMovingToggle" />
          </label>
          <div class="ncert-toggle-row">
            <button type="button" class="ncert-pill" id="ncertAnimPlayBtn" disabled>Play</button>
            <button type="button" class="ncert-pill" id="ncertAnimResetBtn">Reset Pose</button>
          </div>
          <label class="ncert-slider-label">
            <span>Speed <strong id="ncertSpeedVal">1.0×</strong></span>
            <input type="range" id="ncertSpeedRange" min="0.25" max="2.5" step="0.05" value="1" />
          </label>
          <div class="ncert-cat-row" id="ncertMoveCats">
            ${NEET_MOVEMENT_CATEGORIES.map((c, i) => `
              <button type="button" class="ncert-cat-pill${i === 0 ? ' is-active' : ''}" data-move-cat="${c.id}">${esc(c.label)}</button>
            `).join('')}
          </div>
        </div>
        <div class="ncert-move-list" id="ncertAnimGrid"></div>
      </div>
    </div>
  `;
  viewerContainer.appendChild(drawer);

  function openDrawer(tab = null) {
    drawerOpen = true;
    drawer.classList.remove('hidden');
    if (tab) switchTab(tab);
  }

  function switchTab(tab) {
    activeTab = tab;
    drawer.querySelectorAll('[data-ncert-tab]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.ncertTab === tab);
    });
    drawer.querySelectorAll('[data-ncert-panel]').forEach(panel => {
      panel.classList.toggle('hidden', panel.dataset.ncertPanel !== tab);
    });
    colorBtn.classList.toggle('is-tab-open', drawerOpen && tab === 'colors');
    moveBtn.classList.toggle('is-tab-open', drawerOpen && tab === 'move');
  }

  function restorePreMoveVisibility() {
    if (!preMoveHiddenBackup) return;
    const hiddenSet = preMoveHiddenBackup;
    preMoveHiddenBackup = null;
    batchPartStates(() => {
      getMeshRegistry().forEach((_, id) => {
        setPartVisibility(id, !hiddenSet.has(id));
      });
    });
    notify('partStates', state.partStates);
  }

  function applyMovingBonesIsolation(movement) {
    if (!movement) return;
    const ids = getMovingPartIds(movement);
    if (!ids.length) return;
    if (!preMoveHiddenBackup) {
      preMoveHiddenBackup = new Set(state.hiddenParts);
    }
    const keep = new Set(ids);
    batchPartStates(() => {
      getMeshRegistry().forEach((_, id) => {
        setPartVisibility(id, keep.has(id));
      });
    });
    notify('partStates', state.partStates);

    const mode = movement.recipe?.mode;
    const viewDir = (mode === 'yesNod' || mode === 'headTilt')
      ? new THREE.Vector3(0.95, 0.08, 0.25)
      : (mode === 'noShake' || mode === 'headTurn')
        ? new THREE.Vector3(0.42, 0.36, 0.85)
        : (mode === 'reflexKnee' || mode === 'reflexAnkle')
          ? new THREE.Vector3(0.95, 0.06, 0.25)
          : new THREE.Vector3(0.28, 0.08, 1);
    focusParts(ids, viewer, viewDir, (mode === 'yesNod' || mode === 'noShake' || mode === 'headTilt' || mode === 'headTurn') ? 2.25 : 1.7);
  }

  function syncHistoryUI(h) {
    undoBtn.disabled = !h.canUndo;
    redoBtn.disabled = !h.canRedo;
    undoBtn.title = h.canUndo ? `Undo: ${h.undoLabel} (Ctrl+Z)` : 'Undo (Ctrl+Z)';
    redoBtn.title = h.canRedo ? `Redo: ${h.redoLabel} (Ctrl+Y)` : 'Redo (Ctrl+Y)';
  }

  function syncAnimUI(s) {
    const playBtn = drawer.querySelector('#ncertAnimPlayBtn');
    if (playBtn) {
      playBtn.disabled = !s.activeAnim;
      playBtn.textContent = s.playing ? 'Pause' : 'Play';
      playBtn.classList.toggle('is-active', s.playing);
    }
    moveBtn.classList.toggle('is-active', !!s.activeAnim && s.playing);
    drawer.querySelectorAll('[data-anim-id]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.animId === s.activeAnim);
    });

    const badge = getMovementBadge(s.activeMovement);
    if (badge) {
      moveHud.classList.remove('hidden');
      moveHud.querySelector('#ncertHudTitle').textContent = badge.title;
      moveHud.querySelector('#ncertHudDetail').textContent = badge.detail;
      const showLeg = !!getMovementHighlightColors(s.activeMovement);
      moveHud.querySelector('#ncertHudLegend').classList.toggle('hidden', !showLeg);
    } else {
      moveHud.classList.add('hidden');
    }
  }

  function syncUI() {
    const states = getRegionColorStates();
    const anyOn = states.skull || states.thorax || states.upper || states.lower;
    colorBtn.classList.toggle('is-active', anyOn);
    drawer.querySelector('#ncertColorAllBtn').classList.toggle('is-active', areAllRegionsColored());
    drawer.querySelector('#ncertActualColorBtn').classList.toggle('is-active', !anyOn);
    drawer.querySelectorAll('[data-toggle-region]').forEach(btn => {
      btn.classList.toggle('is-active', isRegionColorActive(btn.dataset.toggleRegion));
    });
    const pct = Math.round(getRegionExplode(activeExplodeRegion) * 100);
    drawer.querySelector('#ncertExplodeRange').value = String(pct);
    drawer.querySelector('#ncertExplodeVal').textContent = `${pct}%`;
    drawer.querySelectorAll('[data-explode-region]').forEach(btn => {
      const id = btn.dataset.explodeRegion;
      btn.classList.toggle('is-active', id === activeExplodeRegion);
      btn.classList.toggle('has-value', getRegionExplode(id) > 0.005);
    });
    syncAnimUI(getAnimationState());
  }

  function ensureSkeletalVisible() {
    if (!state.loadedSystems.includes('skeletal')) return loadModel('skeletal', viewer).then(() => showSystem('skeletal'));
    showSystem('skeletal');
    return Promise.resolve();
  }

  async function toggleRegionColor(region, forceOn = null, focus = true) {
    await ensureSkeletalVisible();
    const next = forceOn === null ? !isRegionColorActive(region) : !!forceOn;
    recordAction(`${next ? 'Colour' : 'Uncolour'} ${region}`);
    setRegionColorMode(region, next, viewer, next && focus);
    if (next) openDrawer('colors');
    syncUI();
  }

  function toggleHeaderTab(tab) {
    if (drawerOpen && activeTab === tab) {
      drawerOpen = false;
      drawer.classList.add('hidden');
      colorBtn.classList.remove('is-tab-open');
      moveBtn.classList.remove('is-tab-open');
      return;
    }
    openDrawer(tab);
  }

  undoBtn.addEventListener('click', () => undo());
  redoBtn.addEventListener('click', () => redo());
  colorBtn.addEventListener('click', () => toggleHeaderTab('colors'));
  moveBtn.addEventListener('click', () => toggleHeaderTab('move'));

  drawer.querySelector('#ncertDrawerClose').addEventListener('click', () => {
    drawerOpen = false;
    drawer.classList.add('hidden');
    colorBtn.classList.remove('is-tab-open');
    moveBtn.classList.remove('is-tab-open');
  });
  drawer.querySelectorAll('[data-ncert-tab]').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.ncertTab));
  });

  // --- COLOUR ---
  drawer.querySelector('#ncertColorAllBtn').addEventListener('click', async () => {
    await ensureSkeletalVisible();
    recordAction('Colour all bones');
    setAllRegionColors(true, viewer);
    focusRegion('all', viewer);
    syncUI();
  });
  drawer.querySelector('#ncertActualColorBtn').addEventListener('click', async () => {
    await ensureSkeletalVisible();
    recordAction('Reset to actual bone colour');
    setAllRegionColors(false, viewer);
    syncUI();
  });
  drawer.querySelectorAll('[data-toggle-region]').forEach(btn => {
    btn.addEventListener('click', () => toggleRegionColor(btn.dataset.toggleRegion, null, true));
  });
  drawer.querySelectorAll('[data-focus-region]').forEach(el => {
    el.addEventListener('click', async e => {
      e.preventDefault();
      e.stopPropagation();
      await ensureSkeletalVisible();
      focusRegion(el.dataset.focusRegion, viewer);
    });
  });

  const explodeRange = drawer.querySelector('#ncertExplodeRange');
  const explodeResetBtn = drawer.querySelector('#ncertExplodeResetBtn');
  drawer.querySelectorAll('[data-explode-region]').forEach(btn => {
    btn.addEventListener('click', async () => {
      await ensureSkeletalVisible();
      activeExplodeRegion = btn.dataset.explodeRegion;
      syncUI();
      focusRegion(activeExplodeRegion, viewer);
    });
  });
  explodeRange.addEventListener('pointerdown', () => {
    explodeStartSnapshot = {
      hiddenParts: Array.from(state.hiddenParts),
      transparentParts: Array.from(state.transparentParts).map(id => [id, getPartState(id)?.opacity ?? 1]),
      isolatedPart: state.isolatedPart,
      selectedPartId: state.selectedPart?.id || null,
      colorRegions: getRegionColorStates(),
      regionExplodes: getAllExplodeStates()
    };
  });
  explodeRange.addEventListener('input', async e => {
    await ensureSkeletalVisible();
    stopAndResetAnimation(viewer);
    setMovementColorOverrides(null, viewer);
    const pct = Number(e.target.value);
    const regionMeta = EXPLODE_REGIONS.find(r => r.id === activeExplodeRegion);
    drawer.querySelector('#ncertExplodeVal').textContent = `${pct}%`;
    if (pct > 0 && regionMeta && !isRegionColorActive(regionMeta.colorRegion)) {
      setRegionColorMode(regionMeta.colorRegion, true, viewer, false);
    }
    setRegionExplode(activeExplodeRegion, pct / 100, viewer);
    syncUI();
  });
  explodeRange.addEventListener('change', () => {
    if (explodeStartSnapshot) {
      const regionMeta = EXPLODE_REGIONS.find(r => r.id === activeExplodeRegion);
      recordAction(`Separate ${(regionMeta?.label || activeExplodeRegion).toLowerCase()} bones`, explodeStartSnapshot);
      explodeStartSnapshot = null;
    }
  });
  explodeResetBtn.addEventListener('click', async () => {
    await ensureSkeletalVisible();
    recordAction('Reassemble separated bones');
    resetAllExplodes(viewer);
    syncUI();
  });

  drawer.querySelectorAll('[data-region-chip]').forEach(btn => {
    btn.addEventListener('click', async () => {
      await ensureSkeletalVisible();
      const region = btn.dataset.regionChip;
      const id = btn.dataset.partId;
      if (!isRegionColorActive(region)) {
        recordAction(`Colour ${region}`);
        setRegionColorMode(region, true, viewer, false);
        syncUI();
      }
      selectPartById(id, viewer);
      const mesh = getMeshRegistry().get(id);
      if (mesh) focusOnMesh(mesh, viewer, true, 2.8);
    });
  });

  // --- MOVEMENT (WITH SHOW ONLY MOVING BONES + ACCURATE C1/C2 HIGHLIGHTING) ---
  function stopMoveAll() {
    stopAndResetAnimation(viewer);
    setMovementColorOverrides(null, viewer);
    restorePreMoveVisibility();
    focusRegion('all', viewer);
  }
  drawer.querySelector('#ncertAnimResetBtn').addEventListener('click', stopMoveAll);
  moveHud.querySelector('#ncertHudStop').addEventListener('click', stopMoveAll);

  drawer.querySelector('#ncertIsolateMovingToggle').addEventListener('change', e => {
    isolateMovingOnly = !!e.target.checked;
    const cur = getAnimationState().activeMovement;
    if (isolateMovingOnly && cur) {
      applyMovingBonesIsolation(cur);
    } else if (!isolateMovingOnly) {
      restorePreMoveVisibility();
      if (cur) focusRegion('all', viewer);
    }
  });

  let moveCat = 'all';
  function renderMoveList() {
    const items = searchMovements('', moveCat);
    const grid = drawer.querySelector('#ncertAnimGrid');
    const activeId = getAnimationState().activeAnim;
    grid.innerHTML = items.map(m => `
      <button type="button" class="ncert-move-row${m.id === activeId ? ' is-active' : ''}" data-anim-id="${esc(m.id)}" title="${esc(m.note)}">
        <span class="ncert-move-icon">${m.icon}</span>
        <span class="ncert-move-text">
          <strong>${esc(m.name)}</strong>
          <small>${esc(m.joint)}</small>
        </span>
      </button>
    `).join('');
    grid.querySelectorAll('[data-anim-id]').forEach(btn => {
      btn.addEventListener('click', async () => {
        await ensureSkeletalVisible();
        clearGhost();
        const m = NEET_MOVEMENTS.find(x => x.id === btn.dataset.animId);
        if (!m) return;

        const hl = getMovementHighlightColors(m);
        setMovementColorOverrides(hl, viewer);

        startMovement(m, viewer);

        if (isolateMovingOnly) {
          applyMovingBonesIsolation(m);
        } else {
          restorePreMoveVisibility();
          const mode = m.recipe?.mode;
          if (mode === 'yesNod' || mode === 'noShake' || mode === 'headTurn' || mode === 'headTilt') {
            const ids = [];
            getMeshRegistry().forEach((_, id) => {
              if (/^(Frontal|Parietal|Temporal|Occipital|Sphenoid|Ethmoid|Maxilla|Zygomatic|Mandible|Atlas \(C1\)|Axis \(C2\))/.test(id)) ids.push(id);
            });
            focusParts(ids, viewer, mode === 'yesNod' ? new THREE.Vector3(0.95, 0.08, 0.25) : new THREE.Vector3(0.45, 0.35, 0.85), 2.25);
          } else if (mode === 'reflexKnee') {
            focusRegion('lower', viewer);
          } else {
            focusRegion('all', viewer);
          }
        }
      });
    });
  }
  drawer.querySelectorAll('[data-move-cat]').forEach(pill => {
    pill.addEventListener('click', () => {
      moveCat = pill.dataset.moveCat;
      drawer.querySelectorAll('[data-move-cat]').forEach(p => p.classList.toggle('is-active', p === pill));
      renderMoveList();
    });
  });
  drawer.querySelector('#ncertAnimPlayBtn').addEventListener('click', () => toggleAnimationPlay(viewer));
  drawer.querySelector('#ncertSpeedRange').addEventListener('input', e => {
    const s = Number(e.target.value);
    drawer.querySelector('#ncertSpeedVal').textContent = `${s.toFixed(1)}×`;
    setAnimationSpeed(s);
  });

  // --- THEME ---
  themeBtn.addEventListener('click', () => {
    isLightStudio = !isLightStudio;
    document.documentElement.dataset.ncertTheme = isLightStudio ? 'light' : 'dark';
    setSceneBackground(viewer.scene, isLightStudio ? 0xf7f5f0 : 0x0d1117);
    themeBtn.textContent = isLightStudio ? '🌙' : '☀️';
    viewer.render();
  });

  window.addEventListener('ncert:toggle-skull-color', e => {
    const { forceOn, focus } = e.detail || {};
    toggleRegionColor('skull', forceOn ?? null, focus ?? true);
  });
  window.addEventListener('ncert:toggle-region-color', e => {
    const { region, forceOn, focus } = e.detail || {};
    if (region) toggleRegionColor(region, forceOn ?? null, focus ?? true);
  });

  // --- LIVE BACKGROUND PRELOAD STATUS (Drawer subtitle + subtle corner pill) ---
  const preloadPill = document.createElement('div');
  preloadPill.id = 'ncertPreloadPill';
  preloadPill.className = 'ncert-preload-pill hidden';
  preloadPill.innerHTML = `<span class="ncert-preload-dot"></span><span id="ncertPreloadPillText">Preloading systems...</span>`;
  viewerContainer.appendChild(preloadPill);
  const preloadSub = drawer.querySelector('#ncertPreloadSub');
  const preloadPillText = preloadPill.querySelector('#ncertPreloadPillText');
  let preloadHideTimer = null;

  function applyPreloadStatus(detail) {
    if (!detail) return;
    clearTimeout(preloadHideTimer);
    if (detail.done) {
      const okCount = state.loadedSystems.length;
      const allCount = detail.allTotal || 7;
      if (preloadSub) {
        const partCount = Object.keys(state.partsData || {}).length || 755;
        preloadSub.textContent = detail.failed?.length
          ? `${partCount} syllabus parts · ${okCount}/${allCount} systems loaded`
          : `${partCount} syllabus parts · All ${allCount} systems preloaded`;
      }
      preloadPill.classList.remove('hidden');
      preloadPill.classList.add('is-done');
      if (preloadPillText) {
        preloadPillText.textContent = detail.failed?.length
          ? `${okCount}/${allCount} systems ready`
          : `All ${allCount} systems ready`;
      }
      preloadHideTimer = setTimeout(() => preloadPill.classList.add('hidden'), 2600);
      return;
    }
    preloadPill.classList.remove('hidden', 'is-done');
    const stepText = `Loading other systems (${detail.loaded}/${detail.total})...`;
    if (preloadSub) preloadSub.textContent = `Skeleton ready · ${stepText}`;
    if (preloadPillText) preloadPillText.textContent = detail.current ? `Background: ${detail.current} (${detail.loaded}/${detail.total})` : stepText;
  }

  window.addEventListener('ncert:preload-progress', e => applyPreloadStatus(e.detail));
  if (window.__ncertPreloadStatus) applyPreloadStatus(window.__ncertPreloadStatus);

  function stopAutoOrbit() {
    autoOrbitOn = false;
    if (autoOrbitRaf) {
      cancelAnimationFrame(autoOrbitRaf);
      autoOrbitRaf = null;
    }
    const spinBtn = pad.querySelector('#padSpinBtn');
    if (spinBtn) spinBtn.classList.remove('is-active');
  }

  function performTotalReset(animate = true) {
    // Capture one undo snapshot so accidental total reset can still be undone
    recordAction('Total reset to original');

    // 1) Stop animation, movement highlights & moving-bones isolation
    stopAndResetAnimation(viewer);
    setMovementColorOverrides(null, viewer);
    isolateMovingOnly = false;
    preMoveHiddenBackup = null;
    const isoToggle = drawer.querySelector('#ncertIsolateMovingToggle');
    if (isoToggle) isoToggle.checked = false;
    setAnimationSpeed(1);
    const speedRange = drawer.querySelector('#ncertSpeedRange');
    const speedVal = drawer.querySelector('#ncertSpeedVal');
    if (speedRange) speedRange.value = '1';
    if (speedVal) speedVal.textContent = '1.0×';
    moveCat = 'all';
    drawer.querySelectorAll('[data-move-cat]').forEach(p => {
      p.classList.toggle('is-active', p.dataset.moveCat === 'all');
    });
    renderMoveList();

    // 2) Reassemble all separated bones & restore actual bone colours
    resetAllExplodes(viewer);
    activeExplodeRegion = 'skull';
    setAllRegionColors(false, viewer);

    // 3) Stop Move 3D auto-spin
    stopAutoOrbit();

    // 4) Clear selection, ghosting, callout, info panel & footer bar
    clearGhost();
    deselectPart();

    // 5) Restore ONLY Skeletal system (206 bones) at 100% opacity, hide all others silently
    batchPartStates(() => {
      getMeshRegistry().forEach((node, id) => {
        const isSkeletal = node.userData?.system === 'skeletal';
        setPartVisibility(id, isSkeletal);
        if ((getPartState(id)?.opacity ?? 1) !== 1) {
          setPartTransparency(id, 1);
        }
        setPartState(id, { selected: false, opacity: 1 });
      });
    });
    state.transparentParts.clear();
    setIsolatedPart(null);
    notify('partStates', state.partStates);
    notify('allPartsRestored', true);

    // 6) Reset depth slider
    resetDepthSlider();

    // 7) Sync left sidebar system checkboxes & clear active skeleton tree selection
    SYSTEM_IDS.forEach(sysId => {
      const cb = document.querySelector(`#systemsList [data-system-checkbox="${sysId}"]`);
      const isSkel = sysId === 'skeletal';
      if (cb) cb.checked = isSkel;
      const content = document.querySelector(`.system-group[data-system="${sysId}"] .system-group-content`);
      if (content) content.style.display = isSkel ? 'block' : 'none';
    });
    document.querySelectorAll('.sk-tree-btn.is-active').forEach(b => b.classList.remove('is-active'));

    // 8) Clear search input & results dropdown
    const searchInput = document.getElementById('searchInput');
    const searchResults = document.getElementById('searchResults');
    if (searchInput) searchInput.value = '';
    if (searchResults) {
      searchResults.innerHTML = '';
      searchResults.classList.remove('active');
    }

    // 9) Return studio theme to original light studio
    isLightStudio = true;
    document.documentElement.dataset.ncertTheme = 'light';
    setSceneBackground(viewer.scene, 0xf7f5f0);
    themeBtn.textContent = '🌙';

    // 10) Close drawer & reset active header tab states
    drawerOpen = false;
    activeTab = 'colors';
    drawer.classList.add('hidden');
    colorBtn.classList.remove('is-tab-open');
    moveBtn.classList.remove('is-tab-open');
    switchTab('colors');

    // 11) Sync controls, clear saved URL hash/localStorage, return camera to original front view
    syncUI();
    clearSavedState();
    setView('front', viewer, animate).then(() => {
      viewer.render();
      notify('viewReset', true);
    });
  }

  window.addEventListener('ncert:total-reset', e => {
    e.preventDefault();
    performTotalReset(e.detail?.animate ?? true);
  });

  renderMoveList();
  subscribeHistory(syncHistoryUI);
  subscribeAnimation(syncAnimUI);
  syncUI();
}
