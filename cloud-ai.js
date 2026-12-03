/* Servizi opzionali: Drive per PWA e Gemini per proposte di ingredienti.
   Nessuna credenziale è contenuta nel pacchetto. */
(() => {
  'use strict';
  const OAUTH_SCOPE = 'https://www.googleapis.com/auth/drive.appdata https://www.googleapis.com/auth/drive.file';
  const CLOUD_NAME = 'ListaSpesa-backup-v1.json';
  const VISIBLE_NAME = 'ListaSpesa-copia-sicurezza.json';
  const CLIENT_KEY = 'lista_spesa_drive_client_id';
  const RECOVERY_KEY = 'lista_spesa_cloud_recovery';
  let token = '', tokenExpires = 0, tokenClient = null, cloudBusy = false;
  let cloudReady = false, cloudPending = null;
  let aiSelectedId = '';

  function status(id, message) {
    const node = document.getElementById(id);
    if (node) node.textContent = message;
  }
  function cloudAvailable() {
    return !window.NativeStore && location.protocol === 'https:' &&
      !['appassets.local', 'appassets.androidplatform.net'].includes(location.hostname);
  }
  function currentClientId() { return document.getElementById('drive-client-id').value.trim(); }
  function snapshot() {
    return JSON.stringify({ items: items.map(({ category, name, qty, notes, checked }) => ({ category, name, qty, notes, checked })), history, menu: menuData, persons: state.persons, shoppingPerWeek: state.shoppingPerWeek, shoppingDays: state.shoppingDays, darkMode: state.darkMode, startMode: state.startMode, moveCheckedToBottom: state.moveCheckedToBottom, extraNotes: document.getElementById('extra-notes').value });
  }
  function baseKey(id) { return 'lista_spesa_drive_base_' + id; }
  function localIsInitial() {
    return history.length === 0 && state.shoppingPerWeek === 1 && state.shoppingDays.length === 0 && !Object.keys(menuData.days).length && !Object.keys(menuData.weeklyTemplate || {}).length &&
      menuData.people.length === 1 && menuData.people[0].name === 'Persona 1' &&
      items.length === INITIAL_ITEMS.length &&
      !document.getElementById('extra-notes').value && items.every((item, index) => item.name === INITIAL_ITEMS[index].name && isZeroQty(item.qty));
  }
  function validateBackup(data) {
    return data && data.app === 'lista-spesa' && Array.isArray(data.items) &&
      Array.isArray(data.history) && data.menu && typeof data.menu === 'object' &&
      data.items.every(i => i && typeof i.name === 'string' && typeof i.category === 'string');
  }

  function loadIdentityScript() {
    if (window.google?.accounts?.oauth2) return Promise.resolve();
    if (document.getElementById('google-identity-script')) {
      return new Promise((resolve, reject) => {
        const timer = setInterval(() => {
          if (window.google?.accounts?.oauth2) { clearInterval(timer); clearTimeout(timeout); resolve(); }
        }, 100);
        const timeout = setTimeout(() => { clearInterval(timer); reject(new Error('Google Identity non disponibile')); }, 10000);
      });
    }
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.id = 'google-identity-script';
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.onload = resolve;
      script.onerror = () => reject(new Error('Impossibile caricare Google Identity'));
      document.head.appendChild(script);
    });
  }

  function setBase(id, value) {
    localStorage.setItem(baseKey(id), value);
    status('cloud-status', 'Sincronizzato. Le modifiche successive restano locali fino a “Sincronizza ora”.');
  }

  function apiError(response) {
    if (response.status === 401) { token = ''; return new Error('Sessione scaduta: premi Collega Drive.'); }
    if (response.status === 403) return new Error('Accesso negato: verifica Drive API e permessi OAuth.');
    return new Error('Drive: errore HTTP ' + response.status);
  }

  async function driveFetch(url, options = {}) {
    if (!token || Date.now() >= tokenExpires) throw new Error('Premi Collega Drive per autorizzare la sessione.');
    const headers = { Authorization: 'Bearer ' + token, ...(options.headers || {}) };
    let response;
    try { response = await fetch(url, { ...options, headers, cache: 'no-store' }); }
    catch (e) { throw new Error('Connessione a Google Drive non disponibile. Riprova quando torni online.'); }
    if (!response.ok) throw apiError(response);
    return response;
  }

  async function findRemote() {
    const params = new URLSearchParams({
      spaces: 'appDataFolder', q: "name = '" + CLOUD_NAME + "' and trashed = false",
      fields: 'files(id,name,modifiedTime),nextPageToken', pageSize: '20'
    });
    const result = await (await driveFetch('https://www.googleapis.com/drive/v3/files?' + params)).json();
    const files = result.files || [];
    if (files.length > 1 || result.nextPageToken) throw new Error('Trovati più backup: risolvi i duplicati prima di sincronizzare.');
    return files[0] || null;
  }

  async function downloadRemote(file) {
    const response = await driveFetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(file.id) + '?alt=media');
    const content = await response.text();
    if (content.length > 4000000) throw new Error('Il backup supera 4 MB.');
    const data = JSON.parse(content);
    if (!validateBackup(data)) throw new Error('Backup Drive non riconosciuto. Nessun dato modificato.');
    return data;
  }

  async function uploadRemote(file, data) {
    const body = JSON.stringify(data);
    let response;
    if (file) {
      response = await driveFetch('https://www.googleapis.com/upload/drive/v3/files/' + encodeURIComponent(file.id) + '?uploadType=media&fields=id,modifiedTime', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body
      });
    } else {
      const boundary = 'lollo_' + crypto.randomUUID().replace(/-/g, '');
      const payload = '--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' +
        JSON.stringify({ name: CLOUD_NAME, parents: ['appDataFolder'], mimeType: 'application/json' }) +
        '\r\n--' + boundary + '\r\nContent-Type: application/json\r\n\r\n' + body +
        '\r\n--' + boundary + '--';
      response = await driveFetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime', {
        method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + boundary }, body: payload
      });
    }
    return await response.json();
  }

  async function updateVisibleBackup(data) {
    const params = new URLSearchParams({
      spaces: 'drive', q: "name = '" + VISIBLE_NAME + "' and trashed = false",
      fields: 'files(id,name),nextPageToken', pageSize: '20'
    });
    const listing = await (await driveFetch('https://www.googleapis.com/drive/v3/files?' + params)).json();
    if (listing.nextPageToken || (listing.files || []).length > 1)
      throw new Error('Più copie visibili con lo stesso nome: controlla Drive.');
    const existing = (listing.files || [])[0];
    const body = JSON.stringify(data);
    if (existing) {
      await driveFetch('https://www.googleapis.com/upload/drive/v3/files/' + encodeURIComponent(existing.id) + '?uploadType=media', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body
      });
    } else {
      const boundary = 'lollo_' + crypto.randomUUID().replace(/-/g, '');
      const payload = '--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' +
        JSON.stringify({ name: VISIBLE_NAME, mimeType: 'application/json' }) +
        '\r\n--' + boundary + '\r\nContent-Type: application/json\r\n\r\n' + body +
        '\r\n--' + boundary + '--';
      await driveFetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
        method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + boundary }, body: payload
      });
    }
  }

  async function saveVisibleBackup(data, changedDuringSync = false) {
    try { await updateVisibleBackup(data); status('cloud-status', changedDuringSync
      ? 'Copia visibile salvata; ci sono nuove modifiche locali da sincronizzare.'
      : 'Sincronizzato. Copia visibile in Il mio Drive: ' + VISIBLE_NAME); }
    catch (e) { status('cloud-status', 'Sincronizzato, ma copia visibile non salvata: ' + e.message); }
  }

  async function pull(data, fileId) {
    try { localStorage.setItem(RECOVERY_KEY, JSON.stringify(buildBackup())); }
    catch (e) { throw new Error('Spazio insufficiente per la copia di sicurezza locale. Esporta un backup prima di continuare.'); }
    if (applyData(data) === false) throw new Error('Impossibile importare il backup Drive.');
    setBase(fileId, snapshot());
    renderApp();
    showToast('Dati caricati da Drive');
    await saveVisibleBackup(data);
  }

  async function push(file) {
    if (file) {
      const current = await findRemote();
      if (!current || current.id !== file.id || current.modifiedTime !== file.modifiedTime)
        throw new Error('Il backup Drive è cambiato: premi di nuovo Sincronizza ora.');
    }
    const atStart = snapshot();
    const data = buildBackup();
    const uploaded = await uploadRemote(file, data);
    setBase(uploaded.id || file?.id, atStart);
    const changedDuringSync = snapshot() !== atStart;
    if (changedDuringSync) status('cloud-status', 'Backup inviato; ci sono nuove modifiche locali da sincronizzare.');
    else showToast('Backup salvato su Drive');
    await saveVisibleBackup(data, changedDuringSync);
  }

  function conflictPrompt(file, remoteData, reason) {
    cloudPending = { file, remoteData };
    status('cloud-status', 'Differenze tra dispositivo e Drive: scegli quale copia conservare.');
    openConfirmModal('Scegli la copia da conservare', reason + ' “Carica Drive” sostituisce i dati locali; “Salva locale” aggiorna Drive.',
      'Carica Drive', () => resolveCloudConflict('remote'));
    setAlt('Salva locale', () => resolveCloudConflict('local'));
  }

  async function resolveCloudConflict(which) {
    const pending = cloudPending;
    cloudPending = null;
    if (!pending) return;
    try {
      const latestFile = await findRemote();
      if (!latestFile || latestFile.id !== pending.file.id || latestFile.modifiedTime !== pending.file.modifiedTime) {
        throw new Error('Il backup è cambiato su Drive. Ripeti Sincronizza ora.');
      }
      const latestData = await downloadRemote(latestFile);
      if (JSON.stringify(latestData) !== JSON.stringify(pending.remoteData))
        throw new Error('Il backup è cambiato su Drive. Ripeti Sincronizza ora.');
      if (which === 'remote') await pull(latestData, latestFile.id);
      else await push(latestFile);
    } catch (e) { status('cloud-status', e.message); }
  }

  async function runSync() {
    if (cloudBusy) return;
    if (!cloudAvailable()) { status('cloud-status', 'Apri la PWA in Chrome o Edge per autorizzare Google Drive.'); return; }
    if (!navigator.onLine) { status('cloud-status', 'Connessione Internet necessaria.'); return; }
    cloudBusy = true;
    status('cloud-status', 'Confronto i dati locali con Drive…');
    try {
      const file = await findRemote();
      if (!file) { await push(null); return; }
      const remote = await downloadRemote(file);
      const localValue = snapshot();
      const remoteValue = JSON.stringify({
        items: remote.items.map(({ category, name, qty, notes, checked }) => ({ category, name, qty, notes, checked })),
        history: remote.history, menu: remote.menu, persons: remote.persons,
        shoppingPerWeek: remote.shoppingPerWeek == null ? 1 : remote.shoppingPerWeek,
        shoppingDays: remote.shoppingDays || [], darkMode: remote.darkMode ?? state.darkMode,
        startMode: remote.startMode ?? state.startMode,
        moveCheckedToBottom: remote.moveCheckedToBottom ?? state.moveCheckedToBottom,
        extraNotes: remote.extraNotes || ''
      });
      const base = localStorage.getItem(baseKey(file.id));
      if (localValue === remoteValue) { setBase(file.id, localValue); await saveVisibleBackup(remote); return; }
      if (base === localValue || (base === null && localIsInitial())) { await pull(remote, file.id); return; }
      if (base === remoteValue) { await push(file); return; }
      conflictPrompt(file, remote, base === null ? 'Primo collegamento con dati già presenti.' : 'Entrambe le copie sono state modificate.');
    } catch (e) { status('cloud-status', e.message || 'Sincronizzazione non riuscita.'); }
    finally { cloudBusy = false; }
  }

  window.initCloudAI = function () {
    cloudReady = true;
    document.getElementById('drive-client-id').value = localStorage.getItem(CLIENT_KEY) || '';
    if (!cloudAvailable()) status('cloud-status', 'Drive disponibile nella versione Web/PWA aperta in Chrome o Edge.');
  };
  window.markCloudDirty = function () {
    if (cloudReady && token && !cloudBusy) status('cloud-status', 'Modifiche locali da sincronizzare.');
  };
  window.openCloudSync = function () {
    document.getElementById('cloud-modal').classList.remove('hidden');
    document.getElementById('cloud-modal').classList.add('flex');
    if (cloudAvailable() && navigator.onLine) loadIdentityScript().catch(e => status('cloud-status', e.message));
  };
  window.closeCloudSync = function () {
    document.getElementById('cloud-modal').classList.add('hidden');
    document.getElementById('cloud-modal').classList.remove('flex');
  };
  window.connectCloudDrive = function () {
    if (!cloudAvailable()) { status('cloud-status', 'Apri la PWA nel browser, fuori dall’APK o EXE.'); return; }
    if (!navigator.onLine) { status('cloud-status', 'Connessione Internet necessaria.'); return; }
    const id = currentClientId();
    if (!/^[\w.-]+\.apps\.googleusercontent\.com$/.test(id)) { status('cloud-status', 'Inserisci un Client ID OAuth Web valido.'); return; }
    if (!window.google?.accounts?.oauth2) { status('cloud-status', 'Caricamento Google in corso: premi Collega Drive di nuovo.'); return; }
    localStorage.setItem(CLIENT_KEY, id);
    try {
      tokenClient = google.accounts.oauth2.initTokenClient({
        client_id: id, scope: OAUTH_SCOPE,
        callback: response => {
          if (response.error || !response.access_token) { status('cloud-status', 'Autorizzazione non riuscita.'); return; }
          token = response.access_token;
          tokenExpires = Date.now() + Math.max(0, Number(response.expires_in || 3600) - 60) * 1000;
          status('cloud-status', 'Drive collegato. Premi Sincronizza ora.');
        },
        error_callback: () => status('cloud-status', 'Popup bloccato o chiuso. Consenti i popup e riprova.')
      });
      tokenClient.requestAccessToken({ prompt: '' });
    } catch (e) { status('cloud-status', e.message); }
  };
  window.syncCloudDrive = runSync;
  window.disconnectCloudDrive = function () {
    if (token && window.google?.accounts?.oauth2?.revoke) google.accounts.oauth2.revoke(token, () => {});
    token = ''; tokenExpires = 0; tokenClient = null; cloudPending = null;
    status('cloud-status', 'Disconnesso. I dati locali restano disponibili.');
  };
  window.restoreCloudRecovery = function () {
    let data;
    try { data = JSON.parse(localStorage.getItem(RECOVERY_KEY) || 'null'); }
    catch (e) { data = null; }
    if (!validateBackup(data)) { status('cloud-status', 'Non c’è una copia precedente da ripristinare.'); return; }
    openConfirmModal('Ripristina copia precedente', 'Sostituire i dati attuali con la copia locale salvata prima dell’ultimo caricamento da Drive?', 'Ripristina', () => {
      if (applyData(data) !== false) { status('cloud-status', 'Copia precedente ripristinata. Premi Sincronizza ora per confrontarla con Drive.'); renderApp(); }
    });
  };

  window.openAiMenu = function () {
    const select = document.getElementById('ai-meal');
    select.replaceChildren();
    getMenuDay(false).meals.forEach(meal => {
      const option = document.createElement('option');
      option.value = meal.id; option.textContent = meal.type + ': ' + meal.title;
      select.appendChild(option);
    });
    document.getElementById('ai-preview').value = '';
    status('ai-status', select.options.length ? 'Controlla la proposta prima di salvarla.' : 'Aggiungi prima un pasto al menu del giorno.');
    document.getElementById('ai-modal').classList.remove('hidden');
    document.getElementById('ai-modal').classList.add('flex');
  };
  window.closeAiMenu = function () {
    document.getElementById('ai-api-key').value = '';
    document.getElementById('ai-modal').classList.add('hidden');
    document.getElementById('ai-modal').classList.remove('flex');
  };
  window.suggestMealIngredientsAI = async function () {
    const meal = getMenuDay(false).meals.find(m => m.id === document.getElementById('ai-meal').value);
    if (!meal) { status('ai-status', 'Seleziona un pasto valido.'); return; }
    if (!navigator.onLine) { status('ai-status', 'L’AI richiede Internet.'); return; }
    const keyField = document.getElementById('ai-api-key');
    const key = keyField.value.trim();
    keyField.value = '';
    if (!key) { status('ai-status', 'Inserisci la tua chiave Gemini per questa richiesta.'); return; }
    const people = meal.people.map(id => menuData.people.find(p => p.id === id)).filter(Boolean);
    const includeNotes = document.getElementById('ai-send-notes').checked;
    const prompt = `Proponi ingredienti e quantità complessive plausibili per questo pasto. Rispondi SOLO con JSON: {"ingredients":[{"name":"...","qty":"...","category":"..."}]}. Usa al massimo 30 ingredienti, quantità con unità e reparti di supermercato. Se ci sono allergie o diete specifiche, evita gli alimenti esclusi. Non inventare prescrizioni mediche. Pasto: ${JSON.stringify(meal.title)}. Note pasto: ${JSON.stringify(includeNotes ? meal.notes : '')}. Persone (senza nomi): ${JSON.stringify(people.map(p => ({ diet: p.diet, notes: includeNotes ? p.notes : '' })))}. Numero persone: ${people.length}. Ingredienti già scritti: ${JSON.stringify(meal.ingredients)}.`;
    aiSelectedId = meal.id;
    status('ai-status', 'Genero la proposta…');
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30000);
      let response;
      try {
        response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent', {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 1400 } }),
          signal: controller.signal
        });
      } finally { clearTimeout(timeout); }
      if (!response.ok) throw new Error(response.status === 429 ? 'Limite gratuito raggiunto; riprova più tardi.' : 'Gemini: errore HTTP ' + response.status);
      const json = await response.json();
      const output = json.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
      const parsed = JSON.parse(output);
      if (!Array.isArray(parsed.ingredients)) throw new Error('Gemini non ha restituito una lista valida.');
      const lines = parsed.ingredients.slice(0, 30).map(i => {
        const clean = v => String(v || '').replace(/[|\r\n]/g, ' ').trim().slice(0, 100);
        return [clean(i.name), clean(i.qty || '1'), clean(i.category || 'Altro')].join(' | ');
      }).filter(line => line.split('|')[0].trim());
      if (!lines.length) throw new Error('La proposta è vuota.');
      document.getElementById('ai-preview').value = lines.join('\n');
      status('ai-status', 'Proposta pronta: modifica quantità e ingredienti, poi salva nel pasto.');
    } catch (e) {
      status('ai-status', e.name === 'AbortError' ? 'Tempo scaduto; riprova.' : (e.message || 'Richiesta non riuscita.'));
    }
  };
  window.applyAiIngredients = function () {
    const selected = document.getElementById('ai-meal').value;
    const meal = getMenuDay(false).meals.find(m => m.id === selected);
    if (!meal || !aiSelectedId || selected !== aiSelectedId) { status('ai-status', 'Genera prima la proposta per il pasto selezionato.'); return; }
    const proposed = parseMenuIngredients(document.getElementById('ai-preview').value);
    if (!proposed.length) { status('ai-status', 'Inserisci almeno un ingrediente.'); return; }
    const existing = parseMenuIngredients(meal.ingredients);
    const names = new Set(existing.map(i => i.name.toLocaleLowerCase('it-IT')));
    const additions = proposed.filter(i => {
      const name = i.name.toLocaleLowerCase('it-IT');
      if (names.has(name)) return false;
      names.add(name);
      return true;
    });
    meal.ingredients = [meal.ingredients.trim(), ...additions.map(i => [i.name, i.qty, i.category || 'Altro'].join(' | '))].filter(Boolean).join('\n');
    saveMenuData(); renderMenu(); closeAiMenu();
    showToast(additions.length + ' ingredienti aggiunti al pasto; verifica prima di portarli nella spesa.');
  };
})();
