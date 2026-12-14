(function () {
  'use strict';

  const script = new URL(document.currentScript.src);
  const catalogUrl = new URL('score-library.json', script);
  catalogUrl.search = script.search;
  const siteRoot = new URL('../', script);
  let catalogRequest;

  const searchable = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

  function mount(openScore) {
    const opener = document.getElementById('scoreLibraryBtn');
    if (!opener) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'score-library';
    dialog.setAttribute('aria-labelledby', 'score-library-title');
    dialog.innerHTML = `
      <div class="score-library-header">
        <h2 id="score-library-title">Biblioteca de partituras</h2>
        <form method="dialog"><button class="score-feature-button">Cerrar</button></form>
      </div>
      <div class="score-library-filters">
        <label>Buscar<input type="search" placeholder="Título, libro o unidad" autocomplete="off"></label>
        <label>Colección<select><option value="">Todas</option></select></label>
      </div>
      <p class="score-library-status" role="status"></p>
      <ul class="score-library-results"></ul>`;
    document.body.appendChild(dialog);

    const search = dialog.querySelector('input');
    const select = dialog.querySelector('select');
    const list = dialog.querySelector('ul');
    const status = dialog.querySelector('[role=status]');
    let entries = [];
    let request = null;

    function render() {
      const query = searchable(search.value);
      const items = entries.filter(entry => (!select.value || entry.book === select.value) && entry.search.includes(query));
      const fragment = document.createDocumentFragment();
      for (const entry of items) {
        const item = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        const detail = document.createElement('small');
        detail.textContent = [entry.book, entry.section].filter(Boolean).join(' · ');
        button.append(entry.title, detail);
        button.addEventListener('click', () => load(entry, button));
        item.appendChild(button);
        fragment.appendChild(item);
      }
      list.replaceChildren(fragment);
      status.textContent = items.length === 1 ? '1 partitura' : items.length ? `${items.length} partituras` : 'No se encontraron partituras.';
    }

    async function load(entry, button) {
      if (request) return;
      request = new AbortController();
      const { signal } = request;
      button.disabled = true;
      status.textContent = `Abriendo ${entry.title}…`;
      try {
        const response = await fetch(new URL(entry.path, siteRoot), { signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.blob();
        if (signal.aborted) return;
        const filename = decodeURIComponent(entry.path.split('/').pop());
        const file = new File([data], filename, { type: 'application/vnd.recordare.musicxml+xml' });
        if (await openScore(file, entry)) dialog.close();
        else status.textContent = 'No se pudo leer esta partitura.';
      } catch (error) {
        if (!signal.aborted) status.textContent = 'No se pudo descargar esta partitura. Intenta de nuevo.';
      } finally {
        request = null;
        button.disabled = false;
      }
    }

    search.addEventListener('input', render);
    select.addEventListener('change', render);
    dialog.addEventListener('close', () => request?.abort());
    opener.addEventListener('click', async () => {
      dialog.showModal();
      if (entries.length) return;
      status.textContent = 'Cargando biblioteca…';
      try {
        catalogRequest ||= fetch(catalogUrl).then(response => {
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          return response.json();
        }).catch(error => { catalogRequest = null; throw error; });
        const catalog = await catalogRequest;
        entries = catalog[opener.dataset.collection].map(entry => ({ ...entry, search: searchable(`${entry.title} ${entry.book} ${entry.section}`) }));
        select.replaceChildren(new Option('Todas', ''));
        for (const name of new Set(entries.map(entry => entry.book))) select.add(new Option(name, name));
        render();
      } catch (_) {
        status.textContent = 'No se pudo cargar la biblioteca. Ciérrala y vuelve a abrirla para reintentar.';
      }
    });
  }

  const style = document.createElement('style');
  style.textContent = `
    .score-library{width:min(640px,calc(100% - 24px));max-height:min(76vh,660px);border:1px solid #e0dbcf;border-radius:16px;padding:18px;background:#fffcf5;color:#242226;font:14px system-ui;box-shadow:0 20px 70px #10171e55;box-sizing:border-box}
    .score-library[open]{display:flex;flex-direction:column;gap:12px}
    .score-library::backdrop{background:#10151bab}
    .score-library-header{display:flex;align-items:center;justify-content:space-between;gap:12px}
    .score-library h2{margin:0;font-size:1.25rem;color:inherit}
    .score-library-filters{display:grid;grid-template-columns:2fr 1fr;gap:10px}
    .score-library label{display:grid;gap:4px;font-weight:650;min-width:0}
    .score-library input,.score-library select{min-width:0;width:100%;padding:8px;border:1px solid #bdb8ae;border-radius:7px;background:#fff;color:inherit;font:inherit;box-sizing:border-box}
    .score-library-status{margin:0;color:#665e56}
    .score-library-results{list-style:none;padding:0;margin:0;min-height:0;overflow:auto;overscroll-behavior:contain}
    .score-library-results li+li{border-top:1px solid #ebe4d8}
    .score-library-results button{display:grid;gap:3px;width:100%;text-align:left;border:0;background:transparent;color:inherit;padding:9px 6px;cursor:pointer;font:600 14px system-ui}
    .score-library-results button:hover,.score-library-results button:focus-visible{background:#e8f6ed}
    .score-library-results small{font-weight:400;color:#665e56}
  `;
  document.head.appendChild(style);
  window.CrescendoScoreLibrary = { mount };
})();
