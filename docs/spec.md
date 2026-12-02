# Specifica v6.1.0

- `REQ-001`: Pubblica deve trovare `index.html`, manifest e service worker alla radice dello ZIP.
- `REQ-002`: la PWA deve aprirsi offline dopo il primo caricamento.
- `REQ-003`: GitHub Actions deve produrre un APK Android di prova e, con i segreti di firma, un APK release aggiornabile.
- `REQ-004`: GitHub Actions deve produrre un pacchetto Windows x64 con `ListaSpesa.exe`.
- `REQ-005`: al primo avvio della v6.1 tutte le quantità devono essere `0` e nessun articolo deve risultare spuntato.
- `REQ-006`: dopo l'azzeramento, lista, impostazioni e storico devono restare locali al dispositivo.
- `REQ-007`: nessuna credenziale deve essere inclusa nello ZIP.

## Estensione Menu giornaliero v6.2.0

- `REQ-008`: creare profili per una o più persone con dieta ed eventuali note alimentari.
- `REQ-009`: salvare per ogni data colazione, spuntini, pranzo, cena o pasti personalizzati.
- `REQ-010`: assegnare ogni pasto a una o più persone.
- `REQ-011`: associare ingredienti facoltativi ai pasti e aggiungerli alla lista senza sovrascrivere quantità già impostate.
- `REQ-012`: mostrare le diete come informazioni dichiarate dall'utente, senza diagnosi o verifica nutrizionale automatica.
- `REQ-013`: includere menu e profili nei backup Web e nei file nativi Android.
- `REQ-014`: mantenere il modulo utilizzabile offline su Web/PWA, Android e Windows.

## Esclusioni

- Pubblicazione automatica su un repository reale.
- Firma Android senza una chiave privata fornita tramite GitHub Secrets.
- EXE per processori ARM64.
- Calcolo di calorie, nutrienti, dosi mediche o compatibilità clinica delle diete.

## Estensione cloud e AI v6.3.0

- `REQ-015`: sincronizzazione bidirezionale manuale PWA con Google Drive, cartella appData e scope minimo.
- `REQ-016`: rilevare modifiche concorrenti e scegliere esplicitamente la copia da conservare.
- `REQ-017`: proposta AI di ingredienti e quantità per un pasto, modificabile e confermata prima del salvataggio.
- `REQ-018`: nessuna chiave Gemini in sorgenti, backup o storage; note sanitarie inviate solo su richiesta.
- `REQ-019`: offline invariato, con errori comprensibili quando il servizio remoto manca.

Limite: OAuth Google non funziona nelle WebView incorporate, quindi Drive si usa nella PWA aperta nel browser.
