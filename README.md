# 🏆 Ranking TOP 10 HBM Brasil

Sistema de exibição de ranking em tempo real dos consultores e regionais da **HBM Brasil**, com tema claro minimalista, pódio de destaque (TOP 3) e sincronização direta com o **Google Sheets**.

---

## 🚀 Como Funciona (Sem necessidade de Backend)

Este projeto é **100% estático (Frontend puro: HTML5, CSS3 e JavaScript Moderno)**:
- **Não precisa de Node.js, Python ou servidor backend.**
- Os dados são consumidos diretamente da planilha do Google Sheets através da **Google Visualization API (JSONP)** em tempo real.
- **Imune a bloqueios de CORS:** funciona abrindo diretamente pelo arquivo local (`file:///...`), em `localhost` ou em qualquer provedor de hospedagem web (Vercel, Netlify, GitHub Pages, cPanel, Apache, Nginx, etc.).

---

## ⚙️ Configurações (`config.js`)

Para alterar a planilha, basta editar o arquivo [config.js](config.js):

```javascript
window.HBM_CONFIG = {
  // ID da sua planilha Google Sheets (retirado da URL compartilhada)
  SHEET_ID: '109tr9R9fN0wLBjLYomoXdpTKzUN1C6Fjzafj5GTpRHY',

  // GID da aba da planilha (0 = primeira aba)
  SHEET_GID: '0',

  // Intervalo de atualização automática (60000 ms = 1 minuto)
  REFRESH_INTERVAL_MS: 60000
};
```

---

## 📱 Responsividade 100% Automática

O layout se adapta automaticamente à resolução da tela do usuário:

- **Computadores, TVs e Monitores (`≥ 960px`):**  
  Exibe o **Modo Painel** com cartão expandido (`1100px`) em **2 colunas**:
  - *Coluna 1 (Esquerda):* Pódio TOP 3 elevado com coroa e fotos/avatares + 3 cards de métricas (*Total Vendas*, *Líder Atual*, *Consultores*).
  - *Coluna 2 (Direita):* Lista limpa do 4º ao 10º colocado com barras de progresso proporcionais.

- **Celulares e Tablets (`< 960px`):**  
  Exibe o **Modo Story Vertical** de coluna única compacta (`520px`), ideal para visualização móvel e prints.

---

## 📁 Estrutura de Arquivos (Arquitetura Modular / Clean Code)

```text
├── index.html          # Página principal do ranking público (HTML semântico e limpo)
├── admin.html          # Painel Administrativo de Gestão (Metas, KPIs, Diagnóstico e Exportação)
├── config.js           # Arquivo de configuração global (ID da planilha, tempos de sync)
├── logo.png            # Logotipo oficial da HBM Brasil
├── README.md           # Este manual de instruções
├── css/
│   ├── style.css       # Estilos do ranking público (tema HBM, pódio, responsividade)
│   └── admin.css       # Estilos exclusivos do painel administrativo
├── js/
│   ├── sheets-api.js   # Módulo reutilizável de conexão com Google Sheets (JSONP + fallbacks)
│   ├── ranking.js      # Controlador de UI do ranking público (pódio, lista, KPIs)
│   └── admin.js        # Controlador do painel admin (busca, métricas, edição dinâmica)
└── old/                # Pasta de backup com os arquivos do sistema legado
```

---

## 🛠️ Painel Administrativo (`admin.html`)

O [admin.html](admin.html) oferece uma visão gerencial completa que não é exibida na tela pública do ranking:
- **Diagnóstico em Tempo Real:** Status ao vivo da conexão com Google Sheets.
- **Botões de Ação:** Sincronizar agora, testar conexão e exportar dados em JSON.
- **KPIs Executivos:** Vendas Totais, Meta Geral da Equipe, % de Atingimento Global e Líder Atual.
- **Tabela Gerencial de Metas:** Lista todos os consultores com foto/avatar, vendas, meta individual, barra de progresso em porcentagem e status (`✓ Atingida (+40)` ou `Faltam 75`).
- **Barra de Pesquisa:** Filtre consultores instantaneamente por nome ou sigla de regional.
- **Configuração Dinâmica:** Permite testar novos IDs de planilha diretamente pelo navegador.
