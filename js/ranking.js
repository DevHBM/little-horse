/**
 * ====================================================================
 * Ranking HBM Brasil - Controlador de Interface (UI)
 * ====================================================================
 * 
 * Responsável por gerenciar o ciclo de vida do ranking público,
 * renderizar o pódio TOP 3, a lista executiva de 4º ao 10º,
 * atualizar os indicadores estatísticos e o relógio de sincronização.
 */

(function (window, document) {
  'use strict';

  // Configurações Globais
  const SHEET_ID = (window.HBM_CONFIG && window.HBM_CONFIG.SHEET_ID) || '109tr9R9fN0wLBjLYomoXdpTKzUN1C6Fjzafj5GTpRHY';
  const SHEET_GID = (window.HBM_CONFIG && window.HBM_CONFIG.SHEET_GID) || '0';
  const REFRESH_INTERVAL = (window.HBM_CONFIG && window.HBM_CONFIG.REFRESH_INTERVAL_MS) || 60000;

  let currentConsultants = [];

  document.addEventListener('DOMContentLoaded', () => {
    setDynamicMonth();
    loadActiveDataset();
    setInterval(() => {
      loadActiveDataset();
    }, REFRESH_INTERVAL);
  });

  /**
   * Atualiza o badge com o mês e ano corrente em português
   */
  function setDynamicMonth() {
    try {
      const badge = document.getElementById('current-month-badge');
      if (badge) {
        const now = new Date();
        const month = now.toLocaleDateString('pt-BR', { month: 'long' });
        const year = now.getFullYear();
        badge.textContent = `${month.charAt(0).toUpperCase() + month.slice(1)} / ${year}`;
      }
    } catch (e) { }
  }

  /**
   * Dispara a leitura da planilha e atualiza todos os componentes da tela
   */
  async function loadActiveDataset() {
    if (!window.SheetsAPI) {
      console.error('SheetsAPI não encontrado. Certifique-se de carregar js/sheets-api.js antes de js/ranking.js.');
      return;
    }

    try {
      const consultants = await window.SheetsAPI.loadConsultants(SHEET_ID, SHEET_GID);
      currentConsultants = consultants || [];
      renderRanking();
      updateStats();
      updateLastSync();
    } catch (err) {
      console.error('Erro ao sincronizar ranking:', err);
      currentConsultants = [];
      renderRanking();
      updateStats();
      updateLastSync();
    }
  }

  /**
   * Renderiza a visão geral do ranking (pódio e lista)
   */
  function renderRanking() {
    const podiumArea = document.getElementById('podium-area');
    const listArea = document.getElementById('rank-list-area');

    if (!currentConsultants || currentConsultants.length === 0) {
      if (podiumArea) {
        podiumArea.innerHTML = `
          <div style="grid-column: 1 / -1; text-align: center; color: var(--text-muted); padding: 40px 10px; font-size: 13px; font-weight: 500;">
            Carregando dados da planilha oficial...
          </div>
        `;
      }
      if (listArea) {
        listArea.innerHTML = '';
      }
      return;
    }

    const sorted = [...currentConsultants].sort((a, b) => b.vendas - a.vendas);
    renderPodium(sorted.slice(0, 3));
    renderList(sorted.slice(3, 10), sorted[0] ? sorted[0].vendas : 100);
  }

  /**
   * Renderiza os 3 primeiros colocados no pódio com medalhas e coroa
   * @param {Array} top3 
   */
  function renderPodium(top3) {
    const podiumArea = document.getElementById('podium-area');
    if (!podiumArea) return;

    const p1 = top3[0];
    const p2 = top3[1];
    const p3 = top3[2];

    const crownSvg = `
      <svg class="crown-clean-svg" viewBox="0 0 24 24" fill="none" stroke="#d97706" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5z"/>
        <path d="M5 19h14"/>
      </svg>
    `;

    let html = '';

    // 2º LUGAR (Prata)
    if (p2) {
      html += `
      <div class="podium-slot rank-2">
        <div class="avatar-clean-ring">
          <div class="avatar-clean-clip">
            ${renderAvatarClean(p2, '2')}
          </div>
          <div class="badge-rank-num">2</div>
        </div>
        <div class="podium-desc">
          <div class="podium-title-name" title="${p2.nome}">${p2.nome}</div>
          <div class="podium-subtitle">${p2.sub || 'Regional'}</div>
          <div class="podium-pill-metric">${p2.vendas} vendas</div>
        </div>
      </div>
      `;
    }

    // 1º LUGAR (Campeão / Ouro)
    if (p1) {
      html += `
      <div class="podium-slot rank-1">
        <div class="crown-container">
          ${crownSvg}
        </div>
        <div class="avatar-clean-ring">
          <div class="avatar-clean-clip">
            ${renderAvatarClean(p1, '1')}
          </div>
          <div class="badge-rank-num">1</div>
        </div>
        <div class="podium-desc">
          <div class="podium-title-name" title="${p1.nome}">${p1.nome}</div>
          <div class="podium-subtitle">${p1.sub || 'Líder HBM'}</div>
          <div class="podium-pill-metric">${p1.vendas} vendas</div>
        </div>
      </div>
      `;
    }

    // 3º LUGAR (Bronze)
    if (p3) {
      html += `
      <div class="podium-slot rank-3">
        <div class="avatar-clean-ring">
          <div class="avatar-clean-clip">
            ${renderAvatarClean(p3, '3')}
          </div>
          <div class="badge-rank-num">3</div>
        </div>
        <div class="podium-desc">
          <div class="podium-title-name" title="${p3.nome}">${p3.nome}</div>
          <div class="podium-subtitle">${p3.sub || 'Regional'}</div>
          <div class="podium-pill-metric">${p3.vendas} vendas</div>
        </div>
      </div>
      `;
    }

    podiumArea.innerHTML = html;
  }

  /**
   * Renderiza a imagem do consultor ou iniciais como fallback
   * @param {Object} person 
   * @param {string|number} rank 
   * @returns {string}
   */
  function renderAvatarClean(person, rank) {
    const avatarText = person.avatar || (window.SheetsAPI ? window.SheetsAPI.getInitials(person.nome) : 'HB');
    const hasPhoto = person.photo && person.photo.trim() !== '';

    if (hasPhoto) {
      return `<img src="${person.photo}" alt="${person.nome}" onerror="this.onerror=null; this.parentElement.innerHTML='<div class=\\'avatar-clean-initials\\'>${avatarText}</div>';" />`;
    }
    return `<div class="avatar-clean-initials">${avatarText}</div>`;
  }

  /**
   * Renderiza a lista de 4º a 10º colocado
   * @param {Array} rest 
   * @param {number} maxSales 
   */
  function renderList(rest, maxSales) {
    const listArea = document.getElementById('rank-list-area');
    if (!listArea) return;

    listArea.innerHTML = '';

    rest.forEach((person, idx) => {
      const position = idx + 4;
      const percent = Math.min(Math.round((person.vendas / (maxSales || 1)) * 100), 100);
      const subtext = person.sub || (person.avatar && person.avatar.length <= 3 ? `REGIONAL ${person.avatar}` : 'CONSULTOR HBM');
      const avatarText = person.avatar || (window.SheetsAPI ? window.SheetsAPI.getInitials(person.nome) : 'HB');
      const hasPhoto = person.photo && person.photo.trim() !== '';

      const row = document.createElement('div');
      row.className = 'clean-row';

      row.innerHTML = `
        <!-- Indicador e Posição -->
        <div class="row-col-rank">
          <span class="row-line-indicator"></span>
          <span>${position}</span>
        </div>

        <!-- Avatar: Imagem do Link-img ou Sigla se não tiver -->
        <div class="row-col-avatar">
          ${hasPhoto
            ? `<img src="${person.photo}" alt="${person.nome}" onerror="this.onerror=null; this.parentElement.innerHTML='<div class=\\'mini-initials\\'>${avatarText}</div>';" />`
            : `<div class="mini-initials">${avatarText}</div>`
          }
        </div>

        <!-- Nome e Regional -->
        <div class="row-col-name">
          <div class="row-person-name" title="${person.nome}">${person.nome}</div>
          <div class="row-person-sub">${subtext}</div>
        </div>

        <!-- Barra de Progresso Fina e Vendas -->
        <div class="row-col-progress">
          <div class="progress-bar-bg">
            <div class="progress-bar-val" style="width: ${percent}%;"></div>
          </div>
          <div class="row-sales-count">
            ${person.vendas} <span class="lbl">vendas</span>
          </div>
        </div>
      `;

      listArea.appendChild(row);
    });
  }

  /**
   * Atualiza os cards de métricas (Total, Líder, Quantidade)
   */
  function updateStats() {
    const statTotalEl = document.getElementById('stat-total-sales');
    const statLeaderEl = document.getElementById('stat-leader-sales');
    const statCountEl = document.getElementById('stat-total-count');

    if (currentConsultants.length === 0) {
      if (statTotalEl) statTotalEl.textContent = '-';
      if (statLeaderEl) statLeaderEl.textContent = '-';
      if (statCountEl) statCountEl.textContent = '0';
      return;
    }

    const sorted = [...currentConsultants].sort((a, b) => b.vendas - a.vendas);
    const totalSales = currentConsultants.reduce((acc, c) => acc + (c.vendas || 0), 0);
    const leader = sorted[0];

    if (statTotalEl) statTotalEl.textContent = totalSales.toLocaleString('pt-BR');
    if (statLeaderEl && leader) statLeaderEl.textContent = `${leader.vendas} un.`;
    if (statCountEl) statCountEl.textContent = currentConsultants.length;
  }

  /**
   * Atualiza o rodapé institucional com o timestamp da última sincronização
   */
  function updateLastSync() {
    const timeEl = document.getElementById('last-sync-time');
    if (timeEl) {
      const now = new Date();
      const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      timeEl.textContent = `Sincronizado • Atualizado às ${timeStr}`;
    }
  }

})(window, document);
