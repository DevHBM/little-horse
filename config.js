/**
 * ====================================================================
 * Configurações Gerais do Ranking HBM Brasil
 * ====================================================================
 * 
 * Este projeto é 100% FRONT-END (HTML, CSS e JavaScript puros).
 * Ele não precisa de um servidor Node.js, Python ou backend para rodar,
 * conectando-se diretamente à API do Google Sheets em tempo real.
 * 
 * Caso queira alterar a planilha, a aba ou o tempo de sincronização,
 * altere os valores abaixo:
 */

window.HBM_CONFIG = {
  // ID da planilha Google Sheets
  // URL: https://docs.google.com/spreadsheets/d/109tr9R9fN0wLBjLYomoXdpTKzUN1C6Fjzafj5GTpRHY/edit
  SHEET_ID: '109tr9R9fN0wLBjLYomoXdpTKzUN1C6Fjzafj5GTpRHY',

  // GID da aba da planilha (0 para a primeira aba)
  SHEET_GID: '0',

  // Intervalo de atualização automática em milissegundos (60000 ms = 1 minuto)
  REFRESH_INTERVAL_MS: 60000
};
