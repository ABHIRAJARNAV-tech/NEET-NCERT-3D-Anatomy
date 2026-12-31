// Anchored selection callout: a label pinned to the selected structure with a
// leader line, so the name is tied to a place in the body rather than sitting
// in a side panel the eye has to travel to.
import * as THREE from 'three';
import { state, translate } from '../state/store.js';
import { getStructure, ownMeshesOf } from '../viewer/loadModel.js';

const OFFSET_X = 96;
const OFFSET_Y = -64;
const EDGE_PADDING = 12;

let root = null;
let label = null;
let line = null;
let unsubscribeFrame = null;
let layoutObserver = null;
let anchorWorld = new THREE.Vector3();
let projected = new THREE.Vector3();
let currentPartId = null;
let handlers = {};

function build(container) {
  root = document.createElement('div');
  root.className = 'callout-layer';
  root.innerHTML = `
    <svg class="callout-line" aria-hidden="true"><line x1="0" y1="0" x2="0" y2="0" /></svg>
    <div class="callout" role="status">
      <div class="callout-head">
        <span class="callout-name"></span>
        <button type="button" class="callout-btn callout-close" data-callout="close" aria-label="Close">&times;</button>
      </div>
      <div class="callout-sub hidden"></div>
      <div class="callout-actions">
        <button type="button" class="callout-btn" data-callout="isolate"></button>
        <button type="button" class="callout-btn" data-callout="hide"></button>
      </div>
    </div>
  `;
  container.appendChild(root);

  label = root.querySelector('.callout');
  line = root.querySelector('.callout-line line');

  root.addEventListener('click', event => {
    const action = event.target.closest('[data-callout]')?.dataset.callout;
    if (!action) return;
    event.stopPropagation();
    handlers[action]?.(currentPartId);
  });
}

// The anchor is the centre of the structure's own geometry, which is not the
// same as the node origin for a group of meshes.
function computeAnchor(partId) {
  const meshes = ownMeshesOf(partId);
  if (!meshes.length) {
    const node = getStructure(partId)?.node;
    if (node) node.getWorldPosition(anchorWorld);
    return;
  }

  const box = new THREE.Box3();
  meshes.forEach(mesh => box.expandByObject(mesh));
  box.getCenter(anchorWorld);
}

function getSafeBounds(width, height) {
  let right = width;
  let bottom = height;
  const rootRect = root.getBoundingClientRect();

  const app = document.getElementById('app');
  const infoSidebar = document.getElementById('infoSidebar');
  if (app?.classList.contains('info-open') && infoSidebar) {
    const r = infoSidebar.getBoundingClientRect();
    if (r.width > 0 && r.left < rootRect.right) {
      right = Math.min(right, Math.max(120, r.left - rootRect.left));
    }
  }

  const drawer = document.getElementById('ncertDrawer');
  if (drawer && !drawer.classList.contains('hidden')) {
    const r = drawer.getBoundingClientRect();
    if (window.innerWidth > 768) {
      if (r.width > 0 && r.left < rootRect.right) {
        right = Math.min(right, Math.max(120, r.left - rootRect.left));
      }
    } else if (r.height > 0 && r.top < rootRect.bottom) {
      bottom = Math.min(bottom, Math.max(120, r.top - rootRect.top));
    }
  }

  return { right, bottom };
}

function update() {
  if (!currentPartId || !state.viewer || !root) return;

  const { camera, canvas } = state.viewer;
  projected.copy(anchorWorld).project(camera);

  const width = root.clientWidth || canvas.clientWidth;
  const height = root.clientHeight || canvas.clientHeight;
  const x = (projected.x * 0.5 + 0.5) * width;
  const y = (-projected.y * 0.5 + 0.5) * height;

  // z > 1 means the anchor is behind the camera.
  const behind = projected.z > 1;
  root.classList.toggle('is-hidden', behind);
  if (behind) return;

  const { right: safeRight, bottom: safeBottom } = getSafeBounds(width, height);
  const box = label.getBoundingClientRect();
  let labelX = x + OFFSET_X;
  let labelY = y + OFFSET_Y;

  // If the label would overlap an open right panel, flip it to the left of the anchor.
  if (labelX + box.width + EDGE_PADDING > safeRight) {
    labelX = x - OFFSET_X - box.width;
  }

  const maxX = Math.max(EDGE_PADDING, safeRight - box.width - EDGE_PADDING);
  const maxY = Math.max(EDGE_PADDING, safeBottom - box.height - EDGE_PADDING);
  labelX = Math.min(Math.max(labelX, EDGE_PADDING), maxX);
  labelY = Math.min(Math.max(labelY, EDGE_PADDING), maxY);

  label.style.transform = `translate(${Math.round(labelX)}px, ${Math.round(labelY)}px)`;

  // Attach the leader to whichever side of the label faces the structure.
  const anchorSide = labelX > x ? labelX : labelX + box.width;
  line.setAttribute('x1', x);
  line.setAttribute('y1', y);
  line.setAttribute('x2', anchorSide);
  line.setAttribute('y2', labelY + box.height / 2);
}

function startObservers() {
  if (!unsubscribeFrame && state.viewer?.onFrame) {
    unsubscribeFrame = state.viewer.onFrame(update);
  }
  window.addEventListener('resize', update);
  if (!layoutObserver && typeof MutationObserver !== 'undefined') {
    layoutObserver = new MutationObserver(() => {
      update();
      setTimeout(update, 280);
    });
    const app = document.getElementById('app');
    const drawer = document.getElementById('ncertDrawer');
    if (app) layoutObserver.observe(app, { attributes: true, attributeFilter: ['class'] });
    if (drawer) layoutObserver.observe(drawer, { attributes: true, attributeFilter: ['class'] });
  }
}

function stopObservers() {
  if (unsubscribeFrame) {
    unsubscribeFrame();
    unsubscribeFrame = null;
  }
  window.removeEventListener('resize', update);
  if (layoutObserver) {
    layoutObserver.disconnect();
    layoutObserver = null;
  }
}

export function showCallout(partId, displayName, actions = {}) {
  const container = document.getElementById('viewerContainer');
  if (!container) return;

  if (!root) build(container);
  handlers = actions;
  currentPartId = partId;

  const info = state.partsData?.[partId];
  const nameEl = root.querySelector('.callout-name');
  const subEl = root.querySelector('.callout-sub');
  const fullName = displayName || partId;
  nameEl.textContent = fullName;
  nameEl.title = info?.latinName ? `${fullName} — ${info.latinName}` : fullName;

  if (subEl) {
    const latin = info?.latinName?.trim();
    if (latin && latin.toLowerCase() !== fullName.toLowerCase()) {
      subEl.textContent = latin;
      subEl.classList.remove('hidden');
    } else {
      subEl.textContent = '';
      subEl.classList.add('hidden');
    }
  }

  root.querySelector('[data-callout="isolate"]').textContent = translate('isolate');
  root.querySelector('[data-callout="hide"]').textContent = translate('hide');

  computeAnchor(partId);
  root.classList.remove('is-hidden');
  root.classList.add('is-visible');

  update();
  requestAnimationFrame(update);
  startObservers();
}

export function hideCallout() {
  currentPartId = null;
  if (root) {
    root.classList.remove('is-visible');
  }
  stopObservers();
}
