/* pwa.js — installazione e aggiornamento della PWA. by Lollo ®2026 */
(function () {
  'use strict';

  var VERSIONE = self.VERSIONE || '?';
  var richiestaInstallazione = null;
  var btnInstalla = null;
  var btnAggiorna = null;
  var barra = null;
  var ricaricato = false;

  function pronto(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
    else fn();
  }

  function installata() {
    return window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
  }

  function creaBarra() {
    if (barra) return barra;
    barra = document.createElement('div');
    barra.id = 'barra-installazione-pwa';
    barra.setAttribute('role', 'status');
    barra.style.cssText =
      'position:fixed;left:12px;right:12px;bottom:12px;z-index:99999;display:none;' +
      'gap:8px;flex-wrap:wrap;justify-content:center;align-items:center;' +
      'font:600 16px system-ui,-apple-system,Segoe UI,sans-serif;pointer-events:none';
    document.body.appendChild(barra);
    return barra;
  }

  function pulsante(testo, azione, colore) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = testo;
    b.style.cssText =
      'min-height:50px;padding:11px 20px;border:0;border-radius:14px;' +
      'background:' + (colore || '#059669') + ';color:#fff;font:inherit;' +
      'box-shadow:0 4px 18px rgba(0,0,0,.32);pointer-events:auto;cursor:pointer';
    b.addEventListener('click', azione);
    creaBarra().appendChild(b);
    barra.style.display = 'flex';
    return b;
  }

  function chiudiGuida(overlay) {
    if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
  }

  function mostraGuidaInstallazione() {
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    var android = /android/i.test(navigator.userAgent);
    var windows = /windows/i.test(navigator.userAgent);
    var istruzioni;

    if (ios) {
      istruzioni = 'In Safari premi Condividi, poi “Aggiungi alla schermata Home” e conferma.';
    } else if (android) {
      istruzioni = 'Apri il menu ⋮ di Chrome, scegli “Installa app” oppure “Aggiungi a schermata Home”, poi conferma.';
    } else if (windows) {
      istruzioni = 'In Chrome o Edge apri il menu ⋮, scegli “Installa Lista della Spesa”. Se l’icona non compare sul desktop: apri le app del browser e scegli “Crea collegamento sul desktop”.';
    } else {
      istruzioni = 'Apri il menu del browser e scegli “Installa app” oppure “Aggiungi alla schermata Home”.';
    }

    var overlay = document.createElement('div');
    overlay.style.cssText =
      'position:fixed;inset:0;z-index:100001;background:rgba(0,0,0,.68);' +
      'display:flex;align-items:center;justify-content:center;padding:20px';
    var box = document.createElement('div');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Come installare Lista della Spesa');
    box.style.cssText =
      'max-width:520px;width:100%;background:#fff;color:#172033;border-radius:18px;' +
      'padding:24px;box-shadow:0 18px 60px rgba(0,0,0,.45);font:16px/1.5 system-ui,sans-serif';
    box.innerHTML =
      '<h2 style="margin:0 0 12px;color:#047857">Installa Lista della Spesa</h2>' +
      '<p style="margin:0 0 18px">' + istruzioni + '</p>' +
      '<p style="margin:0 0 18px;font-size:13px;color:#526070">L’installazione PWA crea l’icona e permette di aprire l’app come un programma. Il sito non può creare un collegamento senza la conferma del browser.</p>';
    var chiudi = document.createElement('button');
    chiudi.type = 'button';
    chiudi.textContent = 'Ho capito';
    chiudi.style.cssText =
      'width:100%;min-height:48px;border:0;border-radius:12px;background:#059669;' +
      'color:#fff;font:700 16px system-ui,sans-serif;cursor:pointer';
    chiudi.addEventListener('click', function () { chiudiGuida(overlay); });
    box.appendChild(chiudi);
    overlay.appendChild(box);
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) chiudiGuida(overlay);
    });
    document.body.appendChild(overlay);
    chiudi.focus();
  }

  async function installa() {
    if (installata()) {
      if (btnInstalla) btnInstalla.remove();
      btnInstalla = null;
      return;
    }
    if (!richiestaInstallazione) {
      mostraGuidaInstallazione();
      return;
    }

    var evento = richiestaInstallazione;
    richiestaInstallazione = null;
    if (btnInstalla) {
      btnInstalla.disabled = true;
      btnInstalla.textContent = 'Apro installazione…';
    }
    try {
      await evento.prompt();
      var scelta = await evento.userChoice;
      if (scelta && scelta.outcome === 'accepted') {
        if (btnInstalla) btnInstalla.remove();
        btnInstalla = null;
      } else {
        if (btnInstalla) {
          btnInstalla.disabled = false;
          btnInstalla.textContent = '📲 Installa app';
        }
      }
    } catch (e) {
      if (btnInstalla) {
        btnInstalla.disabled = false;
        btnInstalla.textContent = '📲 Installa app';
      }
      mostraGuidaInstallazione();
    }
  }

  function mostraPulsanteInstallazione() {
    if (installata() || btnInstalla) return;
    btnInstalla = pulsante('📲 Installa app', installa, '#059669');
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    richiestaInstallazione = e;
  });

  window.addEventListener('appinstalled', function () {
    richiestaInstallazione = null;
    if (btnInstalla) btnInstalla.remove();
    btnInstalla = null;
  });

  pronto(function () {
    document.querySelectorAll('.num-versione').forEach(function (e) {
      e.textContent = VERSIONE;
    });
  });

  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;

  function offriAggiornamento(sw) {
    if (btnAggiorna || !sw) return;
    var canale = new MessageChannel();
    var mostra = function (v) {
      if (btnAggiorna) return;
      btnAggiorna = pulsante('⬆ Aggiorna' + (v ? ' alla ' + v : ''), function () {
        btnAggiorna.disabled = true;
        btnAggiorna.textContent = 'Aggiorno…';
        sw.postMessage({ tipo: 'attiva' });
      }, '#1c3270');
    };
    var scadenza = setTimeout(function () { mostra(''); }, 2000);
    canale.port1.onmessage = function (e) {
      clearTimeout(scadenza);
      mostra(String(e.data || ''));
    };
    try {
      sw.postMessage({ tipo: 'versione' }, [canale.port2]);
    } catch (e) {
      clearTimeout(scadenza);
      mostra('');
    }
  }

  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (ricaricato) return;
    ricaricato = true;
    location.reload();
  });

  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (reg) {
    if (reg.waiting && navigator.serviceWorker.controller) offriAggiornamento(reg.waiting);
    reg.addEventListener('updatefound', function () {
      var nuovo = reg.installing;
      if (!nuovo) return;
      nuovo.addEventListener('statechange', function () {
        if (nuovo.state === 'installed' && navigator.serviceWorker.controller) {
          offriAggiornamento(nuovo);
        }
      });
    });
    reg.update().catch(function () {});
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') reg.update().catch(function () {});
    });
  }).catch(function () {});

  window.LolloPWA = {
    installa: installa,
    guida: mostraGuidaInstallazione,
    installata: installata,
    versione: VERSIONE
  };
})();
