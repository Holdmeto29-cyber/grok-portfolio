'use strict';

/*
 * This dataset was written for the portfolio demo.
 * Candidate lists are fixed fixtures. The browser never discovers files.
 */
const libraries = [
  {
    id: 'midnight-felt',
    name: 'Midnight Felt',
    ecosystem: 'Kontakt',
    recordedVolume: 'Archive Drive',
    candidateVolumes: ['Studio SSD'],
  },
  {
    id: 'harbor-nylon',
    name: 'Harbor Nylon',
    ecosystem: 'Ample Sound',
    recordedVolume: 'Archive Drive',
    candidateVolumes: ['Studio SSD', 'Backup Clone'],
  },
  {
    id: 'northline-brass',
    name: 'Northline Brass',
    ecosystem: 'Kontakt',
    recordedVolume: 'Archive Drive',
    candidateVolumes: [],
  },
  {
    id: 'fieldstone-strings',
    name: 'Fieldstone Strings',
    ecosystem: 'Kontakt',
    recordedVolume: 'Archive Drive',
    candidateVolumes: ['Studio SSD'],
  },
  {
    id: 'daybreak-bass',
    name: 'Daybreak Bass',
    ecosystem: 'Ample Sound',
    recordedVolume: 'Archive Drive',
    candidateVolumes: ['Studio SSD', 'Session Copy'],
  },
  {
    id: 'glasswood-keys',
    name: 'Glasswood Keys',
    ecosystem: 'Kontakt',
    recordedVolume: 'Archive Drive',
    candidateVolumes: ['Studio SSD'],
  },
];

const states = {
  matched: { label: 'One candidate', icon: 'check' },
  review: { label: 'Multiple candidates', icon: 'branch' },
  missing: { label: 'No candidate', icon: 'minus' },
};

const icons = {
  kontakt: 'M3 12h3l2-5 3 10 3-12 2 7h5',
  ample: 'M9 4h6m-3 0v8m0 0a4 4 0 1 0 4 4m-4-4a4 4 0 0 1 4 4m-7 3 1-1',
  arrow: 'm10 7 5 5-5 5',
  check: 'm5 12 4 4L19 6',
  branch: 'M6 4v15m0-7h8a4 4 0 0 0 4-4V5m-3 2 3-3 3 3',
  minus: 'M5 12h14',
  folder: 'M3 7h7l2 2h9v11H3z',
  close: 'm7 7 10 10M17 7 7 17',
};

const ui = {
  search: document.querySelector('#search-input'),
  filters: document.querySelector('#status-filters'),
  rows: document.querySelector('#library-rows'),
  results: document.querySelector('#result-count'),
  empty: document.querySelector('#inventory-empty'),
  selected: document.querySelector('#selected-library'),
  previewTitle: document.querySelector('#preview-title'),
  previewCount: document.querySelector('#preview-count'),
  previewList: document.querySelector('#preview-list'),
  reset: document.querySelector('#reset-demo'),
  announce: document.querySelector('#announce'),
  total: document.querySelector('#total-count'),
  matched: document.querySelector('#matched-count'),
  review: document.querySelector('#review-count'),
  missing: document.querySelector('#missing-count'),
};

let activeFilter = 'all';
let selectedId = libraries[0].id;
const chosenCandidates = new Map();
const stagedChanges = new Map();
const records = new Map(libraries.map((record) => [record.id, record]));

function statusOf(record) {
  if (record.candidateVolumes.length === 0) return 'missing';
  return record.candidateVolumes.length === 1 ? 'matched' : 'review';
}

function fixturePath(record, volume) {
  return '/DEMO/' + volume + '/' + record.ecosystem + '/' + record.name;
}

function create(tag, className, content) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (content !== undefined) element.textContent = content;
  return element;
}

function icon(name) {
  const shape = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  shape.setAttribute('viewBox', '0 0 24 24');
  shape.setAttribute('fill', 'none');
  shape.setAttribute('stroke', 'currentColor');
  shape.setAttribute('stroke-width', '1.7');
  shape.setAttribute('stroke-linecap', 'round');
  shape.setAttribute('stroke-linejoin', 'round');
  shape.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(shape.namespaceURI, 'path');
  path.setAttribute('d', icons[name]);
  shape.append(path);
  return shape;
}

function recordIcon(record, className) {
  const ecosystem = record.ecosystem === 'Kontakt' ? 'kontakt' : 'ample';
  const mark = create('span', className + ' is-' + ecosystem);
  mark.append(icon(ecosystem));
  return mark;
}

function makeStatusChip(status) {
  const chip = create('span', 'status-chip is-' + status);
  chip.append(icon(states[status].icon), document.createTextNode(states[status].label));
  return chip;
}

function makeRow(record) {
  const row = create('tr', 'library-row');
  row.dataset.id = record.id;
  const identity = create('th');
  identity.scope = 'row';
  const button = create('button', 'library-button library-identity');
  button.type = 'button';
  const label = create('span', 'library-label');
  label.append(
    create('span', 'library-name', record.name),
    document.createTextNode(' '),
    create('span', 'library-ecosystem', record.ecosystem),
  );
  button.append(recordIcon(record, 'library-icon'), label);
  identity.append(button);

  const status = create('td');
  status.append(makeStatusChip(statusOf(record)));
  const location = create('td');
  const path = fixturePath(record, record.recordedVolume);
  const pathLabel = create('span', 'recorded-path', path);
  pathLabel.title = path;
  location.append(pathLabel);
  const action = create('td');
  const arrow = create('span', 'row-arrow');
  arrow.append(icon('arrow'));
  action.append(arrow);
  row.append(identity, status, location, action);
  return row;
}

function drawActiveRow() {
  for (const row of ui.rows.children) {
    const isSelected = row.dataset.id === selectedId;
    row.classList.toggle('is-selected', isSelected);
    const button = row.querySelector('.library-button');
    if (isSelected) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  }
}

function renderInventory() {
  const query = ui.search.value.trim().toLowerCase();
  const visibleRecords = libraries.filter((record) => {
    if (activeFilter !== 'all' && statusOf(record) !== activeFilter) return false;
    const volumes = [record.recordedVolume, ...record.candidateVolumes];
    const searchable = [record.name, record.ecosystem, ...volumes.map((volume) => fixturePath(record, volume))];
    return searchable.some((entry) => entry.toLowerCase().includes(query));
  });

  if (!visibleRecords.some((record) => record.id === selectedId)) {
    selectedId = visibleRecords[0]?.id;
  }
  ui.rows.replaceChildren(...visibleRecords.map(makeRow));
  ui.empty.hidden = visibleRecords.length > 0;
  ui.results.textContent = 'Showing ' + visibleRecords.length + ' of ' + libraries.length + ' libraries';
  for (const button of ui.filters.querySelectorAll('[data-filter]')) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === activeFilter));
  }
  drawActiveRow();
  renderSelection();
}

function makeLocation(label, record, volume, proposed = false) {
  const block = create('div', 'location-block' + (proposed ? ' is-proposed' : ''));
  const eyebrow = create('span', 'location-label', label);
  block.append(eyebrow);
  if (volume) {
    block.append(create('strong', 'location-name', volume), create('small', 'location-path', fixturePath(record, volume)));
  } else {
    block.append(create('strong', 'location-name', '—'), create('small', 'location-path', 'No location selected'));
  }
  return block;
}

function makeCandidates(record, chosen) {
  const group = create('fieldset', 'candidate-group');
  const legend = create('legend', 'location-label', 'Candidate locations');
  group.append(legend);
  record.candidateVolumes.forEach((volume, index) => {
    const label = create('label', 'candidate-option');
    const radio = create('input');
    radio.type = 'radio';
    radio.name = 'candidate-location';
    radio.value = String(index);
    radio.checked = chosen === index;
    const text = create('span', 'candidate-copy');
    text.append(create('strong', '', volume), create('small', '', fixturePath(record, volume)));
    label.append(radio, text);
    group.append(label);
  });
  return group;
}

function renderSelection() {
  const record = records.get(selectedId);
  if (!record) {
    ui.selected.replaceChildren(create('p', 'detail-note', 'No library in view. Change your search or filter to select a record.'));
    return;
  }

  const status = statusOf(record);
  const chosen = status === 'matched' ? 0 : chosenCandidates.get(record.id);
  const volume = record.candidateVolumes[chosen];
  const heading = create('div', 'selection-heading');
  const copy = create('div', 'selection-copy');
  copy.append(create('h3', '', record.name), create('p', 'selection-meta', record.ecosystem));
  heading.append(recordIcon(record, 'selection-icon'), copy, makeStatusChip(status));

  const notes = {
    matched: 'One location is available for review in this simulation.',
    review: 'More than one candidate is available. Choose a location to preview a change.',
    missing: 'No candidate is available. The recorded location stays unchanged in the preview.',
  };
  const note = create('p', 'detail-note is-' + status, notes[status]);
  const compare = create('div', 'location-compare');
  const arrow = create('span', 'compare-arrow');
  arrow.append(icon('arrow'));
  compare.append(makeLocation('Recorded location', record, record.recordedVolume), arrow, makeLocation('Proposed location', record, volume, true));
  const footer = create('div', 'selection-footer');
  const isStaged = stagedChanges.has(record.id);
  const isCurrent = isStaged && stagedChanges.get(record.id) === chosen;
  const action = create('button', 'primary-button');
  action.type = 'button';
  action.dataset.stage = record.id;
  action.disabled = volume === undefined || isCurrent;
  action.textContent = isCurrent ? 'In preview' : isStaged ? 'Update preview' : 'Add to preview';
  footer.append(action, create('span', 'preview-only', 'Preview only'));

  const content = [heading, note, compare];
  if (status === 'review') content.push(makeCandidates(record, chosen));
  content.push(footer);
  ui.selected.replaceChildren(...content);
}

function renderPreview() {
  ui.previewCount.textContent = String(stagedChanges.size);
  if (!stagedChanges.size) {
    ui.previewList.replaceChildren(create('p', 'preview-empty', 'Select a library to review, then add a candidate location to this preview.'));
    return;
  }

  const entries = [];
  for (const [id, choice] of stagedChanges) {
    const record = records.get(id);
    const entry = create('article', 'preview-entry');
    const copy = create('div', 'preview-entry-copy');
    copy.append(create('strong', 'preview-file', record.name));
    const from = fixturePath(record, record.recordedVolume);
    const to = fixturePath(record, record.candidateVolumes[choice]);
    const paths = create('dl', 'preview-path');
    paths.append(create('dt', '', 'From'), create('dd', '', from), create('dt', '', 'To'), create('dd', '', to));
    copy.append(paths);

    const remove = create('button', 'remove-preview');
    remove.type = 'button';
    remove.dataset.unstage = id;
    remove.setAttribute('aria-label', 'Remove ' + record.name + ' from preview');
    remove.title = 'Remove from preview';
    remove.append(icon('close'));
    entry.append(copy, remove);
    entries.push(entry);
  }
  ui.previewList.replaceChildren(...entries);
}

function announce(message) {
  ui.announce.textContent = message;
}

function focusPreview() {
  ui.previewTitle.tabIndex = -1;
  ui.previewTitle.focus();
}

ui.search.addEventListener('input', renderInventory);

ui.filters.addEventListener('click', (event) => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  activeFilter = button.dataset.filter;
  renderInventory();
});

ui.rows.addEventListener('click', (event) => {
  const row = event.target.closest('.library-row');
  if (!row) return;
  selectedId = row.dataset.id;
  drawActiveRow();
  renderSelection();
  if (window.matchMedia('(max-width: 1060px)').matches) {
    ui.selected.scrollIntoView({ block: 'start' });
  }
});

ui.selected.addEventListener('change', (event) => {
  if (!event.target.matches('input[name="candidate-location"]')) return;
  const choice = Number(event.target.value);
  chosenCandidates.set(selectedId, choice);
  renderSelection();
  ui.selected.querySelector('input:checked')?.focus({ preventScroll: true });
});

ui.selected.addEventListener('click', (event) => {
  const button = event.target.closest('[data-stage]');
  if (!button || button.disabled) return;
  const record = records.get(button.dataset.stage);
  const choice = statusOf(record) === 'matched' ? 0 : chosenCandidates.get(record.id);
  if (!record.candidateVolumes[choice]) return;
  stagedChanges.set(record.id, choice);
  renderSelection();
  renderPreview();
  announce(record.name + ' is in the change preview.');
  focusPreview();
});

ui.previewList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-unstage]');
  if (!button) return;
  const id = button.dataset.unstage;
  stagedChanges.delete(id);
  renderSelection();
  renderPreview();
  announce(records.get(id).name + ' was removed from the change preview.');
  const nextButton = ui.previewList.querySelector('button');
  if (nextButton) nextButton.focus();
  else focusPreview();
});

ui.reset.addEventListener('click', () => {
  stagedChanges.clear();
  chosenCandidates.clear();
  activeFilter = 'all';
  selectedId = libraries[0].id;
  ui.search.value = '';
  renderInventory();
  renderPreview();
  announce('The demo has been reset.');
});

const totals = { matched: 0, review: 0, missing: 0 };
for (const record of libraries) totals[statusOf(record)] += 1;
ui.total.textContent = String(libraries.length);
for (const status of Object.keys(totals)) ui[status].textContent = String(totals[status]);
renderInventory();
renderPreview();
