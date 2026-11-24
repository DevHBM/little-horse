// Configurações
    let SHEET_ID = (window.HBM_CONFIG && window.HBM_CONFIG.SHEET_ID) || '109tr9R9fN0wLBjLYomoXdpTKzUN1C6Fjzafj5GTpRHY';
    let SHEET_GID = (window.HBM_CONFIG && window.HBM_CONFIG.SHEET_GID) || '0';
    let REFRESH_INTERVAL = (window.HBM_CONFIG && window.HBM_CONFIG.REFRESH_INTERVAL_MS) || 60000;

    let allConsultants = [];
    let filteredConsultants = [];

    document.addEventListener('DOMContentLoaded', () => {
      // Carrega ID customizado do localStorage se existir
      try {
        const customId = localStorage.getItem('hbm_custom_sheet_id');
        const customGid = localStorage.getItem('hbm_custom_sheet_gid');
        if (customId) SHEET_ID = customId;
        if (customGid) SHEET_GID = customGid;
      } catch (e) { }

      updateConfigInputs();
      loadAdminData();

      // Auto-atualização periódica
      setInterval(() => {
        loadAdminData();
      }, REFRESH_INTERVAL);
    });

    function updateConfigInputs() {
      const idInput = document.getElementById('input-sheet-id');
      const gidInput = document.getElementById('input-sheet-gid');
      const activeLabel = document.getElementById('active-sheet-id');
      const openBtn = document.getElementById('btn-open-sheets');

      if (idInput) idInput.value = SHEET_ID;
      if (gidInput) gidInput.value = SHEET_GID;
      if (activeLabel) activeLabel.textContent = `${SHEET_ID.substring(0, 16)}...`;
      if (openBtn) openBtn.href = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/edit#gid=${SHEET_GID}`;
    }

    function saveCustomSheetConfig() {
      const idInput = document.getElementById('input-sheet-id').value.trim();
      const gidInput = document.getElementById('input-sheet-gid').value.trim() || '0';

      if (!idInput) {
        alert('Por favor, informe um ID de planilha válido.');
        return;
      }

      SHEET_ID = idInput;
      SHEET_GID = gidInput;

      try {
        localStorage.setItem('hbm_custom_sheet_id', SHEET_ID);
        localStorage.setItem('hbm_custom_sheet_gid', SHEET_GID);
      } catch (e) { }

      updateConfigInputs();
      loadAdminData();
      alert('Configurações salvas! Sincronizando com a nova planilha...');
    }

    function resetDefaultConfig() {
      try {
        localStorage.removeItem('hbm_custom_sheet_id');
        localStorage.removeItem('hbm_custom_sheet_gid');
      } catch (e) { }

      SHEET_ID = (window.HBM_CONFIG && window.HBM_CONFIG.SHEET_ID) || '109tr9R9fN0wLBjLYomoXdpTKzUN1C6Fjzafj5GTpRHY';
      SHEET_GID = (window.HBM_CONFIG && window.HBM_CONFIG.SHEET_GID) || '0';

      updateConfigInputs();
      loadAdminData();
      alert('Configurações restauradas para o padrão do config.js!');
    }

    // Carregamento via Google Visualization API (JSONP) imune a CORS
    function fetchGoogleSheetsJSONP(sheetId, gid = '0') {
      return new Promise((resolve, reject) => {
        const callbackName = 'adminSheetsCallback_' + Math.floor(Math.random() * 1000000);
        const script = document.createElement('script');

        const timeout = setTimeout(() => {
          cleanup();
          reject(new Error('Timeout ao conectar com o Google Sheets'));
        }, 7000);

        function cleanup() {
          clearTimeout(timeout);
          if (window[callbackName]) {
            try { delete window[callbackName]; } catch (e) { window[callbackName] = undefined; }
          }
          if (script.parentNode) {
            script.parentNode.removeChild(script);
          }
        }

        window[callbackName] = function (data) {
          cleanup();
          try {
            const parsed = parseGvizJSON(data);
            if (parsed && parsed.length > 0) {
              resolve(parsed);
            } else {
              reject(new Error('A planilha retornou vazia'));
            }
          } catch (err) {
            reject(err);
          }
        };

        script.src = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=responseHandler:${callbackName}&gid=${gid}`;
        script.onerror = function () {
          cleanup();
          reject(new Error('Erro de conexão com os servidores do Google'));
        };

        document.head.appendChild(script);
      });
    }

    function parseGvizJSON(data) {
      if (!data || !data.table || !data.table.rows) return null;

      const cols = data.table.cols.map(c => (c.label || c.id || '').trim().toLowerCase());
      const nomeIdx = cols.findIndex(c => c === 'nome' || c.includes('nome') || c.includes('consultor'));
      const avatarIdx = cols.findIndex(c => c === 'avatar' || c.includes('avatar') || c.includes('sigla') || c.includes('reg'));
      const vendasIdx = cols.findIndex(c => c === 'vendas' || c.includes('venda'));
      const metaIdx = cols.findIndex(c => c === 'meta');
      const photoIdx = cols.findIndex(c => c === 'link-img' || c.includes('link-img') || c.includes('foto') || c.includes('img'));

      const result = [];
      data.table.rows.forEach((row, i) => {
        if (!row || !row.c) return;
        const cells = row.c.map(cell => (cell ? cell.v : null));

        const nameVal = (nomeIdx >= 0 && cells[nomeIdx] != null) ? String(cells[nomeIdx]).trim() : (cells[0] ? String(cells[0]).trim() : '');
        if (!nameVal) return;

        const rawAvatar = (avatarIdx >= 0 && cells[avatarIdx] != null) ? String(cells[avatarIdx]).trim() : (cells[1] ? String(cells[1]).trim() : getInitials(nameVal));
        const sales = (vendasIdx >= 0 && cells[vendasIdx] != null) ? parseInt(cells[vendasIdx], 10) || 0 : (parseInt(cells[2], 10) || 0);
        const target = (metaIdx >= 0 && cells[metaIdx] != null) ? parseInt(cells[metaIdx], 10) || 130 : (parseInt(cells[3], 10) || 130);

        let photoUrl = '';
        if (photoIdx >= 0 && cells[photoIdx] != null) {
          photoUrl = String(cells[photoIdx]).trim();
        } else if (cells[4] != null) {
          photoUrl = String(cells[4]).trim();
        }
        const hasValidPhoto = photoUrl.startsWith('http://') || photoUrl.startsWith('https://');

        result.push({
          id: i + 1,
          nome: nameVal,
          avatar: rawAvatar,
          sub: rawAvatar ? `REGIONAL ${rawAvatar}` : 'CONSULTOR HBM',
          photo: hasValidPhoto ? photoUrl : '',
          vendas: sales,
          meta: target
        });
      });

      return result;
    }

    function getInitials(name) {
      if (!name) return 'HB';
      const clean = name.replace(/[^a-zA-Z0-9 ]/g, '').trim();
      const parts = clean.split(' ').filter(Boolean);
      if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
      return clean.substring(0, 2).toUpperCase() || 'HB';
    }

    async function loadAdminData() {
      const statusDot = document.getElementById('sync-dot');
      const statusMsg = document.getElementById('sync-status-msg');

      try {
        const parsed = await fetchGoogleSheetsJSONP(SHEET_ID, SHEET_GID);
        if (parsed && parsed.length > 0) {
          allConsultants = parsed.sort((a, b) => b.vendas - a.vendas);
          filteredConsultants = [...allConsultants];

          if (statusDot) {
            statusDot.className = 'pulse-dot';
          }
          if (statusMsg) {
            statusMsg.textContent = `Planilha Sincronizada (${allConsultants.length} registros)`;
          }

          updateSyncTime();
          updateKPIs();
          renderAdminTable();
          return;
        }
      } catch (err) {
        console.warn('Falha ao carregar do Google Sheets:', err);
        if (statusDot) statusDot.className = 'pulse-dot error';
        if (statusMsg) statusMsg.textContent = `Erro na Conexão: ${err.message}`;
      }
    }

    function updateSyncTime() {
      const label = document.getElementById('last-sync-label');
      if (label) {
        const now = new Date();
        const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        label.textContent = `Última atualização: ${timeStr}`;
      }
    }

    function updateKPIs() {
      if (allConsultants.length === 0) return;

      const totalSales = allConsultants.reduce((acc, c) => acc + (c.vendas || 0), 0);
      const totalTarget = allConsultants.reduce((acc, c) => acc + (c.meta || 0), 0);
      const percentGlobal = totalTarget > 0 ? ((totalSales / totalTarget) * 100).toFixed(1) : '0';
      const leader = allConsultants[0];

      const kpiTotalSales = document.getElementById('kpi-total-sales');
      const kpiTotalTarget = document.getElementById('kpi-total-target');
      const kpiDiffTarget = document.getElementById('kpi-diff-target');
      const kpiRate = document.getElementById('kpi-achievement-rate');
      const kpiFill = document.getElementById('kpi-progress-bar-fill');
      const kpiLeader = document.getElementById('kpi-leader-name');
      const kpiLeaderSales = document.getElementById('kpi-leader-sales');
      const countPill = document.getElementById('consultant-count-pill');

      if (kpiTotalSales) kpiTotalSales.textContent = `${totalSales.toLocaleString('pt-BR')} un.`;
      if (kpiTotalTarget) kpiTotalTarget.textContent = `${totalTarget.toLocaleString('pt-BR')} un.`;

      if (kpiDiffTarget) {
        const diff = totalSales - totalTarget;
        if (diff >= 0) {
          kpiDiffTarget.textContent = `Superavit de +${diff} unidades`;
          kpiDiffTarget.style.color = 'var(--status-success)';
        } else {
          kpiDiffTarget.textContent = `Faltam ${Math.abs(diff)} un. para meta geral`;
          kpiDiffTarget.style.color = 'var(--text-muted)';
        }
      }

      if (kpiRate) kpiRate.textContent = `${percentGlobal}%`;
      if (kpiFill) kpiFill.style.width = `${Math.min(percentGlobal, 100)}%`;

      if (kpiLeader && leader) kpiLeader.textContent = leader.nome;
      if (kpiLeaderSales && leader) kpiLeaderSales.textContent = `${leader.vendas} vendas (${leader.sub})`;
      if (countPill) countPill.textContent = `${allConsultants.length} consultores`;
    }

    function renderAdminTable() {
      const tbody = document.getElementById('admin-table-body');
      if (!tbody) return;

      if (filteredConsultants.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="6" style="text-align: center; color: var(--text-muted); padding: 30px;">
              Nenhum consultor encontrado para a busca.
            </td>
          </tr>
        `;
        return;
      }

      tbody.innerHTML = '';

      filteredConsultants.forEach((c, index) => {
        const position = index + 1;
        const targetPercent = c.meta > 0 ? ((c.vendas / c.meta) * 100) : 0;
        const isAchieved = c.vendas >= c.meta;
        const diff = c.vendas - c.meta;

        let rankTagClass = '';
        if (position === 1) rankTagClass = 'rank-tag-1';
        else if (position === 2) rankTagClass = 'rank-tag-2';
        else if (position === 3) rankTagClass = 'rank-tag-3';

        const row = document.createElement('tr');
        row.innerHTML = `
          <td class="col-rank ${rankTagClass}">${position}º</td>
          <td>
            <div class="user-info-cell">
              <div class="avatar-thumb">
                ${c.photo
                  ? `<img src="${c.photo}" alt="${c.nome}" onerror="this.onerror=null; this.parentElement.innerHTML='<span>${c.avatar}</span>';" />`
                  : `<span>${c.avatar}</span>`
                }
              </div>
              <div class="user-details">
                <span class="user-name">${c.nome}</span>
                <span class="user-sub">${c.sub}</span>
              </div>
            </div>
          </td>
          <td style="text-align: center;" class="cell-numeric">${c.vendas}</td>
          <td style="text-align: center;" class="cell-numeric" style="color: var(--text-secondary);">${c.meta}</td>
          <td>
            <div class="table-progress-box">
              <div class="table-progress-bar">
                <div class="table-progress-fill ${isAchieved ? 'success' : ''}" style="width: ${Math.min(targetPercent, 100)}%;"></div>
              </div>
              <span class="progress-percent-lbl">${targetPercent.toFixed(1)}%</span>
            </div>
          </td>
          <td style="text-align: right;">
            ${isAchieved
              ? `<span class="status-badge badge-achieved">✓ Atingida (+${diff})</span>`
              : `<span class="status-badge badge-pending">Faltam ${Math.abs(diff)}</span>`
            }
          </td>
        `;
        tbody.appendChild(row);
      });
    }

    function handleSearch() {
      const q = document.getElementById('search-input').value.trim().toLowerCase();
      if (!q) {
        filteredConsultants = [...allConsultants];
      } else {
        filteredConsultants = allConsultants.filter(c =>
          c.nome.toLowerCase().includes(q) ||
          c.avatar.toLowerCase().includes(q) ||
          c.sub.toLowerCase().includes(q)
        );
      }
      renderAdminTable();
    }

    async function loadFromSheetsManual() {
      const statusMsg = document.getElementById('sync-status-msg');
      if (statusMsg) statusMsg.textContent = 'Atualizando dados da planilha...';
      await loadAdminData();
    }

    async function testConnectionFeedback() {
      const statusMsg = document.getElementById('sync-status-msg');
      if (statusMsg) statusMsg.textContent = 'Testando conexão com a planilha...';

      try {
        const parsed = await fetchGoogleSheetsJSONP(SHEET_ID, SHEET_GID);
        if (parsed && parsed.length > 0) {
          alert(`✅ Conexão bem-sucedida!\n\nA planilha está acessível e retornou ${parsed.length} consultores em tempo real.`);
        }
      } catch (err) {
        alert(`❌ Falha ao conectar:\n\n${err.message}\n\nVerifique se o compartilhamento da planilha está marcado como "Qualquer pessoa com o link pode ver".`);
      }
      loadAdminData();
    }

    function exportDataJSON() {
      if (allConsultants.length === 0) {
        alert('Nenhum dado carregado para exportar.');
        return;
      }
      const dataStr = JSON.stringify({
        geradoEm: new Date().toISOString(),
        planilhaId: SHEET_ID,
        totalConsultores: allConsultants.length,
        vendedores: allConsultants
      }, null, 2);

      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ranking_hbm_export_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }