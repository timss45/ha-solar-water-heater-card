/**
 * 真空管太阳能热水器卡片 (Home Assistant Lovelace custom card)
 * 零依赖，单个文件直接用。
 */

const CARD_TAG = 'solar-water-heater-card';

const DEFAULT_CONFIG = {
  title: '太阳能热水器',
  tank_temp: '',
  water_level: '',
  water_fill: '',
  heater: '',
  energy_today: '',
};

const ICONS = {
  thermometer: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v9.2a5 5 0 1 0 6 0V5a3 3 0 0 0-3-3zm0 17a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5zM11 5a1 1 0 0 1 2 0v8.3a4 4 0 0 0-2 0V5z"/></svg>',
  drop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2S5.6 9.4 5.6 14a6.4 6.4 0 0 0 12.8 0C18.4 9.4 12 2.2 12 2.2zm0 17.6a4.2 4.2 0 0 1-4.2-4.2c0-2.6 3.1-6.6 4.2-8 1.1 1.4 4.2 5.4 4.2 8A4.2 4.2 0 0 1 12 19.8z"/></svg>',
  tap: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h9v3h-3v4.2a6 6 0 0 1 5 5.9V21h-3v-4.9a3 3 0 0 0-3-3 3 3 0 0 0-3 3V21H5v-8.9a6 6 0 0 1 3-5.2V6H5V3zm12 4h3a1 1 0 0 1 1 1v3h-4V7z"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.2 2 4 13.6h6.4L9 22l9.2-11.6H12L13.2 2z"/></svg>',
  sun: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zm0 8.5a3 3 0 1 1 0-6 3 3 0 0 1 0 6zM11 1h2v3.2h-2V1zm0 18.8h2V23h-2v-3.2zM1 11h3.2v2H1v-2zm18.8 0H23v2h-3.2v-2zM3.8 5.6 6 3.4l2.3 2.3-2.2 2.2L3.8 5.6zm12.9 12.9 2.2-2.2 2.3 2.3-2.2 2.2-2.3-2.3zM18.2 5.6 16 3.4l-2.3 2.3 2.2 2.2 2.3-2.3zM5.6 18.5 3.4 20.7l2.3 2.3 2.2-2.2-2.3-2.3z"/></svg>',
};

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function mixColor(from, to, ratio) {
  const t = clamp(ratio, 0, 1);
  const a = from.replace('#', '');
  const b = to.replace('#', '');
  const out = [0, 2, 4].map((i) => {
    const av = parseInt(a.slice(i, i + 2), 16);
    const bv = parseInt(b.slice(i, i + 2), 16);
    return Math.round(av + (bv - av) * t).toString(16).padStart(2, '0');
  });
  return `#${out.join('')}`;
}

function temperatureColor(temp) {
  if (temp <= 20) return '#42a5f5';
  if (temp <= 40) return mixColor('#42a5f5', '#ffb74d', (temp - 20) / 20);
  if (temp <= 70) return mixColor('#ffb74d', '#e53935', (temp - 40) / 30);
  return '#b71c1c';
}

function isOn(entity) {
  if (!entity) return false;
  const value = String(entity.state).toLowerCase();
  return ['on', 'open', 'true', '1', 'running', 'active', 'heating', 'heat', 'yes'].includes(value);
}

class SolarWaterHeaterCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = { ...DEFAULT_CONFIG };
    this._hass = null;

    this.shadowRoot.addEventListener('click', (event) => {
      const target = event.composedPath().find(
        (node) => node instanceof HTMLElement && node.dataset && node.dataset.entity
      );
      if (!target || !this._hass) return;
      const entityId = target.dataset.entity;
      if (!this._hass.states[entityId]) return;
      event.preventDefault();
      this.dispatchEvent(
        new CustomEvent('hass-more-info', {
          detail: { entityId },
          bubbles: true,
          composed: true,
        })
      );
    });
  }

  setConfig(config) {
    if (!config || typeof config !== 'object') {
      throw new Error('太阳能热水器卡片：配置不能为空');
    }
    const keys = Object.keys(DEFAULT_CONFIG);
    const provided = keys.some((key) => key !== 'title' && config[key]);
    if (!provided) {
      throw new Error('太阳能热水器卡片：至少配置一个实体');
    }
    this._config = { ...DEFAULT_CONFIG, ...config };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  getCardSize() {
    return 4;
  }

  _entity(key) {
    const id = this._config[key];
    if (!id || !this._hass) return null;
    const entity = this._hass.states[id];
    if (!entity || entity.state === 'unavailable' || entity.state === 'unknown') return null;
    return entity;
  }

  _number(key) {
    const entity = this._entity(key);
    if (!entity) return null;
    const value = parseFloat(entity.state);
    return Number.isFinite(value) ? value : null;
  }

  _render() {
    if (!this._hass) return;

    const cfg = this._config;
    const tank = this._number('tank_temp');
    const level = this._number('water_level');
    const energy = this._number('energy_today');
    const fillEntity = this._entity('water_fill');
    const heaterEntity = this._entity('heater');
    const filling = isOn(fillEntity);
    const heating = isOn(heaterEntity);
    const tankEntity = this._entity('tank_temp');
    const levelEntity = this._entity('water_level');
    const energyEntity = this._entity('energy_today');

    const tankUnit = tankEntity?.attributes?.unit_of_measurement || '°C';
    const energyUnit = energyEntity?.attributes?.unit_of_measurement || 'kWh';
    const tankColor = temperatureColor(tank ?? 20);
    const levelPct = level === null ? 0 : clamp(level, 0, 100);
    const waterHeight = (164 * levelPct) / 100;
    const waterY = 182 - waterHeight;
    const badgeText = filling ? '上水中' : heating ? '加热中' : '待机';
    const badgeActive = filling || heating;
    const tankText = tank === null ? '—' : `${Math.round(tank)}°`;
    const textOnWater = waterY < 96;
    const tankTextFill = textOnWater ? '#ffffff' : '#37474f';
    const tankTextStroke = textOnWater ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.7)';
    const levelText = level === null ? '—' : `${Math.round(level)}`;
    const energyText = energy === null ? '—' : energy.toFixed(2);

    const metric = (label, value, unit, icon, entity) => {
      const id = entity ? this._config[entity] : '';
      const clickable = id && this._hass.states[id] ? ` data-entity="${escapeHtml(id)}"` : '';
      return `<div class="metric"${clickable}>
        <span class="metric-icon">${icon}</span>
        <div class="metric-text">
          <div class="metric-label">${label}</div>
          <div class="metric-value">${value}<small>${unit}</small></div>
        </div>
      </div>`;
    };

    const status = (label, on, onText, offText, icon, key) => {
      const entity = this._entity(key);
      const id = entity ? this._config[key] : '';
      const clickable = id && this._hass.states[id] ? ` data-entity="${escapeHtml(id)}"` : '';
      return `<div class="status${on ? ' on' : ''}"${clickable}>
        <span class="status-icon">${icon}</span>
        <span class="status-label">${label}</span>
        <span class="status-value">${on ? onText : offText}</span>
        <span class="status-dot"></span>
      </div>`;
    };

    const svg = `<svg class="drawing" viewBox="0 0 235 200" role="img" aria-label="真空管太阳能热水器示意图">
      <defs>
        <linearGradient id="swh-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${tankColor}" stop-opacity="0.95"/>
          <stop offset="100%" stop-color="${mixColor(tankColor, '#1565c0', 0.5)}" stop-opacity="0.95"/>
        </linearGradient>
        <linearGradient id="swh-tube" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#263238"/>
          <stop offset="48%" stop-color="#1565c0"/>
          <stop offset="100%" stop-color="#ef6c00"/>
        </linearGradient>
        <clipPath id="swh-clip"><rect x="104" y="18" width="100" height="164" rx="22"/></clipPath>
      </defs>

      <g opacity="0.9">
        <circle cx="22" cy="30" r="7" fill="none" stroke="#ffb74d" stroke-width="2"/>
        <g stroke="#ffb74d" stroke-width="2" stroke-linecap="round">
          <line x1="22" y1="14" x2="22" y2="19"/><line x1="10" y1="30" x2="15" y2="30"/>
          <line x1="29" y1="30" x2="34" y2="30"/><line x1="13.5" y1="21.5" x2="17" y2="25"/>
          <line x1="27" y1="21.5" x2="30.5" y2="25"/>
        </g>
      </g>

      <g stroke-linecap="round">
        <line x1="12" y1="72" x2="24" y2="142" stroke="url(#swh-tube)" stroke-width="11"/>
        <line x1="27" y1="72" x2="39" y2="142" stroke="url(#swh-tube)" stroke-width="11"/>
        <line x1="42" y1="72" x2="54" y2="142" stroke="url(#swh-tube)" stroke-width="11"/>
        <line x1="57" y1="72" x2="69" y2="142" stroke="url(#swh-tube)" stroke-width="11"/>
        <line x1="72" y1="72" x2="84" y2="142" stroke="url(#swh-tube)" stroke-width="11"/>
        <line x1="87" y1="72" x2="99" y2="142" stroke="url(#swh-tube)" stroke-width="11"/>
      </g>
      <line x1="18" y1="147" x2="105" y2="147" stroke="#455a64" stroke-width="13" stroke-linecap="round"/>
      <text x="55" y="172" text-anchor="middle" class="svg-label">真空管集热</text>

      <path class="pipe${filling ? ' flowing' : ''}" d="M104 44 H80 V26"
        fill="none" stroke="${filling ? '#29b6f6' : 'var(--divider-color)'}" stroke-width="3" stroke-linecap="round"/>
      <circle cx="80" cy="22" r="6" fill="${filling ? 'var(--primary-color)' : 'var(--divider-color)'}"/>
      <path d="M76 22h8M80 18v8" stroke="var(--card-background-color)" stroke-width="1.5" stroke-linecap="round"/>
      <text x="80" y="9" text-anchor="middle" class="svg-label">上水</text>

      <rect x="104" y="18" width="100" height="164" rx="22" fill="rgba(128,128,128,0.10)" stroke="var(--divider-color)" stroke-width="2"/>
      <g clip-path="url(#swh-clip)">
        <rect x="104" y="${waterY}" width="100" height="${waterHeight}" fill="url(#swh-water)"/>
        <path d="M104 ${waterY} q 12 -4 25 0 t 25 0 t 25 0 t 25 0 v 10 h -100 z" fill="${tankColor}" opacity="0.35"/>
      </g>
      <g stroke="var(--divider-color)" stroke-width="1" opacity="0.55">
        <line x1="204" y1="60" x2="211" y2="60"/><line x1="204" y1="100" x2="211" y2="100"/><line x1="204" y1="140" x2="211" y2="140"/>
      </g>
      <text x="154" y="106" text-anchor="middle" class="tank-temp" fill="${tankTextFill}" style="stroke:${tankTextStroke}">${tankText}</text>
      <text x="154" y="126" text-anchor="middle" class="svg-label">水温</text>
    </svg>`;

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }
        * { box-sizing: border-box; }
        ha-card { display: block; padding: 16px; background: var(--card-background-color); color: var(--primary-text-color); border-radius: var(--ha-card-border-radius, 12px); }
        .header { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
        .title { font-size: 16px; font-weight: 600; letter-spacing: .2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .badge { flex: none; font-size: 11px; padding: 3px 10px; border-radius: 999px; background: rgba(127,127,127,.16); color: var(--secondary-text-color); }
        .badge.active { background: rgba(46,125,50,.18); color: #43a047; }
        .body { display: grid; grid-template-columns: 190px 1fr; gap: 8px; align-items: center; }
        .drawing { width: 100%; height: auto; display: block; }
        .svg-label { font-size: 10px; fill: var(--secondary-text-color); }
        .tank-temp { font-size: 32px; font-weight: 700; paint-order: stroke fill; stroke: rgba(0,0,0,0.35); stroke-width: 3px; stroke-linejoin: round; }
        .pipe.flowing { stroke-dasharray: 7 5; animation: swh-flow 1s linear infinite; }
        @keyframes swh-flow { to { stroke-dashoffset: -24; } }
        .metrics { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
        .metric { display: flex; align-items: center; gap: 10px; padding: 7px 8px; border-radius: 10px; background: rgba(127,127,127,.08); }
        .metric[data-entity], .status[data-entity] { cursor: pointer; }
        .metric[data-entity]:hover, .status[data-entity]:hover { background: rgba(127,127,127,.16); }
        .metric-icon, .status-icon { flex: none; width: 22px; height: 22px; color: var(--secondary-text-color); }
        .metric-icon svg, .status-icon svg { width: 100%; height: 100%; fill: currentColor; }
        .metric-text { min-width: 0; }
        .metric-label { font-size: 11px; color: var(--secondary-text-color); }
        .metric-value { font-size: 19px; font-weight: 600; line-height: 1.25; white-space: nowrap; }
        .metric-value small { font-size: 11px; font-weight: 400; margin-left: 3px; color: var(--secondary-text-color); }
        .footer { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 12px; }
        .status { display: flex; align-items: center; gap: 7px; padding: 9px 10px; border-radius: 10px; background: rgba(127,127,127,.08); }
        .status-label { font-size: 12px; color: var(--secondary-text-color); white-space: nowrap; }
        .status-value { font-size: 12px; font-weight: 600; margin-left: auto; white-space: nowrap; }
        .status-dot { flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--divider-color); }
        .status.on .status-icon { color: #43a047; }
        .status.on .status-dot { background: #43a047; box-shadow: 0 0 0 3px rgba(67,160,71,.18); }
        @media (max-width: 460px) {
          .body { grid-template-columns: 150px 1fr; }
          .footer { grid-template-columns: 1fr; }
        }
      </style>
      <ha-card>
        <div class="card">
          <div class="header">
            <div class="title">${escapeHtml(cfg.title)}</div>
            <div class="badge${badgeActive ? ' active' : ''}">${badgeText}</div>
          </div>
          <div class="body">
            <div class="visual">${svg}</div>
            <div class="metrics">
              ${metric('水温', tankText, tankUnit, ICONS.thermometer, 'tank_temp')}
              ${metric('水位', levelText, '%', ICONS.drop, 'water_level')}
              ${cfg.energy_today ? metric('今日集热', energyText, energyUnit, ICONS.sun, 'energy_today') : ''}
            </div>
          </div>
          <div class="footer">
            ${cfg.water_fill ? status('上水', filling, '上水中', '已关闭', ICONS.tap, 'water_fill') : ''}
            ${cfg.heater ? status('加热', heating, '加热中', '已关闭', ICONS.bolt, 'heater') : ''}
          </div>
        </div>
      </ha-card>
    `;
  }
}

if (!customElements.get(CARD_TAG)) {
  customElements.define(CARD_TAG, SolarWaterHeaterCard);
}
