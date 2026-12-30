// 1. Initialize clean dark-navy Leaflet Map (NO world tile layer behind India)
const INDIA_MAINLAND_BOUNDS = [[7.6, 67.6], [37.4, 97.8]];

const map = L.map('map', {
  center: [22.8, 82.6],
  zoom: 4.5,
  zoomSnap: 0.25,
  zoomDelta: 0.5,
  minZoom: 3.5,
  maxZoom: 10,
  zoomControl: false,
  attributionControl: false
});

let geoLayer = null;
let stateLayers = {};
let selectedStateName = 'Uttar Pradesh';
let nationalSummary = null;
let statesByName = {};
let currentStateData = null;

let popChart = null;
let genderChart = null;
let crimeChart = null;

// Iconic landmark caption & local image path for all 36 States & UTs
const stateLandmarks = {
  'IN-AN': 'Cellular Jail, Sri Vijaya Puram',
  'IN-AP': 'Tirumala Temple, Tirupati',
  'IN-AR': 'Tawang Monastery',
  'IN-AS': 'Kamakhya Temple, Guwahati',
  'IN-BR': 'Mahabodhi Temple, Bodh Gaya',
  'IN-CH': 'Rock Garden, Chandigarh',
  'IN-CG': 'Chitrakote Falls, Bastar',
  'IN-DH': 'Diu Fort',
  'IN-DL': 'India Gate, New Delhi',
  'IN-GA': 'Basilica of Bom Jesus, Goa',
  'IN-GJ': 'Statue of Unity, Kevadia',
  'IN-HR': 'Brahma Sarovar, Kurukshetra',
  'IN-HP': 'Shimla Ridge & Hills',
  'IN-JK': 'Dal Lake, Srinagar',
  'IN-JH': 'Hundru Falls, Ranchi',
  'IN-KA': 'Mysore Palace, Karnataka',
  'IN-KL': 'Kerala Backwaters',
  'IN-LA': 'Pangong Tso, Ladakh',
  'IN-LD': 'Agatti Island, Lakshadweep',
  'IN-MP': 'Sanchi Stupa',
  'IN-MH': 'Gateway of India, Mumbai',
  'IN-MN': 'Loktak Lake, Manipur',
  'IN-ML': 'Living Root Bridge, Meghalaya',
  'IN-MZ': 'Aizawl Hills, Mizoram',
  'IN-NL': 'Kohima, Nagaland',
  'IN-OD': 'Konark Sun Temple, Odisha',
  'IN-PY': 'Auroville Matrimandir',
  'IN-PB': 'Golden Temple, Amritsar',
  'IN-RJ': 'Hawa Mahal, Jaipur',
  'IN-SK': 'Rumtek Monastery, Sikkim',
  'IN-TN': 'Meenakshi Temple, Madurai',
  'IN-TS': 'Charminar, Hyderabad',
  'IN-TR': 'Ujjayanta Palace, Agartala',
  'IN-UP': 'Bara Imambara, Lucknow',
  'IN-UK': 'Kedarnath Temple, Uttarakhand',
  'IN-WB': 'Victoria Memorial, Kolkata'
};

function getStateImagePath(stateCode) {
  return `assets/states/${stateCode}.jpg`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// 5-tier blue choropleth palette matching state population legend
function getColorByStatePopulation(pop) {
  return pop > 100000000 ? '#1d4ed8' :   // > 10 Cr
    pop > 50000000 ? '#2563eb' :         // 5 Cr - 10 Cr
      pop > 20000000 ? '#3b82f6' :       // 2 Cr - 5 Cr
        pop > 5000000 ? '#60a5fa' :      // 50 L - 2 Cr
          '#9ec8fd';                     // < 50 L
}

function formatIndianCompact(num) {
  const n = Number(num) || 0;
  if (n >= 10000000) return `${(n / 10000000).toFixed(2)} Cr`;
  if (n >= 100000) return `${(n / 100000).toFixed(2)} L`;
  return n.toLocaleString('en-IN');
}

function formatKpiCompact(num) {
  const n = Number(num) || 0;
  if (n >= 10000000) return `${(n / 10000000).toFixed(1)}Cr`;
  if (n >= 100000) return `${(n / 100000).toFixed(1)}L`;
  return n.toLocaleString('en-IN');
}

function getBaseStyle(feature) {
  const stName = (feature.properties?.ST_NM || '').trim();
  const isSelected = stName === selectedStateName;
  if (isSelected) {
    return {
      fillColor: '#f59e0b',
      fillOpacity: 1,
      weight: 1.8,
      color: '#fef08a',
      opacity: 1
    };
  }
  const stData = statesByName[stName];
  const pop = Number(stData?.total_population) || 10000000;
  return {
    fillColor: getColorByStatePopulation(pop),
    fillOpacity: 0.94,
    weight: 0.9,
    color: '#0b1e42',
    opacity: 1
  };
}

function renderNationalKPIs() {
  if (!nationalSummary) return;
  const n = nationalSummary;
  document.getElementById('kpiTotalPop').textContent = `${Number(n.total_population_cr).toFixed(1)}Cr`;
  document.getElementById('kpiPopGrowth').textContent = `(+${Number(n.pop_growth_pct).toFixed(1)}% vs prev.)`;
  document.getElementById('kpiMalePop').textContent = `${Number(n.male_population_cr).toFixed(1)}Cr`;
  document.getElementById('kpiMalePct').textContent = `(${Number(n.male_pct).toFixed(1)}%)`;
  document.getElementById('kpiFemalePop').textContent = `${Number(n.female_population_cr).toFixed(1)}Cr`;
  document.getElementById('kpiFemalePct').textContent = `(${Number(n.female_pct).toFixed(1)}%)`;
  document.getElementById('kpiEdu').textContent = `${Number(n.education_rate).toFixed(1)}%`;
  document.getElementById('kpiEduGrowth').textContent = `(+${Number(n.education_growth_pct).toFixed(1)}%)`;
  document.getElementById('kpiCrime').textContent = `${Number(n.crime_rate_per_1L).toFixed(1)}`;
  if (n.last_updated) {
    const dt = new Date(`${n.last_updated}T00:00:00`);
    if (!Number.isNaN(dt.getTime())) {
      document.getElementById('lastUpdated').textContent = dt.toLocaleDateString('en-US', {
        month: 'short', day: 'numeric', year: 'numeric'
      });
    }
  }
}

function renderStateKPIs(st) {
  const totalPop = Number(st.total_population) || 1;
  const malePop = Number(st.male_population) || 0;
  const femalePop = Number(st.female_population) || 0;
  const malePct = ((malePop / totalPop) * 100).toFixed(1);
  const femalePct = ((femalePop / totalPop) * 100).toFixed(1);

  document.getElementById('kpiTotalPop').textContent = formatKpiCompact(totalPop);
  document.getElementById('kpiPopGrowth').textContent = `(${st.state_code})`;
  document.getElementById('kpiMalePop').textContent = formatKpiCompact(malePop);
  document.getElementById('kpiMalePct').textContent = `(${malePct}%)`;
  document.getElementById('kpiFemalePop').textContent = formatKpiCompact(femalePop);
  document.getElementById('kpiFemalePct').textContent = `(${femalePct}%)`;
  document.getElementById('kpiEdu').textContent = `${Number(st.literacy_rate).toFixed(1)}%`;
  document.getElementById('kpiEduGrowth').textContent = `(${st.state_name})`;
  document.getElementById('kpiCrime').textContent = `${Number(st.crime_rate_per_1L).toFixed(1)}`;
}

function fitIndia() {
  map.fitBounds(INDIA_MAINLAND_BOUNDS, { padding: [8, 8], animate: true });
}

// Custom bottom-right controls
document.getElementById('btnZoomIn').addEventListener('click', () => map.zoomIn());
document.getElementById('btnZoomOut').addEventListener('click', () => map.zoomOut());
document.getElementById('btnResetMap').addEventListener('click', () => {
  document.getElementById('stateFilter').value = 'all';
  renderNationalKPIs();
  fitIndia();
});

// Data loader: tries live PHP/MySQL API first, automatically falls back to static JSON (for GitHub Pages)
let staticDataCache = null;

async function fetchAllStatesData() {
  try {
    const res = await fetch('api/get_state.php', { cache: 'no-store' });
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (res.ok && ct.includes('application/json')) {
      return await res.json();
    }
  } catch {
    // Static host (GitHub Pages) fallback below
  }
  const res = await fetch('data/states_data.json', { cache: 'no-store' });
  const data = await res.json();
  staticDataCache = data;
  return data;
}

async function fetchSingleStateData(stateName) {
  if (!staticDataCache) {
    try {
      const res = await fetch(`api/get_state.php?state=${encodeURIComponent(stateName)}`, { cache: 'no-store' });
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (res.ok && ct.includes('application/json')) {
        return await res.json();
      }
    } catch {
      // Static host fallback below
    }
    const res = await fetch('data/states_data.json', { cache: 'no-store' });
    staticDataCache = await res.json();
  }
  const st = (staticDataCache.states || []).find(s => s.state_name === stateName);
  if (!st) return { found: false };
  return { found: true, state: st, trend: st.trend || [] };
}

// Boot: load states (MySQL API or GitHub Pages static JSON) + 36-state GeoJSON in parallel
Promise.all([
  fetchAllStatesData(),
  fetch('data/india_states.geojson').then(r => r.json())
])
  .then(([apiData, geoData]) => {
    nationalSummary = apiData.national_summary || null;
    statesByName = {};
    (apiData.states || []).forEach(s => {
      statesByName[s.state_name] = s;
    });

    renderNationalKPIs();
    populateStateDropdown(Object.keys(statesByName).sort());
    renderGeoLayer(geoData.features || []);
    fitIndia();

    // Load default state (Uttar Pradesh) directly from MySQL
    selectAndLoadState('Uttar Pradesh', { zoomTo: false, updateTopKPIs: false });
  })
  .catch(err => {
    console.error('Failed to initialize dashboard:', err);
  });

function populateStateDropdown(stateNames) {
  const select = document.getElementById('stateFilter');
  select.innerHTML = '<option value="all">All States</option>';
  stateNames.forEach(st => {
    const opt = document.createElement('option');
    opt.value = st;
    opt.textContent = st;
    select.appendChild(opt);
  });

  select.addEventListener('change', () => {
    const val = select.value;
    if (val === 'all') {
      renderNationalKPIs();
      fitIndia();
      return;
    }
    selectAndLoadState(val, { zoomTo: true, updateTopKPIs: true });
  });
}

function highlightState(stateName) {
  const prev = selectedStateName;
  selectedStateName = stateName;
  if (prev && stateLayers[prev]) {
    stateLayers[prev].setStyle(getBaseStyle(stateLayers[prev].feature));
  }
  if (stateLayers[stateName]) {
    const layer = stateLayers[stateName];
    layer.setStyle(getBaseStyle(layer.feature));
    if (layer.bringToFront) layer.bringToFront();
  }
}

function renderGeoLayer(features) {
  if (geoLayer) map.removeLayer(geoLayer);
  stateLayers = {};

  geoLayer = L.geoJSON({ type: 'FeatureCollection', features }, {
    style: getBaseStyle,
    onEachFeature: (feature, layer) => {
      const stateName = (feature.properties?.ST_NM || '').trim();
      const st = statesByName[stateName] || {};
      stateLayers[stateName] = layer;

      const subLine = st.capital_city
        ? `${st.capital_city} \u2022 ${st.total_districts} Districts`
        : '';

      layer.bindTooltip(
        `<strong>${stateName}</strong>${subLine ? `<span>${subLine}</span>` : ''}`,
        {
          sticky: true,
          direction: 'top',
          offset: [0, -10],
          className: 'district-tooltip'
        }
      );

      layer.on({
        mouseover: (e) => {
          const l = e.target;
          l.setStyle({
            fillColor: '#f59e0b',
            fillOpacity: 1,
            weight: 1.8,
            color: '#fef08a'
          });
          if (l.bringToFront) l.bringToFront();
        },
        mouseout: (e) => {
          const l = e.target;
          l.setStyle(getBaseStyle(feature));
          if (selectedStateName && stateLayers[selectedStateName] && stateLayers[selectedStateName] !== l) {
            stateLayers[selectedStateName].bringToFront();
          }
        },
        click: () => {
          document.getElementById('stateFilter').value = stateName;
          selectAndLoadState(stateName, { zoomTo: true, updateTopKPIs: true });
        }
      });
    }
  }).addTo(map);

  if (selectedStateName && stateLayers[selectedStateName]) {
    stateLayers[selectedStateName].bringToFront();
  }
}

async function selectAndLoadState(stateName, { zoomTo = false, updateTopKPIs = true } = {}) {
  highlightState(stateName);

  if (zoomTo && stateLayers[stateName]) {
    map.fitBounds(stateLayers[stateName].getBounds(), { padding: [36, 36], maxZoom: 6.75, animate: true });
  }

  // Instant UI update from loaded states cache before fresh API call returns
  if (statesByName[stateName]) {
    currentStateData = statesByName[stateName];
    if (updateTopKPIs) renderStateKPIs(statesByName[stateName]);
    renderStatePanel(statesByName[stateName]);
  }

  try {
    const json = await fetchSingleStateData(stateName);
    if (!json.found || !json.state) return;

    currentStateData = json.state;
    if (updateTopKPIs) {
      renderStateKPIs(json.state);
    }
    renderStatePanel(json.state);
    updateCharts(json.state, json.trend || []);
  } catch (err) {
    console.error('Error loading state:', err);
  }
}

function renderStatePanel(s) {
  const totalPop = Number(s.total_population) || 1;
  const malePop = Number(s.male_population) || 0;
  const femalePop = Number(s.female_population) || 0;
  const malePct = ((malePop / totalPop) * 100).toFixed(1);
  const femalePct = ((femalePop / totalPop) * 100).toFixed(1);

  document.getElementById('distTitle').textContent = `${s.state_name} \u2013 ${s.capital_city}`;
  const imgEl = document.getElementById('distImg');
  const captionEl = document.getElementById('distImgCaption');
  const targetSrc = getStateImagePath(s.state_code);
  const landmarkLabel = stateLandmarks[s.state_code] || `${s.capital_city}, ${s.state_name}`;
  if (imgEl.getAttribute('src') !== targetSrc) {
    imgEl.style.opacity = '0.35';
    imgEl.onload = () => { imgEl.style.opacity = '1'; };
    imgEl.onerror = () => { imgEl.src = 'assets/states/IN-UP.jpg'; imgEl.style.opacity = '1'; };
    imgEl.src = targetSrc;
  }
  imgEl.alt = landmarkLabel;
  if (captionEl) captionEl.textContent = landmarkLabel;

  document.getElementById('valPop').textContent = formatIndianCompact(totalPop);
  document.getElementById('valPopFull').textContent = totalPop.toLocaleString('en-IN');

  document.getElementById('valMale').textContent = formatIndianCompact(malePop);
  document.getElementById('valMalePct').textContent = `(${malePct}%)`;

  document.getElementById('valFemale').textContent = formatIndianCompact(femalePop);
  document.getElementById('valFemalePct').textContent = `(${femalePct}%)`;

  document.getElementById('valEdu').textContent = `${Number(s.literacy_rate).toFixed(1)}%`;
  document.getElementById('valCrimeRate').textContent = Number(s.crime_rate_per_1L).toFixed(1);
  document.getElementById('valRapeRate').textContent = Number(s.rape_rate_per_1L).toFixed(1);
  document.getElementById('valMurderRate').textContent = Number(s.murder_rate_per_1L).toFixed(1);
  document.getElementById('valTotalCrime').textContent = Number(s.total_crimes).toLocaleString('en-IN');
  document.getElementById('valCM').textContent = s.chief_minister;
  document.getElementById('valTotalDistricts').textContent = Number(s.total_districts).toLocaleString('en-IN');
  document.getElementById('valBudget').textContent = `\u20B9 ${Number(s.budget_crores).toLocaleString('en-IN')} Cr`;
  document.getElementById('valArea').textContent = `${Number(s.total_area_sqkm).toLocaleString('en-IN')} km\u00B2`;
  document.getElementById('valVillages').textContent = Number(s.total_villages).toLocaleString('en-IN');
  document.getElementById('valCode').textContent = s.state_code;
  document.getElementById('valStateRank').textContent = s.state_rank ? String(s.state_rank) : 'N/A';
  const sediEl = document.getElementById('valSediScore');
  if (sediEl) {
    sediEl.textContent = s.sedi_score !== undefined && s.sedi_score !== null
      ? `SEDI 2025-26: ${Number(s.sedi_score).toFixed(3)}`
      : 'SEDI 2025-26';
  }

  document.getElementById('gMalePct').textContent = `${malePct}%`;
  document.getElementById('gFemalePct').textContent = `${femalePct}%`;
}

// Chart.js plugin: floating white pill on the last point of Population Trend
const lastPointBadgePlugin = {
  id: 'lastPointBadge',
  afterDatasetsDraw(chart) {
    const meta = chart.getDatasetMeta(0);
    if (!meta || !meta.data.length) return;
    const lastIdx = meta.data.length - 1;
    const pt = meta.data[lastIdx];
    const val = Number(chart.data.datasets[0].data[lastIdx]);
    const unit = chart.$popUnit || 'Cr';
    const label = `${val.toFixed(2)}${unit}`;

    const { ctx } = chart;
    ctx.save();
    ctx.font = '700 11px Inter, Segoe UI, sans-serif';
    const textW = ctx.measureText(label).width;
    const padX = 8;
    const boxW = textW + padX * 2;
    const boxH = 22;
    const x = Math.min(pt.x - boxW / 2 + 4, chart.width - boxW - 2);
    const y = Math.max(pt.y - boxH - 11, 2);

    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.roundRect(x, y, boxW, boxH, 5);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + boxW / 2, y + boxH / 2 + 0.5);
    ctx.restore();
  }
};

// Chart.js plugin: crisp white value labels above each bar in Crime Statistics
const barValueLabelsPlugin = {
  id: 'barValueLabels',
  afterDatasetsDraw(chart) {
    const meta = chart.getDatasetMeta(0);
    if (!meta) return;
    const { ctx } = chart;
    ctx.save();
    ctx.font = '700 11px Inter, Segoe UI, sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    meta.data.forEach((bar, i) => {
      const val = chart.data.datasets[0].data[i];
      ctx.fillText(String(val), bar.x, bar.y - 4);
    });
    ctx.restore();
  }
};

function updateCharts(s, trend) {
  const years = trend.map(t => t.year);
  const useCrores = Number(s.total_population) >= 10000000;
  const divisor = useCrores ? 10000000 : 100000;
  const unit = useCrores ? 'Cr' : 'L';
  const pops = trend.map(t => Number((t.total_population / divisor).toFixed(2)));
  const span = Math.max(0.3, (Math.max(...pops) - Math.min(...pops)) * 0.45);
  const minVal = Math.max(0, Math.floor((Math.min(...pops) - span) * 10) / 10);
  const maxVal = Math.ceil((Math.max(...pops) + span) * 10) / 10;

  // 1. Population Trend Line Chart
  const popCtx = document.getElementById('popTrendChart').getContext('2d');
  const grad = popCtx.createLinearGradient(0, 0, 0, 145);
  grad.addColorStop(0, 'rgba(56, 189, 248, 0.38)');
  grad.addColorStop(1, 'rgba(56, 189, 248, 0.02)');

  if (popChart) popChart.destroy();
  popChart = new Chart(popCtx, {
    type: 'line',
    data: {
      labels: years,
      datasets: [{
        label: `Population (${unit})`,
        data: pops,
        borderColor: '#60a5fa',
        borderWidth: 2.5,
        backgroundColor: grad,
        fill: true,
        tension: 0.28,
        pointRadius: 4,
        pointHoverRadius: 5.5,
        pointBackgroundColor: '#1d4ed8',
        pointBorderColor: '#ffffff',
        pointBorderWidth: 2
      }]
    },
    plugins: [lastPointBadgePlugin],
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 22, right: 14, left: 0, bottom: 0 } },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: { label: (ctx) => `${ctx.parsed.y} ${unit}` }
        }
      },
      scales: {
        x: {
          grid: { color: 'rgba(148, 163, 184, 0.08)' },
          ticks: { color: '#cbd5e1', font: { size: 10.5 } }
        },
        y: {
          min: minVal,
          max: maxVal,
          grid: { color: 'rgba(148, 163, 184, 0.14)' },
          ticks: {
            color: '#cbd5e1',
            font: { size: 10.5 },
            maxTicksLimit: 4,
            callback: (v) => `${Number(v).toFixed(1)}${unit}`
          }
        }
      }
    }
  });
  popChart.$popUnit = unit;

  // 2. Gender Ratio Doughnut Chart
  if (genderChart) genderChart.destroy();
  genderChart = new Chart(document.getElementById('genderChart'), {
    type: 'doughnut',
    data: {
      labels: ['Male', 'Female'],
      datasets: [{
        data: [Number(s.male_population), Number(s.female_population)],
        backgroundColor: ['#3b9eff', '#f467a8'],
        borderColor: '#09152d',
        borderWidth: 2,
        hoverOffset: 3
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '68%',
      rotation: 180,
      plugins: { legend: { display: false } }
    }
  });

  // 3. Crime Statistics Bar Chart
  const crimeRate = Number(s.crime_rate_per_1L);
  const crimeMax = Math.max(200, Math.ceil((crimeRate * 1.25) / 100) * 100);
  if (crimeChart) crimeChart.destroy();
  crimeChart = new Chart(document.getElementById('crimeChart'), {
    type: 'bar',
    data: {
      labels: ['Crime Rate', 'Rape Rate', 'Murder Rate'],
      datasets: [{
        data: [
          crimeRate,
          Number(s.rape_rate_per_1L),
          Number(s.murder_rate_per_1L)
        ],
        backgroundColor: ['#2580f7', '#f467a8', '#fbbf24'],
        borderRadius: { topLeft: 6, topRight: 6 },
        barThickness: 44
      }]
    },
    plugins: [barValueLabelsPlugin],
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 18, right: 6, left: 0, bottom: 0 } },
      plugins: { legend: { display: false } },
      scales: {
        x: { display: false, grid: { display: false } },
        y: {
          min: 0,
          max: crimeMax,
          grid: { color: 'rgba(148, 163, 184, 0.14)' },
          ticks: {
            color: '#cbd5e1',
            font: { size: 10 },
            stepSize: Math.round(crimeMax / 4)
          }
        }
      }
    }
  });
}

// View Details Modal
const modal = document.getElementById('detailsModal');
const modalTitle = document.getElementById('modalTitle');
const modalBody = document.getElementById('modalBody');

document.getElementById('btnDetails').addEventListener('click', () => {
  if (!currentStateData) return;
  const s = currentStateData;
  modalTitle.textContent = `${s.state_name} \u2014 Complete State Profile`;
  modalBody.innerHTML = `
    <div class="modal-stat"><span>State Code</span><strong>${escapeHtml(s.state_code)}</strong></div>
    <div class="modal-stat"><span>State Rank (SEDI 2025-26)</span><strong>${s.state_rank ? `${escapeHtml(s.state_rank)} (${Number(s.sedi_score || 0).toFixed(3)})` : 'N/A'}</strong></div>
    <div class="modal-stat"><span>Capital City</span><strong>${escapeHtml(s.capital_city)}</strong></div>
    <div class="modal-stat"><span>Total Population (2026)</span><strong>${Number(s.total_population).toLocaleString('en-IN')}</strong></div>
    <div class="modal-stat"><span>Literacy / Education</span><strong>${Number(s.literacy_rate).toFixed(1)}%</strong></div>
    <div class="modal-stat"><span>GDP Per Capita</span><strong>\u20B9 ${Number(s.gdp_per_capita_inr).toLocaleString('en-IN')}</strong></div>
    <div class="modal-stat"><span>HDI / Healthcare</span><strong>${escapeHtml(s.hdi_score)} / ${escapeHtml(s.healthcare_index)}</strong></div>
    <div class="modal-stat"><span>Current Chief Minister</span><strong>${escapeHtml(s.chief_minister)}</strong></div>
    <div class="modal-stat"><span>Total Districts</span><strong>${Number(s.total_districts).toLocaleString('en-IN')}</strong></div>
    <div class="modal-stat"><span>Budget Allocation (FY 25-26)</span><strong>\u20B9 ${Number(s.budget_crores).toLocaleString('en-IN')} Cr</strong></div>
    <div class="modal-stat"><span>Total Area / Villages</span><strong>${Number(s.total_area_sqkm).toLocaleString('en-IN')} km\u00B2 / ${Number(s.total_villages).toLocaleString('en-IN')}</strong></div>
  `;
  modal.hidden = false;
});

document.getElementById('btnCloseModal').addEventListener('click', () => { modal.hidden = true; });
modal.addEventListener('click', (e) => { if (e.target === modal) modal.hidden = true; });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') modal.hidden = true; });

// ==================== ANALYTICS PANEL & SIDEBAR NAV ====================
let anTopStatesChart = null;
let anRegionChart = null;
let anSortKey = 'state_rank';
let anSortDir = 'asc';

const metricMeta = {
  sedi_score: { label: 'SEDI 2025-26 Score', fmt: (v) => Number(v).toFixed(3), color: '#38bdf8' },
  literacy_rate: { label: 'Literacy Rate (%)', fmt: (v) => `${Number(v).toFixed(1)}%`, color: '#34d399' },
  total_population: { label: 'Population (Crores)', fmt: (v) => `${(Number(v) / 1e7).toFixed(2)} Cr`, raw: (v) => Number((Number(v) / 1e7).toFixed(2)), color: '#3b82f6' },
  crime_rate_per_1L: { label: 'Crime Rate (per 1L)', fmt: (v) => Number(v).toFixed(1), color: '#fbbf24' },
  budget_crores: { label: 'Budget (\u20B9 Cr)', fmt: (v) => `\u20B9 ${Number(v).toLocaleString('en-IN')} Cr`, color: '#60a5fa' },
  gdp_per_capita_inr: { label: 'GDP Per Capita (\u20B9)', fmt: (v) => `\u20B9 ${Number(v).toLocaleString('en-IN')}`, color: '#a78bfa' },
  total_area_sqkm: { label: 'Total Area (km\u00B2)', fmt: (v) => `${Number(v).toLocaleString('en-IN')} km\u00B2`, color: '#2dd4bf' },
  total_districts: { label: 'Total Districts', fmt: (v) => String(v), color: '#f472b6' }
};

function switchView(viewName) {
  const viewDashboard = document.getElementById('viewDashboard');
  const viewAnalytics = document.getElementById('viewAnalytics');
  const viewComparison = document.getElementById('viewComparison');
  const viewReports = document.getElementById('viewReports');
  const viewAbout = document.getElementById('viewAbout');
  const stateFilterBox = document.getElementById('stateFilterBox');
  const navItems = document.querySelectorAll('.nav-item');

  navItems.forEach(item => {
    item.classList.toggle('active', item.dataset.view === viewName);
  });

  viewDashboard.hidden = (viewName !== 'dashboard');
  viewAnalytics.hidden = (viewName !== 'analytics');
  if (viewComparison) viewComparison.hidden = (viewName !== 'comparison');
  if (viewReports) viewReports.hidden = (viewName !== 'reports');
  if (viewAbout) viewAbout.hidden = (viewName !== 'about');
  if (stateFilterBox) stateFilterBox.hidden = (viewName !== 'dashboard');

  if (viewName === 'analytics') {
    renderAnalyticsPanel();
  } else if (viewName === 'comparison') {
    initAndRenderComparison();
  } else if (viewName === 'reports') {
    initAndRenderReports();
  } else if (viewName === 'about') {
    renderAboutPanel();
  } else {
    setTimeout(() => map.invalidateSize(), 60);
  }
}

document.querySelectorAll('.nav-item').forEach(link => {
  link.addEventListener('click', (e) => {
    const view = link.dataset.view;
    if (view === 'dashboard' || view === 'analytics' || view === 'comparison' || view === 'reports' || view === 'about') {
      e.preventDefault();
      switchView(view);
    } else {
      e.preventDefault();
    }
  });
});

function getFilteredAnalyticsStates() {
  const region = document.getElementById('anRegionFilter').value;
  const query = document.getElementById('anSearchInput').value.trim().toLowerCase();
  const list = Object.values(statesByName).filter(s => {
    if (region !== 'all' && s.region !== region) return false;
    if (query) {
      const hay = `${s.state_name} ${s.capital_city} ${s.chief_minister} ${s.state_code}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  list.sort((a, b) => {
    const va = a[anSortKey];
    const vb = b[anSortKey];
    if (typeof va === 'string' || typeof vb === 'string') {
      return anSortDir === 'asc'
        ? String(va).localeCompare(String(vb))
        : String(vb).localeCompare(String(va));
    }
    return anSortDir === 'asc' ? Number(va) - Number(vb) : Number(vb) - Number(va);
  });

  return list;
}

function renderAnalyticsHighlights(allStates) {
  if (!allStates.length) return;
  const topSedi = [...allStates].sort((a, b) => Number(b.sedi_score) - Number(a.sedi_score))[0];
  const topLit = [...allStates].sort((a, b) => Number(b.literacy_rate) - Number(a.literacy_rate))[0];
  const topBudget = [...allStates].sort((a, b) => Number(b.budget_crores) - Number(a.budget_crores))[0];
  const avgSedi = allStates.reduce((acc, s) => acc + Number(s.sedi_score || 0), 0) / allStates.length;

  document.getElementById('anTopSediName').textContent = topSedi.state_name;
  document.getElementById('anTopSediVal').textContent = `Score: ${Number(topSedi.sedi_score).toFixed(3)}`;
  document.getElementById('anTopLitName').textContent = topLit.state_name;
  document.getElementById('anTopLitVal').textContent = `${Number(topLit.literacy_rate).toFixed(1)}% (PLFS)`;
  document.getElementById('anTopBudgetName').textContent = topBudget.state_name;
  document.getElementById('anTopBudgetVal').textContent = `\u20B9 ${Number(topBudget.budget_crores).toLocaleString('en-IN')} Cr`;
  document.getElementById('anAvgSedi').textContent = avgSedi.toFixed(3);
  document.getElementById('anStateCount').textContent = `Across ${allStates.length} States/UTs`;
}

function renderAnalyticsCharts(filtered, allStates) {
  const metricKey = document.getElementById('anMetricSelect').value;
  const meta = metricMeta[metricKey] || metricMeta.sedi_score;
  const toVal = (s) => meta.raw ? meta.raw(s[metricKey]) : Number(s[metricKey]);

  document.getElementById('anTopChartTitle').textContent = `Top 10 States \u2013 ${meta.label}`;
  document.getElementById('anRegionChartTitle').textContent = `Regional Average \u2013 ${meta.label}`;

  // 1. Top 10 States Bar Chart
  const top10 = [...filtered].sort((a, b) => Number(b[metricKey]) - Number(a[metricKey])).slice(0, 10);
  const topLabels = top10.map(s => s.state_name.length > 14 ? `${s.state_name.slice(0, 13)}\u2026` : s.state_name);
  const topData = top10.map(toVal);

  const topCtx = document.getElementById('anTopStatesChart').getContext('2d');
  if (anTopStatesChart) anTopStatesChart.destroy();
  anTopStatesChart = new Chart(topCtx, {
    type: 'bar',
    data: {
      labels: topLabels,
      datasets: [{
        data: topData,
        backgroundColor: meta.color,
        borderRadius: 6,
        maxBarThickness: 32
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (items) => top10[items[0].dataIndex]?.state_name || '',
            label: (ctx) => meta.fmt(top10[ctx.dataIndex][metricKey])
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: '#cbd5e1', font: { size: 10 }, maxRotation: 30, minRotation: 0 }
        },
        y: {
          beginAtZero: true,
          grid: { color: 'rgba(148, 163, 184, 0.14)' },
          ticks: { color: '#cbd5e1', font: { size: 10 } }
        }
      }
    }
  });

  // 2. Regional Average Horizontal Bar Chart
  const regions = ['North', 'South', 'East', 'West', 'Central', 'Northeast'];
  const regAvgs = regions.map(r => {
    const items = allStates.filter(s => s.region === r);
    if (!items.length) return 0;
    const sum = items.reduce((acc, s) => acc + toVal(s), 0);
    return Number((sum / items.length).toFixed(metricKey === 'sedi_score' ? 3 : 1));
  });

  const regCtx = document.getElementById('anRegionChart').getContext('2d');
  if (anRegionChart) anRegionChart.destroy();
  anRegionChart = new Chart(regCtx, {
    type: 'bar',
    data: {
      labels: regions,
      datasets: [{
        data: regAvgs,
        backgroundColor: ['#3b82f6', '#34d399', '#fbbf24', '#a78bfa', '#fb923c', '#f472b6'],
        borderRadius: 6,
        maxBarThickness: 22
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: {
          beginAtZero: true,
          grid: { color: 'rgba(148, 163, 184, 0.14)' },
          ticks: { color: '#cbd5e1', font: { size: 10 } }
        },
        y: {
          grid: { display: false },
          ticks: { color: '#e2e8f0', font: { size: 11, weight: '600' } }
        }
      }
    }
  });
}

function renderAnalyticsTable(rows) {
  document.getElementById('anTableCount').textContent = `(${rows.length})`;
  const tbody = document.getElementById('anTableBody');
  tbody.innerHTML = rows.map(s => {
    const rank = Number(s.state_rank);
    const rankClass = rank === 1 ? 'top1' : rank === 2 ? 'top2' : rank === 3 ? 'top3' : '';
    const score = Number(s.sedi_score);
    const pct = Math.min(100, Math.round(score * 100));
    const fillClass = score >= 0.7 ? 'high' : score >= 0.55 ? 'mid' : score >= 0.45 ? 'warn' : 'low';
    return `
      <tr data-state="${escapeHtml(s.state_name)}">
        <td><span class="rank-pill ${rankClass}">${rank}</span></td>
        <td>
          <div class="st-cell-name">
            <strong>${escapeHtml(s.state_name)}</strong>
            <small>${escapeHtml(s.state_code)} &bull; ${escapeHtml(s.chief_minister)}</small>
          </div>
        </td>
        <td><span class="region-badge">${escapeHtml(s.region)}</span></td>
        <td>
          <div class="sedi-cell">
            <strong>${score.toFixed(3)}</strong>
            <div class="sedi-bar-track"><div class="sedi-bar-fill ${fillClass}" style="width:${pct}%"></div></div>
          </div>
        </td>
        <td>${Number(s.literacy_rate).toFixed(1)}%</td>
        <td>${formatIndianCompact(s.total_population)}</td>
        <td>${Number(s.crime_rate_per_1L).toFixed(1)}</td>
        <td>\u20B9 ${Number(s.budget_crores).toLocaleString('en-IN')} Cr</td>
        <td>${Number(s.total_districts)}</td>
      </tr>
    `;
  }).join('');

  tbody.querySelectorAll('tr').forEach(tr => {
    tr.addEventListener('click', () => {
      const stateName = tr.dataset.state;
      switchView('dashboard');
      document.getElementById('stateFilter').value = stateName;
      selectAndLoadState(stateName, { zoomTo: true, updateTopKPIs: true });
    });
  });

  document.querySelectorAll('#anTable th.sortable').forEach(th => {
    const key = th.dataset.sort;
    const active = key === anSortKey;
    th.classList.toggle('active-sort', active);
    const icon = th.querySelector('i');
    if (icon) {
      icon.className = active
        ? (anSortDir === 'asc' ? 'fa-solid fa-sort-up' : 'fa-solid fa-sort-down')
        : 'fa-solid fa-sort';
    }
  });
}

function renderAnalyticsPanel() {
  const allStates = Object.values(statesByName);
  if (!allStates.length) return;
  const filtered = getFilteredAnalyticsStates();
  renderAnalyticsHighlights(allStates);
  renderAnalyticsCharts(filtered, allStates);
  renderAnalyticsTable(filtered);
}

// Analytics filters & sort listeners
document.getElementById('anRegionFilter').addEventListener('change', renderAnalyticsPanel);
document.getElementById('anMetricSelect').addEventListener('change', renderAnalyticsPanel);
document.getElementById('anSearchInput').addEventListener('input', () => {
  renderAnalyticsTable(getFilteredAnalyticsStates());
});

document.querySelectorAll('#anTable th.sortable').forEach(th => {
  th.addEventListener('click', () => {
    const key = th.dataset.sort;
    if (anSortKey === key) {
      anSortDir = anSortDir === 'asc' ? 'desc' : 'asc';
    } else {
      anSortKey = key;
      anSortDir = (key === 'state_rank' || key === 'state_name' || key === 'region') ? 'asc' : 'desc';
    }
    renderAnalyticsTable(getFilteredAnalyticsStates());
  });
});

// Export CSV of current filtered table
document.getElementById('anExportCsv').addEventListener('click', () => {
  const rows = getFilteredAnalyticsStates();
  const headers = ['Rank', 'State Code', 'State Name', 'Capital', 'Region', 'Chief Minister', 'SEDI 2025-26', 'Literacy %', 'Population', 'Crime Rate/1L', 'Budget (Cr)', 'Area (sqkm)', 'Districts'];
  const csvLines = [headers.join(',')];
  rows.forEach(s => {
    csvLines.push([
      s.state_rank, s.state_code, `"${s.state_name}"`, `"${s.capital_city}"`, s.region,
      `"${s.chief_minister}"`, s.sedi_score, s.literacy_rate, s.total_population,
      s.crime_rate_per_1L, s.budget_crores, s.total_area_sqkm, s.total_districts
    ].join(','));
  });
  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'india_state_analytics_sedi_2025_26.csv';
  a.click();
  URL.revokeObjectURL(url);
});

// ==================== COMPARISON PANEL ====================
let cmpInitialized = false;
let cmpIndexChart = null;
let cmpTrendChart = null;

function initAndRenderComparison() {
  const selA = document.getElementById('cmpStateA');
  const selB = document.getElementById('cmpStateB');
  const names = Object.keys(statesByName).sort();
  if (!names.length) return;

  if (!cmpInitialized) {
    selA.innerHTML = names.map(n => `<option value="${n}">${n}</option>`).join('');
    selB.innerHTML = names.map(n => `<option value="${n}">${n}</option>`).join('');
    selA.value = names.includes('Uttar Pradesh') ? 'Uttar Pradesh' : names[0];
    selB.value = names.includes('Maharashtra') ? 'Maharashtra' : (names[1] || names[0]);

    selA.addEventListener('change', renderComparison);
    selB.addEventListener('change', renderComparison);
    document.getElementById('btnCmpSwap').addEventListener('click', () => {
      const tmp = selA.value;
      selA.value = selB.value;
      selB.value = tmp;
      renderComparison();
    });
    cmpInitialized = true;
  }

  renderComparison();
}

async function renderComparison() {
  const nameA = document.getElementById('cmpStateA').value;
  const nameB = document.getElementById('cmpStateB').value;
  if (!nameA || !nameB) return;

  try {
    const [resA, resB] = await Promise.all([
      fetchSingleStateData(nameA),
      fetchSingleStateData(nameB)
    ]);
    if (!resA.found || !resB.found) return;
    const a = resA.state;
    const b = resB.state;

    // Update Profile Cards
    const setCard = (suffix, s) => {
      const img = document.getElementById(`cmpImg${suffix}`);
      img.onerror = () => { img.src = 'assets/states/IN-UP.jpg'; };
      img.src = getStateImagePath(s.state_code);
      img.alt = stateLandmarks[s.state_code] || s.state_name;
      document.getElementById(`cmpRankBadge${suffix}`).textContent = `Rank ${s.state_rank}`;
      document.getElementById(`cmpCode${suffix}`).textContent = s.state_code;
      document.getElementById(`cmpName${suffix}`).textContent = s.state_name;
      document.getElementById(`cmpMeta${suffix}`).textContent = `${s.capital_city} \u2022 ${s.chief_minister}`;
      document.getElementById(`cmpSedi${suffix}`).textContent = Number(s.sedi_score).toFixed(3);
      document.getElementById(`cmpLit${suffix}`).textContent = `${Number(s.literacy_rate).toFixed(1)}%`;
      document.getElementById(`cmpDist${suffix}`).textContent = String(s.total_districts);
      document.getElementById(`cmpTh${suffix}`).textContent = s.state_name;
    };
    setCard('A', a);
    setCard('B', b);

    // 1. Performance Index Grouped Bar Chart (0-100 scale)
    const idxCtx = document.getElementById('cmpIndexChart').getContext('2d');
    if (cmpIndexChart) cmpIndexChart.destroy();
    cmpIndexChart = new Chart(idxCtx, {
      type: 'bar',
      data: {
        labels: ['SEDI (x100)', 'Literacy %', 'Healthcare', 'HDI (x100)'],
        datasets: [
          {
            label: a.state_name,
            data: [
              Number((Number(a.sedi_score) * 100).toFixed(1)),
              Number(a.literacy_rate),
              Number(a.healthcare_index),
              Number((Number(a.hdi_score) * 100).toFixed(1))
            ],
            backgroundColor: '#3b9eff',
            borderRadius: 6,
            maxBarThickness: 28
          },
          {
            label: b.state_name,
            data: [
              Number((Number(b.sedi_score) * 100).toFixed(1)),
              Number(b.literacy_rate),
              Number(b.healthcare_index),
              Number((Number(b.hdi_score) * 100).toFixed(1))
            ],
            backgroundColor: '#f467a8',
            borderRadius: 6,
            maxBarThickness: 28
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: '#cbd5e1', font: { size: 11 }, boxWidth: 12 } }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#cbd5e1', font: { size: 10.5 } } },
          y: {
            min: 0,
            max: 100,
            grid: { color: 'rgba(148, 163, 184, 0.14)' },
            ticks: { color: '#cbd5e1', font: { size: 10 } }
          }
        }
      }
    });

    // 2. Dual 5-Year Population Trend Chart
    const trendA = resA.trend || [];
    const trendB = resB.trend || [];
    const years = trendA.map(t => t.year);
    const maxPop = Math.max(Number(a.total_population), Number(b.total_population));
    const useCr = maxPop >= 10000000;
    const div = useCr ? 1e7 : 1e5;
    const unit = useCr ? 'Cr' : 'L';

    const trCtx = document.getElementById('cmpTrendChart').getContext('2d');
    if (cmpTrendChart) cmpTrendChart.destroy();
    cmpTrendChart = new Chart(trCtx, {
      type: 'line',
      data: {
        labels: years,
        datasets: [
          {
            label: a.state_name,
            data: trendA.map(t => Number((Number(t.total_population) / div).toFixed(2))),
            borderColor: '#3b9eff',
            backgroundColor: 'rgba(59, 158, 255, 0.14)',
            borderWidth: 2.5,
            tension: 0.3,
            pointRadius: 4,
            fill: false
          },
          {
            label: b.state_name,
            data: trendB.map(t => Number((Number(t.total_population) / div).toFixed(2))),
            borderColor: '#f467a8',
            backgroundColor: 'rgba(244, 103, 168, 0.14)',
            borderWidth: 2.5,
            tension: 0.3,
            pointRadius: 4,
            fill: false
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: '#cbd5e1', font: { size: 11 }, boxWidth: 12 } },
          tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}: ${ctx.parsed.y} ${unit}` } }
        },
        scales: {
          x: { grid: { color: 'rgba(148, 163, 184, 0.08)' }, ticks: { color: '#cbd5e1', font: { size: 10.5 } } },
          y: {
            beginAtZero: false,
            grid: { color: 'rgba(148, 163, 184, 0.14)' },
            ticks: { color: '#cbd5e1', font: { size: 10 }, callback: (v) => `${v}${unit}` }
          }
        }
      }
    });

    // 3. Head-to-Head Metrics Table
    const rows = [
      { label: 'State Rank (SEDI 2025-26)', key: 'state_rank', better: 'low', fmt: (v) => String(v), diff: (x, y) => `${Math.abs(x - y)} rank${Math.abs(x - y) === 1 ? '' : 's'}` },
      { label: 'SEDI 2025-26 Score', key: 'sedi_score', better: 'high', fmt: (v) => Number(v).toFixed(3), diff: (x, y) => `${(x - y >= 0 ? '+' : '')}${(x - y).toFixed(3)}` },
      { label: 'Literacy / Education Rate', key: 'literacy_rate', better: 'high', fmt: (v) => `${Number(v).toFixed(1)}%`, diff: (x, y) => `${(x - y >= 0 ? '+' : '')}${(x - y).toFixed(1)}%` },
      { label: 'Total Population (2026)', key: 'total_population', better: 'none', fmt: (v) => formatIndianCompact(v), diff: (x, y) => `${(x - y >= 0 ? '+' : '-')}${formatIndianCompact(Math.abs(x - y))}` },
      { label: 'Crime Rate (per 1L)', key: 'crime_rate_per_1L', better: 'low', fmt: (v) => Number(v).toFixed(1), diff: (x, y) => `${(x - y >= 0 ? '+' : '')}${(x - y).toFixed(1)}` },
      { label: 'Rape Rate (per 1L)', key: 'rape_rate_per_1L', better: 'low', fmt: (v) => Number(v).toFixed(1), diff: (x, y) => `${(x - y >= 0 ? '+' : '')}${(x - y).toFixed(1)}` },
      { label: 'Murder Rate (per 1L)', key: 'murder_rate_per_1L', better: 'low', fmt: (v) => Number(v).toFixed(1), diff: (x, y) => `${(x - y >= 0 ? '+' : '')}${(x - y).toFixed(1)}` },
      { label: 'Total Crimes', key: 'total_crimes', better: 'low', fmt: (v) => Number(v).toLocaleString('en-IN'), diff: (x, y) => `${(x - y >= 0 ? '+' : '-')}${Math.abs(x - y).toLocaleString('en-IN')}` },
      { label: 'Budget (FY 2025-26)', key: 'budget_crores', better: 'high', fmt: (v) => `\u20B9 ${Number(v).toLocaleString('en-IN')} Cr`, diff: (x, y) => `${(x - y >= 0 ? '+' : '-')}\u20B9 ${Math.abs(x - y).toLocaleString('en-IN')} Cr` },
      { label: 'GDP Per Capita', key: 'gdp_per_capita_inr', better: 'high', fmt: (v) => `\u20B9 ${Number(v).toLocaleString('en-IN')}`, diff: (x, y) => `${(x - y >= 0 ? '+' : '-')}\u20B9 ${Math.abs(x - y).toLocaleString('en-IN')}` },
      { label: 'HDI Score', key: 'hdi_score', better: 'high', fmt: (v) => Number(v).toFixed(3), diff: (x, y) => `${(x - y >= 0 ? '+' : '')}${(x - y).toFixed(3)}` },
      { label: 'Healthcare Index', key: 'healthcare_index', better: 'high', fmt: (v) => Number(v).toFixed(1), diff: (x, y) => `${(x - y >= 0 ? '+' : '')}${(x - y).toFixed(1)}` },
      { label: 'Total Area', key: 'total_area_sqkm', better: 'none', fmt: (v) => `${Number(v).toLocaleString('en-IN')} km\u00B2`, diff: (x, y) => `${(x - y >= 0 ? '+' : '-')}${Math.abs(x - y).toLocaleString('en-IN')} km\u00B2` },
      { label: 'Total Districts', key: 'total_districts', better: 'none', fmt: (v) => String(v), diff: (x, y) => `${(x - y >= 0 ? '+' : '')}${x - y}` },
      { label: 'Total Villages', key: 'total_villages', better: 'none', fmt: (v) => Number(v).toLocaleString('en-IN'), diff: (x, y) => `${(x - y >= 0 ? '+' : '-')}${Math.abs(x - y).toLocaleString('en-IN')}` }
    ];

    document.getElementById('cmpTableBody').innerHTML = rows.map(r => {
      const va = Number(a[r.key]);
      const vb = Number(b[r.key]);
      let clsA = '';
      let clsB = '';
      if (r.better === 'high' && va !== vb) {
        if (va > vb) clsA = 'cmp-win'; else clsB = 'cmp-win';
      } else if (r.better === 'low' && va !== vb) {
        if (va < vb) clsA = 'cmp-win'; else clsB = 'cmp-win';
      }
      return `
        <tr>
          <td><strong>${r.label}</strong></td>
          <td class="${clsA}">${r.fmt(va)}</td>
          <td class="${clsB}">${r.fmt(vb)}</td>
          <td class="cmp-diff">${r.diff(va, vb)}</td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    console.error('Comparison error:', err);
  }
}

// ==================== REPORTS PANEL ====================
let rptInitialized = false;

const reportConfigs = {
  master: {
    title: 'Executive Summary Report',
    cols: [
      { label: 'Rank', key: 'state_rank' },
      { label: 'Code', key: 'state_code' },
      { label: 'State / UT', key: 'state_name' },
      { label: 'Capital', key: 'capital_city' },
      { label: 'Chief Minister', key: 'chief_minister' },
      { label: 'SEDI 2025-26', key: 'sedi_score', fmt: (v) => Number(v).toFixed(3) },
      { label: 'Literacy %', key: 'literacy_rate', fmt: (v) => `${Number(v).toFixed(1)}%` },
      { label: 'Population', key: 'total_population', fmt: formatIndianCompact },
      { label: 'Crime / 1L', key: 'crime_rate_per_1L', fmt: (v) => Number(v).toFixed(1) },
      { label: 'Budget (Cr)', key: 'budget_crores', fmt: (v) => `\u20B9 ${Number(v).toLocaleString('en-IN')}` }
    ]
  },
  education: {
    title: 'Education & SEDI 2025-26 Report',
    cols: [
      { label: 'SEDI Rank', key: 'state_rank' },
      { label: 'State / UT', key: 'state_name' },
      { label: 'Region', key: 'region' },
      { label: 'SEDI Score', key: 'sedi_score', fmt: (v) => Number(v).toFixed(3) },
      { label: 'Literacy %', key: 'literacy_rate', fmt: (v) => `${Number(v).toFixed(1)}%` },
      { label: 'HDI Score', key: 'hdi_score', fmt: (v) => Number(v).toFixed(3) },
      { label: 'Districts', key: 'total_districts' }
    ]
  },
  crime: {
    title: 'Crime & Safety Report (NCRB)',
    cols: [
      { label: 'State / UT', key: 'state_name' },
      { label: 'Code', key: 'state_code' },
      { label: 'Crime Rate / 1L', key: 'crime_rate_per_1L', fmt: (v) => Number(v).toFixed(1) },
      { label: 'Rape Rate / 1L', key: 'rape_rate_per_1L', fmt: (v) => Number(v).toFixed(1) },
      { label: 'Murder Rate / 1L', key: 'murder_rate_per_1L', fmt: (v) => Number(v).toFixed(1) },
      { label: 'Total Crimes', key: 'total_crimes', fmt: (v) => Number(v).toLocaleString('en-IN') }
    ]
  },
  economy: {
    title: 'Budget & Economy Report (FY 2025-26)',
    cols: [
      { label: 'State / UT', key: 'state_name' },
      { label: 'Chief Minister', key: 'chief_minister' },
      { label: 'Budget (\u20B9 Cr)', key: 'budget_crores', fmt: (v) => `\u20B9 ${Number(v).toLocaleString('en-IN')}` },
      { label: 'GDP Per Capita', key: 'gdp_per_capita_inr', fmt: (v) => `\u20B9 ${Number(v).toLocaleString('en-IN')}` },
      { label: 'HDI Score', key: 'hdi_score', fmt: (v) => Number(v).toFixed(3) },
      { label: 'Healthcare Index', key: 'healthcare_index', fmt: (v) => Number(v).toFixed(1) }
    ]
  },
  demographics: {
    title: 'Demographics & Geography Report',
    cols: [
      { label: 'State / UT', key: 'state_name' },
      { label: 'Capital', key: 'capital_city' },
      { label: 'Total Population', key: 'total_population', fmt: (v) => Number(v).toLocaleString('en-IN') },
      { label: 'Male Pop.', key: 'male_population', fmt: (v) => Number(v).toLocaleString('en-IN') },
      { label: 'Female Pop.', key: 'female_population', fmt: (v) => Number(v).toLocaleString('en-IN') },
      { label: 'Area (km\u00B2)', key: 'total_area_sqkm', fmt: (v) => Number(v).toLocaleString('en-IN') },
      { label: 'Districts', key: 'total_districts' },
      { label: 'Villages', key: 'total_villages', fmt: (v) => Number(v).toLocaleString('en-IN') }
    ]
  }
};

function getReportRows(scope, type) {
  let rows = scope === 'all'
    ? Object.values(statesByName)
    : (statesByName[scope] ? [statesByName[scope]] : []);

  if (type === 'education' || type === 'master') {
    rows = [...rows].sort((a, b) => Number(a.state_rank) - Number(b.state_rank));
  } else if (type === 'crime') {
    rows = [...rows].sort((a, b) => Number(b.crime_rate_per_1L) - Number(a.crime_rate_per_1L));
  } else if (type === 'economy') {
    rows = [...rows].sort((a, b) => Number(b.budget_crores) - Number(a.budget_crores));
  } else {
    rows = [...rows].sort((a, b) => Number(b.total_population) - Number(a.total_population));
  }
  return rows;
}

function downloadFile(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function exportReportCSV(scope, type) {
  const cfg = reportConfigs[type] || reportConfigs.master;
  const rows = getReportRows(scope, type);
  const header = cfg.cols.map(c => `"${c.label}"`).join(',');
  const body = rows.map(r => cfg.cols.map(c => {
    const val = r[c.key] ?? '';
    return typeof val === 'string' ? `"${val.replace(/"/g, '""')}"` : val;
  }).join(','));
  const slug = `${scope === 'all' ? 'all_india' : scope.toLowerCase().replace(/\s+/g, '_')}_${type}_2026.csv`;
  downloadFile([header, ...body].join('\n'), slug, 'text/csv;charset=utf-8;');
}

function exportReportJSON(scope, type) {
  const cfg = reportConfigs[type] || reportConfigs.master;
  const rows = getReportRows(scope, type);
  const payload = {
    report_title: cfg.title,
    scope: scope === 'all' ? 'All India (36 States/UTs)' : scope,
    source: 'MySQL: india_state_analytics',
    generated_at: new Date().toISOString(),
    count: rows.length,
    data: rows
  };
  const slug = `${scope === 'all' ? 'all_india' : scope.toLowerCase().replace(/\s+/g, '_')}_${type}_2026.json`;
  downloadFile(JSON.stringify(payload, null, 2), slug, 'application/json;charset=utf-8;');
}

function initAndRenderReports() {
  const scopeSel = document.getElementById('rptScope');
  const typeSel = document.getElementById('rptType');
  const names = Object.keys(statesByName).sort();
  if (!names.length) return;

  if (!rptInitialized) {
    scopeSel.innerHTML = `<option value="all">All India (${names.length} States/UTs)</option>` +
      names.map(n => `<option value="${n}">${n}</option>`).join('');

    scopeSel.addEventListener('change', renderReportPreview);
    typeSel.addEventListener('change', renderReportPreview);
    document.getElementById('btnRptCsv').addEventListener('click', () => exportReportCSV(scopeSel.value, typeSel.value));
    document.getElementById('btnRptJson').addEventListener('click', () => exportReportJSON(scopeSel.value, typeSel.value));
    document.getElementById('btnRptPrint').addEventListener('click', () => window.print());
    document.querySelectorAll('[data-quick-report]').forEach(btn => {
      btn.addEventListener('click', () => {
        const type = btn.dataset.quickReport;
        typeSel.value = type;
        scopeSel.value = 'all';
        renderReportPreview();
        exportReportCSV('all', type);
      });
    });
    rptInitialized = true;
  }

  renderReportPreview();
}

function renderReportPreview() {
  const scope = document.getElementById('rptScope').value;
  const type = document.getElementById('rptType').value;
  const cfg = reportConfigs[type] || reportConfigs.master;
  const rows = getReportRows(scope, type);

  document.getElementById('rptPreviewTitle').innerHTML =
    `<i class="fa-solid fa-file-lines blue-text"></i> ${scope === 'all' ? 'India' : scope} &ndash; ${cfg.title}`;
  document.getElementById('rptPreviewMeta').textContent =
    `Scope: ${scope === 'all' ? `All India (${rows.length} States/UTs)` : scope} \u2022 Source: MySQL (india_state_analytics)`;
  document.getElementById('rptPreviewDate').textContent =
    new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  // Summary KPI Strip
  const totalPop = rows.reduce((a, r) => a + Number(r.total_population || 0), 0);
  const avgSedi = rows.reduce((a, r) => a + Number(r.sedi_score || 0), 0) / Math.max(1, rows.length);
  const avgLit = rows.reduce((a, r) => a + Number(r.literacy_rate || 0), 0) / Math.max(1, rows.length);
  const totalBudget = rows.reduce((a, r) => a + Number(r.budget_crores || 0), 0);

  document.getElementById('rptSummaryStrip').innerHTML = `
    <div class="rpt-stat"><span>Total Population</span><strong>${formatIndianCompact(totalPop)}</strong></div>
    <div class="rpt-stat"><span>Avg SEDI 2025-26</span><strong>${avgSedi.toFixed(3)}</strong></div>
    <div class="rpt-stat"><span>Avg Literacy Rate</span><strong>${avgLit.toFixed(1)}%</strong></div>
    <div class="rpt-stat"><span>Total Budget (FY 25-26)</span><strong>\u20B9 ${totalBudget.toLocaleString('en-IN')} Cr</strong></div>
  `;

  document.getElementById('rptPreviewHead').innerHTML =
    `<tr>${cfg.cols.map(c => `<th>${c.label}</th>`).join('')}</tr>`;

  document.getElementById('rptPreviewBody').innerHTML = rows.map(r =>
    `<tr>${cfg.cols.map(c => `<td>${c.fmt ? c.fmt(r[c.key]) : (r[c.key] ?? '')}</td>`).join('')}</tr>`
  ).join('');
}

// ==================== ABOUT PANEL ====================
function renderAboutPanel() {
  const states = Object.values(statesByName);
  const totalDistricts = states.reduce((acc, s) => acc + Number(s.total_districts || 0), 0);
  document.getElementById('aboutStatesCount').textContent = String(states.length || 36);
  document.getElementById('aboutDistrictsCount').textContent = totalDistricts.toLocaleString('en-IN');
  if (nationalSummary) {
    document.getElementById('aboutTotalPop').textContent = `${Number(nationalSummary.total_population_cr).toFixed(1)} Cr`;
  }
}
