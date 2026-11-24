/**
 * ====================================================================
 * SheetsAPI - Módulo de Conexão com Google Sheets
 * ====================================================================
 * 
 * Camada de serviço responsável por ler, parsear e validar os dados
 * da planilha em tempo real utilizando a Google Visualization API (JSONP).
 * 
 * Benefício: Imune a políticas de CORS em navegadores modernos,
 * funcionando em localhost, file:/// ou qualquer hospedagem web.
 */

(function (window) {
  'use strict';

  /**
   * Gera as iniciais do nome para avatares sem foto
   * @param {string} name 
   * @returns {string}
   */
  function getInitials(name) {
    if (!name) return 'HB';
    const clean = name.replace(/[^a-zA-Z0-9 ]/g, '').trim();
    const parts = clean.split(' ').filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return clean.substring(0, 2).toUpperCase() || 'HB';
  }

  /**
   * Parser manual de linha CSV que respeita aspas
   * @param {string} line 
   * @returns {string[]}
   */
  function parseCSVLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim().replace(/^"(.*)"$/, '$1'));
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current.trim().replace(/^"(.*)"$/, '$1'));
    return result;
  }

  /**
   * Parser de texto CSV completo
   * @param {string} csvText 
   * @returns {Array|null}
   */
  function parseCSV(csvText) {
    const lines = csvText.trim().split('\n');
    if (lines.length < 2) return null;

    const headers = parseCSVLine(lines[0]).map(h => h.trim().toLowerCase());
    const nomeIdx = headers.findIndex(h => h === 'nome' || h.includes('nome') || h.includes('consultor'));
    const avatarIdx = headers.findIndex(h => h === 'avatar' || h.includes('avatar') || h.includes('sigla') || h.includes('reg'));
    const vendasIdx = headers.findIndex(h => h === 'vendas' || h.includes('venda'));
    const metaIdx = headers.findIndex(h => h === 'meta');
    const photoIdx = headers.findIndex(h => h === 'link-img' || h.includes('link-img') || h.includes('link_img') || h.includes('foto') || h.includes('img'));

    const result = [];
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const cols = parseCSVLine(line);
      if (cols.length >= 3) {
        const name = (nomeIdx >= 0 && cols[nomeIdx]) ? cols[nomeIdx] : (cols[0] || '');
        if (!name) continue;

        const rawAvatar = (avatarIdx >= 0 && cols[avatarIdx]) ? cols[avatarIdx] : (cols[1] || getInitials(name));
        const sales = parseInt((vendasIdx >= 0 && cols[vendasIdx]) ? cols[vendasIdx] : cols[2], 10) || 0;
        const target = parseInt((metaIdx >= 0 && cols[metaIdx]) ? cols[metaIdx] : (cols[3] || 130), 10) || 130;

        let photoUrl = '';
        if (photoIdx >= 0 && cols[photoIdx]) {
          photoUrl = cols[photoIdx].trim();
        } else if (cols[4]) {
          photoUrl = cols[4].trim();
        }

        const hasValidPhoto = photoUrl.startsWith('http://') || photoUrl.startsWith('https://');

        result.push({
          id: i,
          nome: name,
          avatar: rawAvatar,
          sub: rawAvatar ? `REGIONAL ${rawAvatar}` : 'CONSULTOR HBM',
          photo: hasValidPhoto ? photoUrl : '',
          vendas: sales,
          meta: target
        });
      }
    }
    return result;
  }

  /**
   * Parser do formato JSON retornado pela Google Visualization API
   * @param {Object} data 
   * @returns {Array|null}
   */
  function parseGvizJSON(data) {
    if (!data || !data.table || !data.table.rows) return null;

    const cols = data.table.cols.map(c => (c.label || c.id || '').trim().toLowerCase());
    const nomeIdx = cols.findIndex(c => c === 'nome' || c.includes('nome') || c.includes('consultor'));
    const avatarIdx = cols.findIndex(c => c === 'avatar' || c.includes('avatar') || c.includes('sigla') || c.includes('reg'));
    const vendasIdx = cols.findIndex(c => c === 'vendas' || c.includes('venda'));
    const metaIdx = cols.findIndex(c => c === 'meta');
    const photoIdx = cols.findIndex(c => c === 'link-img' || c.includes('link-img') || c.includes('link_img') || c.includes('foto') || c.includes('img'));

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

  /**
   * Conecta via JSONP na Google Visualization API (imune a CORS)
   * @param {string} sheetId 
   * @param {string} gid 
   * @returns {Promise<Array>}
   */
  function fetchGoogleSheetsJSONP(sheetId, gid = '0') {
    return new Promise((resolve, reject) => {
      const callbackName = 'googleSheetsCallback_' + Math.floor(Math.random() * 1000000);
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
            reject(new Error('A planilha retornou sem dados'));
          }
        } catch (err) {
          reject(err);
        }
      };

      script.src = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=responseHandler:${callbackName}&gid=${gid}`;
      script.onerror = function () {
        cleanup();
        reject(new Error('Erro de conexão ao carregar script do Google Sheets'));
      };

      document.head.appendChild(script);
    });
  }

  /**
   * Método orquestrador: tenta JSONP -> fetch CSV -> LocalStorage
   * @param {string} sheetId 
   * @param {string} gid 
   * @returns {Promise<Array>}
   */
  async function loadConsultants(sheetId, gid = '0') {
    // 1. Tenta via JSONP (Mais rápido e compatível)
    try {
      const parsed = await fetchGoogleSheetsJSONP(sheetId, gid);
      if (parsed && parsed.length > 0) {
        return parsed;
      }
    } catch (errJsonp) {
      console.warn('JSONP falhou, tentando fetch CSV direto:', errJsonp);
    }

    // 2. Fallback via fetch CSV direto
    try {
      const csvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${gid}`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);
      const response = await fetch(csvUrl, { signal: controller.signal, cache: 'no-cache' });
      clearTimeout(timeoutId);

      if (response.ok) {
        const csvText = await response.text();
        const parsed = parseCSV(csvText);
        if (parsed && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (errFetch) {
      console.warn('Fetch CSV direto falhou:', errFetch);
    }

    // 3. Fallback para LocalStorage se houver dados reais salvos
    try {
      const local = localStorage.getItem('vendedoresData');
      if (local) {
        const parsed = JSON.parse(local);
        if (parsed && Array.isArray(parsed.vendedores) && parsed.vendedores.length > 0) {
          return parsed.vendedores.map((v, i) => ({
            id: v.id || i + 1,
            nome: v.nome,
            avatar: v.avatar || getInitials(v.nome),
            sub: v.sub || `REGIONAL ${v.avatar || ''}`,
            photo: v.photo || v.linkImg || '',
            vendas: Number(v.vendas) || 0,
            meta: Number(v.meta) || 130
          }));
        }
      }
    } catch (e) {
      console.warn('Erro ao ler localStorage:', e);
    }

    return [];
  }

  // Exportação Global
  window.SheetsAPI = {
    loadConsultants,
    fetchGoogleSheetsJSONP,
    parseGvizJSON,
    parseCSV,
    getInitials
  };

})(window);
