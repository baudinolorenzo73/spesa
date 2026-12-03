# Lista della Spesa v6.3.18

Aggiornamento correttivo con versione visualizzata invariata: la compilazione Android e Windows include ora `menu-settimanale.json` e `versione.json`; il backup completo e la sincronizzazione Drive includono tema, schermata iniziale e preferenza sugli articoli presi; cambiare unità a quantità 0 conserva 0. Il pulsante ? apre l'Aiuto a pagina intera e il logo in alto a destra apre l'immagine a tutto schermo. Il codice interno APK è 60319 (precedente 60318) per consentire aggiornamenti con la stessa firma. Il nome della cache PWA cambia per caricare le correzioni mantenendo la versione visualizzata.

Applicazione locale per preparare la lista, usarla durante la spesa, registrare gli acquisti e proporre le quantità future in base allo storico.

Le righe sono compatte: in Compila l'ordine è modifica, cancella, prodotto, −, quantità, +, unità, ×; in Spesa è spunta, prodotto, −, quantità, +, ×. L'unità proposta in Compila è pz. I pulsanti Modifica sono gialli, Cancella e × sono rossi. La quantità nelle righe mostra soltanto il numero, mentre l'unità resta salvata; nel PDF, nella stampa, in Excel e in DOCX «confezioni» viene visualizzato come «conf» anche per le quantità precedentemente salvate. I prodotti con quantità positiva sono verdi e in corsivo. Il pulsante ben visibile «Ordina prodotti A–Z» sotto il nome di ogni reparto ordina alfabeticamente e salva l'ordine del reparto. Il menu settimanale della foto è incluso come `menu-settimanale.json`: alla prima apertura lo carica solo se il menu è ancora vuoto; comincia il 7 dicembre 2026 e si ripete senza scadenza. La scelta «Menu della foto» permette di ripristinarlo esplicitamente. Gli ingredienti dei pasti restano vuoti e non aggiornano la lista della spesa. In Config trovi l'Aiuto per le funzioni principali.

In **Compila** ogni prodotto ha un selettore rapido pz/g/kg/ml/l/conf accanto alla quantità. Il cambio tra g/kg e ml/l converte il valore. Il pulsante di azzeramento sulla riga è disponibile sia in Compila sia in Spesa. Il filtro **Da prendere** mostra soltanto prodotti con quantità positiva non spuntati; la barra Compila/Spesa/Menu rimane nell'intestazione fissa durante lo scorrimento.

In **Config → Salvataggio e sincronizzazione** sono disponibili tre esportazioni JSON distinte: `lista_da_comprare_YYYY-MM-DD.json` (solo voci con quantità, spunte e note), `catalogo_prodotti_YYYY-MM-DD.json` (tutti i prodotti e le note, senza quantità) e `storico_acquisti_YYYY-MM-DD.json` (acquisti passati). La lista importata aggiorna le quantità e spunte, lasciando intatti menu e storico; il catalogo importato aggiunge o aggiorna prodotti senza cambiare la spesa in corso; lo storico importato unisce gli eventi senza duplicati. **Salva tutto (JSON)** mantiene il precedente backup completo e la sincronizzazione Drive continua a usare il backup completo.

In **Config → Sottocartella in Download** puoi sostituire `ListaSpesa` con un nome a scelta (lettere, numeri, spazi, trattini e trattini bassi). Nell'APK Android 10+ e nel programma Windows i file esportati finiscono in `Download/NOME_CARTELLA`; la cartella è creata al primo salvataggio, senza spostare i file precedenti. Nell'APK la cartella scelta con «Salva su file» riguarda invece i dati interni automatici. Nella PWA Chrome/Edge la cartella di download è controllata dalle impostazioni del browser: puoi scegliere manualmente la destinazione quando salvi. Per applicare la modifica nel programma Windows o nell'APK serve ricompilare queste versioni native dai sorgenti aggiornati; pubblicare la sola PWA non aggiorna un vecchio EXE o APK installato.

In **Config → Programma della spesa** puoi scegliere da una a sette spese a settimana e, se vuoi, i giorni preferiti. La scelta è indicativa: la lista e «Concludi spesa» funzionano sempre. Senza giorni scelti il programma considera intervalli uniformi per i suggerimenti dello storico; senza programmazione usa l'intervallo precedente di sette giorni. I giorni selezionati determinano il numero di spese. Le preferenze sono comprese nel backup completo, nella sincronizzazione Drive e nei dati dell'app nativa.

Funziona come:

- **PWA Web** pubblicabile con Pubblica/GitHub Pages e installabile da Chrome o Edge;
- **APK Android** Java con WebView;
- **programma Windows x64** `.exe` basato su .NET 8 e Microsoft Edge WebView2.

Le funzioni locali non richiedono account. Google Drive e Gemini sono opzionali e richiedono una configurazione personale.

## Sincronizzazione Google Drive

La versione **Web/PWA aperta in Chrome o Edge** sincronizza lista, storico, menu e profili in un file JSON nella cartella dati dell'app su Google Drive. Questa cartella è nascosta nell'interfaccia normale di Drive. Ogni volta che premi **Sincronizza ora**, crea o aggiorna anche `ListaSpesa-copia-sicurezza.json` nella cartella principale **Il mio Drive**, visibile e privato. Per sincronizzare da un altro dispositivo, collega lo stesso account Google e lo stesso Client ID nella PWA. In alternativa puoi condividere la copia visibile con «Chiunque abbia il link», scaricarla dall'altro dispositivo e importarla manualmente come backup JSON; chi ha il link può leggere anche menu e note. L'accesso usa gli scope `drive.appdata` e `drive.file`, che limita l'accesso ai file creati dall'app.

1. Crea un progetto Google Cloud personale, abilita **Google Drive API** e configura la schermata consenso OAuth.
2. Crea un **Client ID OAuth per applicazione Web**. Aggiungi l'origine del sito pubblicato (per esempio `https://nomeutente.github.io`) alle origini JavaScript autorizzate. Per le prove in locale, aggiungi anche l'origine del server di test.
3. Apri **☁ Drive** nella PWA, inserisci il Client ID, premi **Collega Drive** e autorizza l'accesso nel popup.
4. Premi **Sincronizza ora**. Ripeti sull'altro dispositivo e dopo ogni modifica che vuoi trasferire.

Il Client ID è un identificatore pubblico ed è ricordato localmente; il token d'accesso vive solo nella sessione. L'app **non sincronizza automaticamente** in background. Se solo un dispositivo ha modifiche, questa copia viene trasferita. Se entrambi sono cambiati, l'app chiede quale conservare. Prima di caricare la copia Drive salva una copia locale recuperabile dal pulsante **Ripristina copia precedente**. È possibile disconnettere l'account senza cancellare i dati locali.

Google non consente l'autorizzazione all'interno di WebView incorporate. Il pulsante Drive dell'APK e dell'EXE spiega come usare la PWA nel browser; per trasferire i dati delle versioni native usa nel frattempo **Salva su file/Importa**. La PWA e l'APK hanno archivi locali diversi, anche sullo stesso telefono.

## Ingredienti suggeriti con Gemini

Nella scheda **Menu**, crea un pasto, poi premi **Ingredienti AI**, seleziona il pasto e inserisci la tua chiave personale Gemini API. L'app invia titolo del pasto e tipi di dieta, riceve ingredienti e quantità e mostra una proposta modificabile. Le note del pasto e dei profili sono inviate soltanto se selezioni l'apposita casella. **Salva ingredienti nel pasto** li aggiunge al pasto; il pulsante separato **Ingredienti nella spesa** li porta alla lista.

La chiave viene usata per la singola richiesta, non è salvata nel progetto, nell'archivio locale o nei backup. In un'app Web il browser la vede mentre invia la richiesta: usa una chiave personale con limiti e non distribuirla. Per un'app pubblica destinata ad altre persone servirebbe un server che custodisca la chiave. Il piano gratuito di Gemini ha limiti variabili e i contenuti inviati possono essere usati da Google per migliorare i prodotti. L'AI richiede Internet; la spesa e il menu restano disponibili offline.

Le proposte sono approssimative: verifica manualmente allergeni, unità e quantità, soprattutto per diete cliniche.

## Menu giornaliero e diete

La modalità **Menu** permette di organizzare i pasti scegliendo la data.

È possibile:

- creare una o più persone;
- indicare per ciascuna una dieta: nessuna, vegetariana, vegana, senza glutine, senza lattosio, ipocalorica, chetogenica o personalizzata;
- aggiungere note su allergie, intolleranze o alimenti esclusi;
- inserire colazione, spuntino mattina, pranzo, spuntino pomeriggio, cena o un pasto personalizzato;
- assegnare ogni pasto a una o più persone;
- salvare piatto, note e ingredienti;
- navigare tra i giorni precedenti e successivi;
- esportare o importare profili e menu in JSON.

Gli ingredienti usano una riga per prodotto:

```text
Pomodori | 4 | Ortofrutta
Pasta | 200 g | Dispensa e Condimenti
```

Quantità e reparto sono facoltativi. Con `Ingredienti nella spesa`:

- un prodotto assente viene creato nel catalogo;
- un prodotto presente con quantità `0` viene attivato;
- un prodotto già presente nella spesa non viene modificato né sovrascritto;
- il risultato indica quanti prodotti sono stati creati, attivati o lasciati invariati.

Le diete sono soltanto promemoria dichiarati dall'utente. Il programma non calcola calorie o nutrienti e non controlla automaticamente allergeni o compatibilità mediche.

## Flusso normale

```mermaid
flowchart TD
    A["Compila: imposta le quantità"] --> B["Spesa: mostra solo ciò che serve"]
    B --> C["Spunta gli articoli acquistati"]
    C --> D["Concludi spesa"]
    D --> E["Registra nello storico"]
    E --> F["Suggerisce le spese future"]
```

## 1. Modalità Compila

Mostra tutto il catalogo, comprese le voci con quantità `0`.

Permette di:

- aumentare o diminuire la quantità con `+` e `−`;
- modificare nome, reparto, quantità e note;
- aggiungere prodotti e nuovi reparti;
- eliminare singoli prodotti;
- cercare per prodotto, note o reparto;
- filtrare per reparto e stato;
- chiedere un suggerimento basato sullo storico.

Regola fondamentale: **quantità `0` significa “fuori dalla spesa”**. Una quantità diversa da zero, compreso `q.b.`, inserisce il prodotto nella lista.

Comportamento dei pulsanti quantità:

- senza unità: incremento o diminuzione di `1`;
- quantità in `g` o `ml`: incremento o diminuzione di `100`;
- testo libero o `q.b.`: `+` imposta `1`, `−` imposta `0`;
- la quantità non può scendere sotto `0`.

## 2. Modalità Spesa

Mostra soltanto i prodotti con quantità diversa da `0`.

Toccando una riga:

- l'articolo diventa **Preso**;
- il contatore e la percentuale avanzano;
- se l'opzione è attiva, gli articoli presi vengono spostati in fondo al reparto.

Sono disponibili i filtri:

- **Tutti**;
- **Da prendere**;
- **Presi**.

`Deseleziona tutti` toglie soltanto le spunte: non modifica quantità, catalogo o storico.

## 3. Concludi spesa

Il pulsante appare in modalità Spesa.

Quando viene confermato:

1. registra nello storico solo gli articoli spuntati;
2. salva data, prodotto, quantità, unità e numero di persone;
3. porta a `0` la quantità degli articoli acquistati;
4. toglie la loro spunta;
5. lascia in lista, senza modificarli, gli articoli non acquistati.

Se non è collegato un file di salvataggio e non si usa l'APK, viene anche scaricato un backup completo automatico.

## 4. Persone e suggerimenti

Si può scegliere da **1 a 4 persone**.

Il numero di persone:

- viene registrato nello storico;
- serve a calcolare le quantità suggerite;
- non modifica automaticamente le quantità inserite manualmente.

Il pulsante `Suggerisci` non usa intelligenza artificiale. Applica queste regole:

- servono almeno **2 acquisti dello stesso prodotto in date diverse**;
- calcola l'intervallo medio usando gli ultimi 6 intervalli disponibili;
- calcola la quantità media per persona usando gli ultimi 8 acquisti;
- considera una prossima spesa entro 7 giorni;
- compila soltanto prodotti con quantità `0`;
- non sovrascrive quantità già impostate;
- per `g` e `ml` arrotonda a multipli di 50, minimo 50;
- per le altre unità arrotonda all'intero, minimo 1.

## 5. Storico

Lo storico mostra:

- numero di spese registrate;
- numero totale di acquisti;
- prodotti differenti;
- ultimo acquisto di ogni prodotto;
- intervallo medio tra gli acquisti;
- quantità media per persona.

È possibile:

- esportare lo storico in JSON;
- importare uno storico JSON, aggiungendo solo gli eventi non duplicati;
- cancellare tutto lo storico.

La cancellazione dello storico azzera anche la base usata dai suggerimenti, ma non modifica il catalogo.

## 6. Catalogo iniziale

Il catalogo contiene **353 prodotti**, tutti con quantità `0`:

| Reparto | Prodotti |
|---|---:|
| Ortofrutta | 51 |
| Dispensa e Condimenti | 75 |
| Macelleria e Salumi | 24 |
| Latticini, Uova e Freschi | 40 |
| Farine e Panificati | 25 |
| Colazione e Dolci | 43 |
| Bevande | 18 |
| Casa e Pulizia | 34 |
| Pesce e Surgelati | 23 |
| Igiene Persona | 20 |

Se viene aggiunto un prodotto già presente nello stesso reparto, il programma chiede se:

- aggiornare la quantità della voce esistente;
- aggiungerlo comunque come nuova voce.

## 7. Comandi di azzeramento

| Comando | Effetto | Non modifica |
|---|---|---|
| Deseleziona tutti | Toglie tutte le spunte | Quantità, catalogo, storico |
| Azzera quantità | Porta tutte le quantità a `0` e toglie le spunte | Catalogo, storico |
| Svuota catalogo | Elimina tutti i prodotti | Storico |
| Ripristina iniziale | Ripristina i 353 prodotti con quantità `0` | Storico |

Le operazioni distruttive richiedono conferma.

## 8. Esportazioni

Le esportazioni contengono solo i prodotti con quantità diversa da `0`:

- **Excel**: foglio Lista della Spesa e foglio Riepilogo Reparti;
- **PDF**: formato A4 con reparti distribuiti su due colonne;
- **DOCX**: documento Word con reparto, prodotto, quantità, note e stato;
- **Stampa**: pagina A4 con quadratini da spuntare.

Il pulsante `JSON` esporta il **catalogo** con quantità, note e spunte. Non include lo storico.

Il pulsante `Salva su file` o `Backup` crea invece un backup più completo con:

- catalogo;
- storico;
- numero di persone;
- profili, diete e menu giornalieri;
- data del salvataggio.

Tema, modalità corrente e filtri non fanno parte del backup Web completo.

## 9. Salvataggio dei dati

### Web/PWA

- Lista, impostazioni, storico, profili e menu vengono salvati localmente nel browser.
- Chrome ed Edge possono collegare un file JSON che viene aggiornato automaticamente.
- Se il collegamento al file perde il permesso, il programma chiede di riattivarlo.
- Dove il collegamento automatico non è disponibile, viene scaricato o condiviso un backup.
- La PWA conserva in cache interfaccia e librerie, quindi funziona offline dopo il primo caricamento.

I dati appartengono all'indirizzo del sito. Cambiando dominio o repository GitHub non vengono trasferiti automaticamente: occorre esportare e importare un backup.

### Android APK

- I dati vengono salvati in `lista.json`, `storico.json`, `menu.json` e `impostazioni.json`.
- Senza una cartella scelta restano nella memoria interna dell'app.
- Il pulsante cartella permette di scegliere, per esempio, `Documents/ListaSpesa`.
- Se la cartella contiene già dati, l'app chiede se caricarli o sovrascriverli.
- Excel, PDF, DOCX e JSON vengono salvati in `Download/ListaSpesa`.

### Windows EXE

- Lista e storico restano nel profilo locale WebView2 dell'utente.
- I download vengono salvati in `Download/ListaSpesa`.
- Va estratto e conservato l'intero pacchetto: l'EXE utilizza anche la cartella `www`.
- Richiede Microsoft Edge WebView2 Runtime.

## 10. Primo avvio della v6.1.0

Il passaggio alla v6.1.0 esegue una sola volta questa pulizia:

- tutte le quantità a `0`;
- tutte le spunte rimosse.

Il catalogo resta disponibile. Le modifiche effettuate dopo l'azzeramento vengono salvate normalmente.

## 11. Pubblicazione e compilazione

Lo ZIP è già organizzato per Pubblica:

- `index.html`, manifest e service worker sono alla radice;
- `.nojekyll` è presente;
- non serve usare `Rendi il sito installabile`;
- la PWA può essere pubblicata su GitHub Pages.

I workflow GitHub Actions producono:

- **APK Android debug** sempre;
- **APK Android release** se vengono configurati i segreti della chiave di firma;
- **pacchetto Windows x64** con `ListaSpesa.exe`.

L'APK debug può richiedere la disinstallazione della versione precedente. Per aggiornamenti senza disinstallare serve sempre la stessa chiave di firma release.

## 12. Cosa non fa

- Nessuna sincronizzazione cloud automatica: il comando **Sincronizza ora** è manuale e disponibile sulla PWA nel browser.
- Nessun account o accesso condiviso tra più persone.
- Nessuna gestione di prezzi, budget, offerte o supermercati.
- Nessuna scansione di codici a barre.
- Nessun ordinamento per corsia del negozio.
- I suggerimenti derivano solo dallo storico locale e non sono previsioni AI.
- Le diete non vengono verificate automaticamente e non sostituiscono indicazioni mediche o nutrizionali.
- La build Windows fornita è x64, non ARM64.

## Punti da controllare prima di considerarla definitiva

- Va bene che gli articoli acquistati passino a quantità `0`, mentre quelli non presi restano in lista?
- Va bene che `Suggerisci` richieda 2 acquisti e consideri una prossima spesa entro 7 giorni?
- Il limite da 1 a 4 persone è sufficiente?
- `Svuota catalogo` e `Ripristina iniziale` devono lasciare intatto lo storico?
- Il catalogo iniziale di 353 prodotti e 10 reparti è adatto?
- Vuoi usare solo la PWA per avere Drive su telefono e PC, oppure serve anche accesso diretto dal guscio APK/EXE con autenticazione di sistema?
- Va bene che un ingrediente già presente con quantità diversa da `0` non venga modificato?
- Le diete devono restare semplici promemoria oppure serviranno anche calorie e valori nutrizionali?
- Serve una vista settimanale oltre alla navigazione giorno per giorno?

## Verifiche ancora necessarie

La struttura, i file, la sintassi JavaScript, i riferimenti PWA e i workflow sono stati controllati. Restano da eseguire su dispositivi reali:

- installazione e aggiornamento APK;
- generazione e avvio dell'EXE Windows;
- installazione PWA e riapertura completamente offline;
- esportazione reale di Excel, PDF, DOCX e stampa.
