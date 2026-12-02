# Verifica v6.1.0

| Requisito | Prova | Esito |
|---|---|---|
| REQ-001 | File PWA e `.nojekyll` alla radice | Verificato |
| REQ-002 | Elenco cache completo, fallback offline su `index.html` | Verificato staticamente |
| REQ-003 | Workflow, Gradle wrapper e firma opzionale presenti | Verificato staticamente |
| REQ-004 | Progetto WinForms/WebView2 e workflow x64 presenti | Verificato staticamente |
| REQ-005 | 353/353 articoli con quantità `0` e `checked=false` | Verificato |
| REQ-006 | LocalStorage/WebView2 e file nativi Android preservati dopo il reset | Verificato staticamente |
| REQ-007 | Nessuna chiave o token reale nel progetto | Verificato |

Limite: l'ambiente di controllo non dispone del .NET SDK e non può scaricare Gradle. Le build reali restano da confermare con GitHub Actions; APK ed EXE richiedono poi una prova fisica.

## Menu giornaliero v6.2.0

| Requisito | Prova | Esito |
|---|---|---|
| REQ-008 | Profili multipli, dieta e note normalizzati | Verificato con test JavaScript |
| REQ-009 | Giorni e pasti salvati per data | Verificato con test JavaScript |
| REQ-010 | Selezione persone per pasto e riassegnazione dopo eliminazione | Verificato staticamente |
| REQ-011 | Parser ingredienti; attivazione quantità 0; quantità attive invariate | Verificato con test JavaScript |
| REQ-012 | Avviso esplicito; nessun controllo medico automatico | Verificato |
| REQ-013 | Backup v2 e `menu.json` Android | Verificato con test e analisi statica |
| REQ-014 | Nessuna dipendenza online nuova; file inclusi nella PWA | Verificato staticamente |

Restano da provare su schermo reale: usabilità dei modali, selezione persone, importazione tramite selettore file e passaggio ingredienti alla lista su Android e Windows.

## Cloud e AI v6.3.0

| Requisito | Prova | Esito |
|---|---|---|
| REQ-015 | Flussi OAuth/Drive presenti; configurazione utente necessaria | Parziale: credenziali non disponibili |
| REQ-016 | Test isolato con Drive simulato: create, upload, conflitto, download e copia locale di recupero | Verificato in simulazione; da provare su due dispositivi |
| REQ-017 | Test isolato con Gemini simulato: proposta, note non inviate, conferma manuale | Verificato in simulazione; API reale non provata |
| REQ-018 | Nessuna chiave nei sorgenti/storage; note opzionali | Verificato con ispezione dei file |
| REQ-019 | Script locale nella cache; errori di rete dichiarati | Verificato staticamente |

L'app resta eseguibile senza cloud o AI. Non dichiarare verificata la sincronizzazione fino al collaudo con Client ID OAuth registrato e account Google.
