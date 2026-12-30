// NEET / NCERT 3D Overlay — Single-level unified tabs (Colors | Move | Groups | Menu),
// "Bone Colors" renamed button, "Show Only Moving Bones" isolation mode with true C1/C2 HUD,
// Easy Floating Move Pad (rotate/zoom/auto-spin for desktop & mobile), and exact NCERT tree.
import * as THREE from 'three';
import {
  SKULL_COLOR_GROUPS,
  THORAX_SPINE_COLOR_GROUPS,
  UPPER_LIMB_COLOR_GROUPS,
  LOWER_LIMB_COLOR_GROUPS
} from '../data/ncert.js';
import { NEET_VIEW_MODES } from '../data/neetOnly.js';
import {
  NEET_MOVEMENTS,
  NEET_MOVEMENT_CATEGORIES,
  searchMovements
} from '../data/neetMovements.js';
import { SYSTEM_IDS } from '../data/anatomy.js';
import {
  setRegionColorMode,
  setRegionColorStates,
  setAllRegionColors,
  isRegionColorActive,
  areAllRegionsColored,
  getRegionColorStates,
  setMovementColorOverrides,
  setSkullExplode,
  getSkullExplode,
  focusParts,
  focusRegion
} from '../viewer/skullColors.js';
import {
  GROUP_COLORS,
  isMultiSelectMode,
  setMultiSelectMode,
  getMultiSelected,
  setMultiSelectedParts,
  clearMultiSelection,
  getBoneGroups,
  setBoneGroups,
  createBoneGroup,
  deleteBoneGroup,
  renameBoneGroup,
  toggleBoneGroupColor,
  toggleBoneGroupVisibility,
  selectBoneGroup,
  isolatePartsList,
  hidePartsList,
  subscribeBoneGroups,
  syncGroupColorsToViewer
} from '../viewer/boneGroups.js';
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
import { focusOnMesh } from '../viewer/camera.js';
import { getMeshRegistry, loadModel } from '../viewer/loadModel.js';
import { showSystem, hideSystem, setPartVisibility, setPartTransparency, clearGhost } from '../viewer/visibility.js';
import { state, batchPartStates, notify, getPartState, setPartState, getSystemParts } from '../state/store.js';
import { buildSkeletonTreeElement } from './sidebar.js';

let isLightStudio = true;
let drawerOpen = false;
let activeTab = 'colors';
let pendingGroupColor = GROUP_COLORS[0];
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

const SYS_META = {
  skeletal: 'Bones & Cartilages',
  joints: 'Joints (NCERT)',
  muscular: 'Major Muscles',
  cardiovascular: 'Heart & Vessels',
  lymphatic: 'Lymphoid Organs',
  nervous: 'Brain, Eye & Ear',
  visceral: 'Organs (Dig/Resp/Excr)'
};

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
        multiSelected: getMultiSelected(),
        colorRegions: getRegionColorStates(),
        skullExplode: getSkullExplode(),
        groups: getBoneGroups()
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

      setBoneGroups(snap.groups || [], viewer);
      setRegionColorStates(snap.colorRegions, viewer);
      setSkullExplode(snap.skullExplode || 0, viewer);

      if (snap.multiSelected?.length) setMultiSelectedParts(snap.multiSelected, viewer);
      else clearMultiSelection(viewer);

      if (snap.selectedPartId) selectPartById(snap.selectedPartId, viewer);
      else deselectPart();
      syncUI();
      viewer.render();
    }
  });
  initHistoryShortcuts();

  // --- CLEAN HEADER BUTTONS (NO LANGUAGE DROPDOWN, BETTER NAMES, DIRECT TABS) ---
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
  colorBtn.innerHTML = `<span class="ncert-wheel"></span><span class="ncert-btn-label">Bone Colors</span>`;

  const moveBtn = document.createElement('button');
  moveBtn.id = 'ncertMoveBtn';
  moveBtn.type = 'button';
  moveBtn.className = 'ncert-header-btn';
  moveBtn.title = 'Accurate NCERT Movements & Reflexes';
  moveBtn.innerHTML = `<span class="ncert-btn-label">Move</span>`;

  const groupsBtn = document.createElement('button');
  groupsBtn.id = 'ncertGroupsBtn';
  groupsBtn.type = 'button';
  groupsBtn.className = 'ncert-header-btn';
  groupsBtn.title = 'Easy Multi-Bone Grouping (Laptop & Mobile)';
  groupsBtn.innerHTML = `<span class="ncert-btn-label">Groups</span>`;

  const menuBtn = document.createElement('button');
  menuBtn.id = 'ncertDrawerBtn';
  menuBtn.type = 'button';
  menuBtn.className = 'ncert-header-btn';
  menuBtn.title = 'NCERT Axial / Appendicular Menu & Systems';
  menuBtn.innerHTML = `<span class="ncert-btn-label">Menu</span>`;

  const themeBtn = document.createElement('button');
  themeBtn.id = 'ncertThemeBtn';
  themeBtn.type = 'button';
  themeBtn.className = 'btn-icon';
  themeBtn.title = 'Toggle Light / Dark studio';
  themeBtn.textContent = '🌙';

  headerRight.prepend(themeBtn);
  headerRight.prepend(menuBtn);
  headerRight.prepend(groupsBtn);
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

  // Keep pad compact/collapsed on small phones by default so canvas stays spacious
  if (window.innerWidth <= 768) {
    pad.classList.add('is-collapsed');
  }
  pad.querySelector('#padToggleBtn').addEventListener('click', () => {
    pad.classList.toggle('is-collapsed');
  });

  // Smooth press-and-hold controls for easy orbiting/zooming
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
      focusParts(ids, viewer, new THREE.Vector3(0.95, 0.12, 0.45), 1.55);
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

  // --- UNIFIED SINGLE-LEVEL TABBED DRAWER ---
  const drawer = document.createElement('aside');
  drawer.id = 'ncertDrawer';
  drawer.className = 'ncert-drawer hidden';
  drawer.innerHTML = `
    <div class="ncert-drawer-head">
      <div>
        <h3>NEET / NCERT 3D Atlas</h3>
        <div class="ncert-sub">553 syllabus parts · All 7 systems preloaded</div>
      </div>
      <button type="button" class="ncert-close" id="ncertDrawerClose" aria-label="Close">×</button>
    </div>

    <div class="ncert-tabs" role="tablist">
      <button type="button" class="ncert-tab is-active" data-ncert-tab="colors" role="tab">Colors</button>
      <button type="button" class="ncert-tab" data-ncert-tab="move" role="tab">Move</button>
      <button type="button" class="ncert-tab" data-ncert-tab="groups" role="tab">Groups</button>
      <button type="button" class="ncert-tab" data-ncert-tab="menu" role="tab">Menu</button>
    </div>

    <div class="ncert-drawer-body">
      <!-- TAB: BONE COLORS -->
      <div class="ncert-tab-panel" data-ncert-panel="colors">
        <div class="ncert-controls-box">
          <div class="ncert-toggle-row">
            <button type="button" class="ncert-pill" id="ncertColorAllBtn">Color All Bones</button>
            <button type="button" class="ncert-pill" id="ncertActualColorBtn">Actual Color</button>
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
          <label class="ncert-slider-label">
            <span>Separate Skull Bones <strong id="ncertExplodeVal">0%</strong></span>
            <input type="range" id="ncertExplodeRange" min="0" max="100" value="0" />
          </label>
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

      <!-- TAB: MOVE (ACCURATE C1/C2 + SHOW ONLY MOVING BONES) -->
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

      <!-- TAB: GROUPS (EASY ON BOTH LAPTOP & MOBILE) -->
      <div class="ncert-tab-panel hidden" data-ncert-panel="groups">
        <div class="ncert-controls-box">
          <button type="button" class="ncert-pill ncert-big-btn" id="ncertMultiModeBtn">Tap to Select Multiple Bones: OFF</button>
          <div class="ncert-hint">On <strong>mobile</strong>: tap bones directly after turning this ON. On <strong>laptop</strong>: toggle ON or hold <kbd>Shift</kbd> + Click.</div>
          <div id="ncertMultiSummary" class="ncert-multi-summary">0 bones selected</div>
          <div id="ncertMultiChips" class="ncert-selected-chips"></div>
          <input type="text" id="ncertGroupNameInput" class="ncert-input" placeholder="Group name (e.g. Knee Joint)" maxlength="48" />
          <div class="ncert-swatch-picker" id="ncertGroupColorPicker">
            ${GROUP_COLORS.map((c, i) => `
              <button type="button" class="ncert-color-dot${i === 0 ? ' is-active' : ''}" data-group-color="${c}" style="background:${c}" aria-label="Color ${c}"></button>
            `).join('')}
          </div>
          <div class="ncert-toggle-row">
            <button type="button" class="ncert-pill is-accent" id="ncertCreateGroupBtn">Save Group</button>
            <button type="button" class="ncert-pill" id="ncertIsolateMultiBtn">Isolate</button>
          </div>
          <div class="ncert-toggle-row">
            <button type="button" class="ncert-pill" id="ncertHideMultiBtn">Hide Selected</button>
            <button type="button" class="ncert-pill" id="ncertMultiClearBtn">Clear</button>
          </div>
        </div>
        <div class="ncert-section-title">Saved Groups (<span id="ncertGroupCount">0</span>)</div>
        <div id="ncertSavedGroupsList" class="ncert-groups-list"></div>
      </div>

      <!-- TAB: MENU (EXACT AXIAL/APPENDICULAR TREE + ONE-CLICK NEET SYSTEMS) -->
      <div class="ncert-tab-panel hidden" data-ncert-panel="menu">
        <div id="ncertMenuTreeHost"></div>
        <div class="ncert-controls-box">
          <div class="ncert-section-title">Other Preloaded NEET Systems</div>
          <div class="ncert-chip-grid" id="ncertViewModesGrid">
            ${NEET_VIEW_MODES.map(m => `
              <button type="button" class="ncert-pill" data-view-mode="${m.id}">${esc(m.label)}</button>
            `).join('')}
          </div>
          <div id="ncertSysStatusMsg" class="ncert-hint">All 7 systems preloaded — switches instantaneously.</div>
        </div>
        <div id="ncertSysList" class="ncert-sys-list"></div>
      </div>
    </div>
  `;
  viewerContainer.appendChild(drawer);

  // Mount clickable exact NCERT Skeleton Tree directly inside Menu tab too!
  const treeHost = drawer.querySelector('#ncertMenuTreeHost');
  if (treeHost) treeHost.appendChild(buildSkeletonTreeElement(viewer));

  syncGroupColorsToViewer(viewer);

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
    groupsBtn.classList.toggle('is-tab-open', drawerOpen && tab === 'groups');
    menuBtn.classList.toggle('is-tab-open', drawerOpen && tab === 'menu');
    if (tab === 'menu') renderSysList();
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

  function syncGroupsUI() {
    const multiOn = isMultiSelectMode();
    const multiBtn = drawer.querySelector('#ncertMultiModeBtn');
    if (multiBtn) {
      multiBtn.classList.toggle('is-active', multiOn);
      multiBtn.textContent = multiOn ? 'Multi-Select ON (Tap Bones!)' : 'Tap to Select Multiple Bones: OFF';
    }
    const sel = getMultiSelected();
    drawer.querySelector('#ncertMultiSummary').textContent = `${sel.length} bone${sel.length === 1 ? '' : 's'} selected`;
    drawer.querySelector('#ncertCreateGroupBtn').disabled = sel.length === 0;
    drawer.querySelector('#ncertIsolateMultiBtn').disabled = sel.length === 0;
    drawer.querySelector('#ncertHideMultiBtn').disabled = sel.length === 0;
    drawer.querySelector('#ncertMultiClearBtn').disabled = sel.length === 0;

    const chips = drawer.querySelector('#ncertMultiChips');
    chips.innerHTML = sel.map(id => `
      <span class="ncert-sel-chip">${esc(id)}<button type="button" data-unselect-part="${esc(id)}" aria-label="Remove">×</button></span>
    `).join('');
    chips.querySelectorAll('[data-unselect-part]').forEach(btn => {
      btn.addEventListener('click', () => {
        recordAction('Remove from selection');
        setMultiSelectedParts(getMultiSelected().filter(x => x !== btn.dataset.unselectPart), viewer);
      });
    });

    const list = getBoneGroups();
    drawer.querySelector('#ncertGroupCount').textContent = String(list.length);
    const wrap = drawer.querySelector('#ncertSavedGroupsList');
    if (!list.length) {
      wrap.innerHTML = `<div class="ncert-empty">No saved groups yet. Turn Multi-Select ON, tap 2+ bones, and click <strong>Save Group</strong>.</div>`;
      return;
    }
    wrap.innerHTML = list.map(g => `
      <div class="ncert-group-card" data-group-id="${esc(g.id)}">
        <div class="ncert-group-head">
          <span class="ncert-swatch" style="background:${esc(g.color)}"></span>
          <strong class="ncert-group-name">${esc(g.name)}</strong>
          <span class="ncert-group-badge">${g.parts.length}</span>
        </div>
        <div class="ncert-group-actions">
          <button type="button" data-grp-act="select">Select</button>
          <button type="button" data-grp-act="isolate">Isolate</button>
          <button type="button" data-grp-act="vis">${g.visible ? 'Hide' : 'Show'}</button>
          <button type="button" data-grp-act="color" class="${g.colorized ? 'is-on' : ''}">Color</button>
          <button type="button" data-grp-act="rename">Rename</button>
          <button type="button" data-grp-act="delete" class="is-danger">Delete</button>
        </div>
      </div>
    `).join('');
    wrap.querySelectorAll('.ncert-group-card').forEach(card => {
      const gid = card.dataset.groupId;
      const g = list.find(item => item.id === gid);
      if (!g) return;
      card.querySelectorAll('[data-grp-act]').forEach(btn => {
        btn.addEventListener('click', () => {
          const act = btn.dataset.grpAct;
          if (act === 'select') { recordAction(`Select group ${g.name}`); selectBoneGroup(gid, viewer, true); }
          else if (act === 'isolate') { recordAction(`Isolate group ${g.name}`); isolatePartsList(g.parts, viewer); }
          else if (act === 'vis') { recordAction(`${g.visible ? 'Hide' : 'Show'} group ${g.name}`); toggleBoneGroupVisibility(gid, viewer); }
          else if (act === 'color') { recordAction(`Toggle color for ${g.name}`); toggleBoneGroupColor(gid, viewer); }
          else if (act === 'rename') {
            const nextName = window.prompt('Rename group:', g.name);
            if (nextName && nextName.trim()) { recordAction(`Rename group ${g.name}`); renameBoneGroup(gid, nextName); }
          } else if (act === 'delete') { recordAction(`Delete group ${g.name}`); deleteBoneGroup(gid, viewer); }
        });
      });
    });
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
    const pct = Math.round(getSkullExplode() * 100);
    drawer.querySelector('#ncertExplodeRange').value = String(pct);
    drawer.querySelector('#ncertExplodeVal').textContent = `${pct}%`;
    syncGroupsUI();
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
    recordAction(`${next ? 'Color' : 'Uncolor'} ${region}`);
    setRegionColorMode(region, next, viewer, next && focus);
    if (next) openDrawer('colors');
    syncUI();
  }

  function toggleHeaderTab(tab) {
    if (drawerOpen && activeTab === tab) {
      drawerOpen = false;
      drawer.classList.add('hidden');
      switchTab(tab);
      return;
    }
    openDrawer(tab);
  }

  undoBtn.addEventListener('click', () => undo());
  redoBtn.addEventListener('click', () => redo());
  colorBtn.addEventListener('click', () => toggleHeaderTab('colors'));
  moveBtn.addEventListener('click', () => toggleHeaderTab('move'));
  groupsBtn.addEventListener('click', () => toggleHeaderTab('groups'));
  menuBtn.addEventListener('click', () => toggleHeaderTab('menu'));

  drawer.querySelector('#ncertDrawerClose').addEventListener('click', () => {
    drawerOpen = false;
    drawer.classList.add('hidden');
    colorBtn.classList.remove('is-tab-open');
    moveBtn.classList.remove('is-tab-open');
    groupsBtn.classList.remove('is-tab-open');
    menuBtn.classList.remove('is-tab-open');
  });
  drawer.querySelectorAll('[data-ncert-tab]').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.ncertTab));
  });

  // --- COLORS ---
  drawer.querySelector('#ncertColorAllBtn').addEventListener('click', async () => {
    await ensureSkeletalVisible();
    recordAction('Color all bones');
    setAllRegionColors(true, viewer);
    focusRegion('all', viewer);
    syncUI();
  });
  drawer.querySelector('#ncertActualColorBtn').addEventListener('click', async () => {
    await ensureSkeletalVisible();
    recordAction('Reset to actual bone color');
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
  explodeRange.addEventListener('pointerdown', () => {
    explodeStartSnapshot = {
      hiddenParts: Array.from(state.hiddenParts),
      transparentParts: Array.from(state.transparentParts).map(id => [id, getPartState(id)?.opacity ?? 1]),
      isolatedPart: state.isolatedPart,
      selectedPartId: state.selectedPart?.id || null,
      multiSelected: getMultiSelected(),
      colorRegions: getRegionColorStates(),
      skullExplode: getSkullExplode(),
      groups: getBoneGroups()
    };
  });
  explodeRange.addEventListener('input', async e => {
    await ensureSkeletalVisible();
    stopAndResetAnimation(viewer);
    setMovementColorOverrides(null, viewer);
    const pct = Number(e.target.value);
    drawer.querySelector('#ncertExplodeVal').textContent = `${pct}%`;
    if (pct > 0 && !isRegionColorActive('skull')) {
      setRegionColorMode('skull', true, viewer, false);
      syncUI();
    }
    setSkullExplode(pct / 100, viewer);
  });
  explodeRange.addEventListener('change', () => {
    if (explodeStartSnapshot) {
      recordAction('Explode skull bones', explodeStartSnapshot);
      explodeStartSnapshot = null;
    }
  });

  drawer.querySelectorAll('[data-region-chip]').forEach(btn => {
    btn.addEventListener('click', async () => {
      await ensureSkeletalVisible();
      const region = btn.dataset.regionChip;
      const id = btn.dataset.partId;
      if (!isRegionColorActive(region)) {
        recordAction(`Color ${region}`);
        setRegionColorMode(region, true, viewer, false);
        syncUI();
      }
      selectPartById(id, viewer);
      const mesh = getMeshRegistry().get(id);
      if (mesh) focusOnMesh(mesh, viewer, true, 2.8);
    });
  });

  // --- MOVE (WITH SHOW ONLY MOVING BONES + ACCURATE C1/C2 HIGHLIGHTING) ---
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

        // Highlight C1 (red-pink), C2 (amber), and Occipital (emerald) during Yes/No movements!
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

  // --- GROUPS ---
  drawer.querySelector('#ncertMultiModeBtn').addEventListener('click', () => {
    setMultiSelectMode(!isMultiSelectMode(), viewer);
  });
  drawer.querySelector('#ncertMultiClearBtn').addEventListener('click', () => {
    if (!getMultiSelected().length) return;
    recordAction('Clear multi-selection');
    clearMultiSelection(viewer);
  });
  drawer.querySelectorAll('[data-group-color]').forEach(dot => {
    dot.addEventListener('click', () => {
      pendingGroupColor = dot.dataset.groupColor;
      drawer.querySelectorAll('[data-group-color]').forEach(d => d.classList.toggle('is-active', d === dot));
    });
  });
  drawer.querySelector('#ncertCreateGroupBtn').addEventListener('click', () => {
    const input = drawer.querySelector('#ncertGroupNameInput');
    if (!getMultiSelected().length) return;
    recordAction('Create bone group');
    createBoneGroup(input?.value, pendingGroupColor, viewer);
    if (input) input.value = '';
  });
  drawer.querySelector('#ncertIsolateMultiBtn').addEventListener('click', () => {
    const sel = getMultiSelected();
    if (!sel.length) return;
    recordAction('Isolate selected');
    isolatePartsList(sel, viewer);
  });
  drawer.querySelector('#ncertHideMultiBtn').addEventListener('click', () => {
    const sel = getMultiSelected();
    if (!sel.length) return;
    recordAction('Hide selected');
    hidePartsList(sel);
    clearMultiSelection(viewer);
  });

  // --- MENU (EXACT SYSTEMS + PRELOADED INSTANT SWITCHING) ---
  function renderSysList() {
    const wrap = drawer.querySelector('#ncertSysList');
    if (!wrap) return;
    wrap.innerHTML = SYSTEM_IDS.map(sysId => {
      const count = getSystemParts(sysId).length;
      const loaded = state.loadedSystems.includes(sysId);
      return `
        <button type="button" class="ncert-sys-row${loaded ? ' is-loaded' : ''}" data-load-sys="${sysId}">
          <span>${esc(SYS_META[sysId] || sysId)} <small>(${count})</small></span>
          <em>${loaded ? 'Ready' : 'Load'}</em>
        </button>
      `;
    }).join('');
    wrap.querySelectorAll('[data-load-sys]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const sysId = btn.dataset.loadSys;
        await loadModel(sysId, viewer);
        showSystem(sysId);
        const cb = document.querySelector(`#systemsList [data-system-checkbox="${sysId}"]`);
        if (cb) cb.checked = true;
        renderSysList();
      });
    });
  }

  drawer.querySelectorAll('[data-view-mode]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const mode = NEET_VIEW_MODES.find(m => m.id === btn.dataset.viewMode);
      if (!mode) return;
      stopMoveAll();
      const keep = new Set(mode.systems);
      SYSTEM_IDS.forEach(sysId => {
        if (keep.has(sysId)) showSystem(sysId);
        else hideSystem(sysId);
        const cb = document.querySelector(`#systemsList [data-system-checkbox="${sysId}"]`);
        if (cb) cb.checked = keep.has(sysId);
      });
      renderSysList();
      focusRegion('all', viewer);
      drawer.querySelector('#ncertSysStatusMsg').textContent = `Showing ${mode.label}.`;
    });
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
  window.addEventListener('ncert:open-groups-tab', () => {
    if (!drawerOpen) openDrawer('groups');
    else switchTab('groups');
  });

  renderMoveList();
  renderSysList();
  subscribeHistory(syncHistoryUI);
  subscribeBoneGroups(syncGroupsUI);
  subscribeAnimation(syncAnimUI);
  syncUI();
}
