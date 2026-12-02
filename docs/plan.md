# Piano tecnico v6.1.0

1. Usare la PWA alla radice come sorgente unica.
2. Sincronizzare la PWA negli asset Android tramite Gradle.
3. Aggiungere cache offline e aggiornamento controllato del service worker.
4. Aggiungere wrapper Windows .NET 8 + WebView2 con profilo dati persistente.
5. Leggere la versione unica da `versione.json` nei workflow.
6. Produrre artefatti APK ed EXE con impronta SHA-256.

Ripristino: la v6.0 originale resta nell'archivio ricevuto; questo pacchetto è una nuova v6.1.0.

## Piano estensione v6.2.0

1. Aggiungere una terza modalità `Menu` senza modificare Compila e Spesa.
2. Salvare `profili + giorni + pasti` in un nuovo oggetto locale versionato.
3. Riutilizzare backup e ponte Android aggiungendo `menu.json`.
4. Usare ingredienti testuali strutturati `prodotto | quantità | reparto`.
5. Attivare nella lista solo prodotti a quantità 0; lasciare invariati quelli già impostati.
6. Aggiornare versione, cache PWA, README e test statici.

## Piano estensione v6.3.0

1. GIS OAuth token client richiesto dal browser al click; token in memoria.
2. Drive appData `files.list`, `files.get`, create multipart e update media.
3. Confronto di snapshot locale, remoto e base nota; conferma esplicita del conflitto.
4. Gemini generateContent JSON con chiave fornita a ogni richiesta, anteprima modificabile.
5. Cache e asset per PWA, Android e Windows; Internet opzionale per Gemini.
