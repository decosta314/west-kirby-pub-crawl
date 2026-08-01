const STORAGE_KEY = 'west-kirby-pub-crawl-state-v1';
const stationData = [
  { id: 'west-kirby', line: 'West Kirby', pub: 'West Kirby Tap', time: '2 min', type: 'pub', notes: 'Start with the classic seaside welcome.' },
  { id: 'hoylake', line: 'Hoylake', pub: '21st Amendment', time: '2 min', type: 'pub', notes: 'A lively stop for a quick first round.' },
  { id: 'manor-road', line: 'Manor Road', pub: 'The Black Toad', time: '9 min', type: 'pub', notes: 'Great for a longer pause and a hearty pint.' },
  { id: 'meols', line: 'Meols', pub: 'The Railway', time: '2 min', type: 'pub', notes: 'A cosy railway-side favourite.' },
  { id: 'moreton', line: 'Moreton', pub: 'Farmers Arms', time: '5 min', type: 'pub', notes: 'Classic local atmosphere.' },
  { id: 'leasowe', line: 'Leasowe', pub: 'Joker Station', time: '—', type: 'joker', notes: 'A playful wildcard stop.' },
  { id: 'bidston', line: 'Bidston', pub: 'Joker Station', time: '—', type: 'joker', notes: 'Swap in a surprise stop here.' },
  { id: 'birkenhead-north', line: 'Birkenhead North', pub: 'Joker Station', time: '—', type: 'joker', notes: 'Keep the mood light and flexible.' },
  { id: 'birkenhead-park', line: 'Birkenhead Park', pub: 'The Myrtle', time: '6 min', type: 'pub', notes: 'A polished stop for a relaxed pint.' },
  { id: 'conway-park', line: 'Conway Park', pub: 'Future Yard', time: 'Beer Festival', type: 'pub', notes: 'Festival energy and a special badge.' },
  { id: 'hamilton-square', line: 'Hamilton Square', pub: 'Gallaghers', time: '—', type: 'pub', notes: 'A classic city stop.' },
  { id: 'james-street', line: 'James Street', pub: 'Captain Alexander', time: '—', type: 'pub', notes: 'A strong finish before the city centre.' },
  { id: 'moorfields', line: 'Moorfields', pub: 'Dale Street Social', time: '—', type: 'pub', notes: 'A modern social stop.' },
  { id: 'lime-street', line: 'Lime Street', pub: 'The Vines', time: '—', type: 'pub', notes: 'A proper final stretch venue.' },
  { id: 'liverpool-central', line: 'Liverpool Central', pub: 'Roscoe Head', time: '—', type: 'pub', notes: 'Finish with swagger.' }
];

const state = loadState();
const stationList = document.getElementById('station-list');
const progressValue = document.getElementById('progress-value');
const progressFill = document.getElementById('progress-fill');
const completionDetail = document.getElementById('completion-detail');
const leaderboardList = document.getElementById('leaderboard-list');
const bestPub = document.getElementById('best-pub');
const worstPub = document.getElementById('worst-pub');
const averageRating = document.getElementById('average-rating');
const installButton = document.getElementById('install-btn');
const confettiLayer = document.getElementById('confetti-layer');

let deferredPrompt = null;

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    return stationData.map((station) => ({ ...station, visited: false, photo: false, beer: '', atmosphere: '', value: '', notes: station.notes }));
  }

  try {
    const parsed = JSON.parse(saved);
    return stationData.map((station) => ({
      ...station,
      ...parsed.find((entry) => entry.id === station.id),
      visited: Boolean(parsed.find((entry) => entry.id === station.id)?.visited),
      photo: Boolean(parsed.find((entry) => entry.id === station.id)?.photo),
      beer: parsed.find((entry) => entry.id === station.id)?.beer ?? '',
      atmosphere: parsed.find((entry) => entry.id === station.id)?.atmosphere ?? '',
      value: parsed.find((entry) => entry.id === station.id)?.value ?? '',
      notes: parsed.find((entry) => entry.id === station.id)?.notes ?? station.notes
    }));
  } catch (error) {
    return stationData.map((station) => ({ ...station, visited: false, photo: false, beer: '', atmosphere: '', value: '', notes: station.notes }));
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function render() {
  stationList.innerHTML = state.map((station) => renderStation(station)).join('');
  updateSummary();
}

function renderStation(station) {
  const avg = computeAverage(station);
  const badges = [];
  if (station.type === 'joker') badges.push('<span class="badge">Joker</span>');
  if (station.id === 'conway-park') badges.push('<span class="badge">Beer Festival</span>');

  return `
    <article class="station-card ${station.type === 'joker' ? 'joker' : ''}">
      <div class="station-top">
        <div>
          <p class="station-line">${station.line}</p>
          <h3>${station.pub}</h3>
          <p class="station-pub">${station.type === 'joker' ? 'Wildcard stop' : station.line + ' station'}</p>
        </div>
        <div class="station-badges">${badges.join('')}</div>
      </div>
      <div class="travel-time">${station.time}</div>
      <div class="controls-row">
        <label class="toggle">
          <input type="checkbox" data-field="visited" data-id="${station.id}" ${station.visited ? 'checked' : ''} />
          <span>Visited</span>
        </label>
        <label class="toggle">
          <input type="checkbox" data-field="photo" data-id="${station.id}" ${station.photo ? 'checked' : ''} />
          <span>Photo</span>
        </label>
      </div>
      ${station.type === 'joker' ? '' : `
        <div class="ratings-grid">
          <label class="rating-field">
            <span>Beer</span>
            <select data-field="beer" data-id="${station.id}">
              <option value="">Select</option>
              ${[1, 2, 3, 4, 5].map((option) => `<option value="${option}" ${station.beer === option ? 'selected' : ''}>${option}</option>`).join('')}
            </select>
          </label>
          <label class="rating-field">
            <span>Atmosphere</span>
            <select data-field="atmosphere" data-id="${station.id}">
              <option value="">Select</option>
              ${[1, 2, 3, 4, 5].map((option) => `<option value="${option}" ${station.atmosphere === option ? 'selected' : ''}>${option}</option>`).join('')}
            </select>
          </label>
          <label class="rating-field">
            <span>Value</span>
            <select data-field="value" data-id="${station.id}">
              <option value="">Select</option>
              ${[1, 2, 3, 4, 5].map((option) => `<option value="${option}" ${station.value === option ? 'selected' : ''}>${option}</option>`).join('')}
            </select>
          </label>
        </div>`}
      <label class="notes">
        <span>Notes</span>
        <textarea data-field="notes" data-id="${station.id}">${station.notes}</textarea>
      </label>
      <div class="station-footer">
        <span>Average: ${avg ? avg.toFixed(1) : '—'}</span>
        <span>${station.type === 'joker' ? 'Wildcard' : 'Pub stop'}</span>
      </div>
    </article>
  `;
}

function computeAverage(station) {
  const values = [station.beer, station.atmosphere, station.value].filter((value) => value !== '' && value !== null && value !== undefined);
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + Number(value), 0) / values.length;
}

function updateSummary() {
  const visitedCount = state.filter((station) => station.visited).length;
  const totalCount = state.length;
  const percentage = Math.round((visitedCount / totalCount) * 100);
  progressValue.textContent = `${percentage}%`;
  progressFill.style.width = `${percentage}%`;
  completionDetail.textContent = `${visitedCount} of ${totalCount} stops completed`;

  const ranked = [...state]
    .map((station) => ({ ...station, average: computeAverage(station) }))
    .sort((a, b) => b.average - a.average)
    .slice(0, 5);

  leaderboardList.innerHTML = ranked.map((station, index) => `<li>${index + 1}. ${station.pub} — ${station.average ? station.average.toFixed(1) : 'No score yet'}</li>`).join('');

  const ratedStations = state.filter((station) => computeAverage(station) > 0);
  const bestStation = ratedStations.sort((a, b) => computeAverage(b) - computeAverage(a))[0];
  const worstStation = ratedStations.sort((a, b) => computeAverage(a) - computeAverage(b))[0];
  bestPub.textContent = bestStation ? `${bestStation.pub} • ${computeAverage(bestStation).toFixed(1)}` : 'No ratings yet';
  worstPub.textContent = worstStation ? `${worstStation.pub} • ${computeAverage(worstStation).toFixed(1)}` : 'No ratings yet';

  const average = ratedStations.length
    ? ratedStations.reduce((sum, station) => sum + computeAverage(station), 0) / ratedStations.length
    : 0;
  averageRating.textContent = average ? average.toFixed(1) : '0.0';
}

function applyChange(target, value, rerender) {
  const station = state.find((entry) => entry.id === target.dataset.id);
  if (!station) return;

  const previousProgress = Math.round((state.filter((entry) => entry.visited).length / state.length) * 100);

  station[target.dataset.field] = target.type === 'checkbox' ? target.checked : value;
  saveState();

  if (rerender) {
    render();
  } else {
    updateSummary();
  }

  const currentProgress = Math.round((state.filter((entry) => entry.visited).length / state.length) * 100);
  if (target.dataset.field === 'visited' && currentProgress === 100 && previousProgress < 100) {
    createConfetti();
  }
}

function createConfetti() {
  const colors = ['#d4a73d', '#f4cb53', '#9dd0b4', '#f5ecd2'];
  for (let i = 0; i < 60; i += 1) {
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';
    piece.style.left = `${Math.random() * 100}vw`;
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.setProperty('--x', `${(Math.random() - 0.5) * 30}vw`);
    piece.style.animationDuration = `${2 + Math.random() * 2}s`;
    piece.style.animationDelay = `${Math.random() * 0.3}s`;
    confettiLayer.appendChild(piece);
    piece.addEventListener('animationend', () => piece.remove());
  }
}

stationList.addEventListener('change', (event) => {
  const target = event.target;
  if (target.matches('[data-field]')) {
    applyChange(target, target.type === 'checkbox' ? target.checked : target.value, true);
  }
});

stationList.addEventListener('input', (event) => {
  const target = event.target;
  if (target.matches('textarea[data-field]')) {
    applyChange(target, target.value, false);
  }
});

installButton.addEventListener('click', async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  const choice = await deferredPrompt.userChoice;
  if (choice.outcome === 'accepted') {
    installButton.hidden = true;
  }
  deferredPrompt = null;
});

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferredPrompt = event;
  installButton.hidden = false;
});

window.addEventListener('appinstalled', () => {
  installButton.hidden = true;
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((error) => console.warn('Service worker failed', error));
  });
}

render();
