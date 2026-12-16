# FazioCit

Archivio di citazioni con ricerca, raccolte mensili, reperti illustrati e proposte moderate. Il sito statico è disponibile su [GitHub Pages](https://lucamaio.github.io/faziocit/).

La [home](https://lucamaio.github.io/faziocit/#archivio) cerca in tutto l’archivio. Le raccolte [2026](https://lucamaio.github.io/faziocit/2026.html) e [2025](https://lucamaio.github.io/faziocit/2025.html) hanno ciascuna ricerca e filtro per mese. Le immagini sono nella [Galleria](https://lucamaio.github.io/faziocit/galleria.html) e i brani nella pagina [Canzoni](https://lucamaio.github.io/faziocit/canzoni.html).

## FazioCit Wrapped

Il [Wrapped](https://lucamaio.github.io/faziocit/wrapped.html) presenta un riepilogo interattivo per anno, con conteggi reali, mesi più ricchi e fino a cinque citazioni. Le citazioni con voti pubblici positivi hanno precedenza (ordine decrescente, ID come spareggio); le altre sono una selezione editoriale configurata in `public/assets/wrapped-data.js` o, se non disponibile, una selezione dall’archivio distribuita per mese. Le categorie sono esplicitate. Nessun voto viene inventato se il servizio è irraggiungibile. I riepiloghi si aggiornano con l’archivio e i voti. Il [2027](https://lucamaio.github.io/faziocit/2027.html) è disponibile da subito, anche senza citazioni, con i dodici mesi e il modulo di proposta dedicato all’anno. Puoi condividere un riepilogo tramite `wrapped.html?anno=2026`.

## Proporre e approvare una citazione

1. Dal sito, seleziona **Proponi una citazione**. Inserisci il testo, la data e gli eventuali dettagli.
2. Seleziona **Continua su GitHub**, accedi se richiesto e conferma con **Create**. Mantieni il titolo e il blocco JSON generati dal modulo.
3. Le citazioni inviate dall’account proprietario vengono pubblicate automaticamente. Il proprietario può approvare le proposte dei visitatori aggiungendo l’etichetta `approvata` nella [segnalazione](https://github.com/lucamaio/faziocit/issues). Per respingerla può chiuderla.
4. GitHub salva la citazione in `public/data/community.json`, pubblica l’archivio e chiude la segnalazione. Per riprendere una pubblicazione interrotta, avvia [Pubblica FazioCit](https://github.com/lucamaio/faziocit/actions/workflows/pages.yml) sul ramo `main` con il numero della proposta. Il workflow evita di inserire due volte la stessa proposta.

Il sito apre la pagina GitHub con il modulo compilato. GitHub gestisce l’accesso e l’invio. Il workflow usa la credenziale temporanea assegnata da GitHub Actions, con i permessi specifici di ciascun passaggio.

## Caricare immagini e canzoni

1. Dalla pagina Galleria o Canzoni, apri **Carica immagini su GitHub** o **Carica audio su GitHub** con l’account proprietario del repository.
2. Seleziona i file e conferma con **Commit changes** sul ramo `main`. Usa un nome che possa essere mostrato come titolo, per esempio `Titolo della canzone.mp3`.
3. La pubblicazione aggiorna automaticamente il catalogo e i file diventano pubblici. I file audio si ascoltano direttamente dalla pagina Canzoni.

Il caricamento da browser accetta file fino a 25 MiB. La galleria visualizza JPG, JPEG, PNG, WebP, GIF e AVIF. Il lettore mostra MP3, M4A, OGG, WAV e FLAC. MP3 è la scelta più compatibile per l’ascolto.

La Galleria include anche le immagini caricate nella cartella principale del repository. Se due file hanno lo stesso nome, viene mostrato quello nella cartella dedicata `public/media/immagini`.

## Votare citazioni e foto

Seleziona **Vota** sotto una citazione o un’immagine, poi conferma con **Create** su GitHub. I voti sono pubblici su GitHub ed è conteggiato un voto per account per ogni contenuto. La pagina aggiorna i conteggi al ritorno da GitHub. **Ordina per voti** mostra le foto più votate per prime e ordina le citazioni all’interno di ogni mese.

## Riscontro della migrazione

| Pagina Google Sites | Contenuto riscontrato |
| --- | --- |
| [Home](https://sites.google.com/view/faziocit/home-page) | 8 citazioni in evidenza e 8 illustrazioni. Sette frasi sono presenti anche negli elenchi annuali, talvolta in una variante testuale. |
| [2025](https://sites.google.com/view/faziocit/2025) | 75 voci da gennaio a dicembre. |
| [2026](https://sites.google.com/view/faziocit/2026) | 166 voci da gennaio a novembre. La sezione di dicembre è vuota. |
| [Galleria](https://sites.google.com/view/faziocit/galleria) | 20 immagini, con trascrizione consultabile delle battute principali. |

Totale nell’archivio storico: **243 citazioni**. Le voci annuali comprendono 164 date complete e 77 voci con solo mese e anno. Una frase in evidenza e una battuta della galleria compaiono in **Senza data**. Le otto citazioni in evidenza mantengono anche la formulazione della home.

Il campo `original` conserva la riga di partenza, comprese grafia, punteggiatura e annotazioni. Le date complete sono interpretate come giorno, mese e anno. Il raggruppamento usa la data scritta quando la riga e la sezione divergono e conserva la sezione in `sourcePeriod`.

| Voce | Sezione originale | Data scritta |
| --- | --- | --- |
| [`cit-2026-031`](https://lucamaio.github.io/faziocit/2025.html#cit-2026-031) | Maggio 2026 | 11/05/2025 |
| [`cit-2026-038`](https://lucamaio.github.io/faziocit/2025.html#cit-2026-038) | Maggio 2026 | 26/05/2025 |
| [`cit-2026-098`](https://lucamaio.github.io/faziocit/2026.html#cit-2026-098) | Luglio 2026 | 16/06/2026 |

## Sviluppo e pubblicazione

Il ramo `main` pubblica la cartella `public` con GitHub Actions. Il workflow parte su ogni push a `main` e quando viene approvata una proposta; il tempo dipende dalla coda e dal deploy di GitHub Pages. Dopo la pubblicazione, le pagine aperte controllano ogni 5 secondi una piccola versione dei dati, con un controllo immediato al ritorno nella scheda o quando la connessione torna online. Scaricano un nuovo snapshot completo solo quando cambia la versione, conservando l’ultimo archivio valido in caso di errore temporaneo. Le proposte dei visitatori continuano a richiedere approvazione. Con Node.js 20+ puoi verificare dati e moderazione tramite `node scripts/check.mjs`. Per un’anteprima locale, genera il catalogo con `node scripts/media.mjs`, avvia `python -m http.server 8080 --directory public` dalla radice del repository e apri `http://localhost:8080/`.

### Navigazione dell’archivio

La pagina `cerca.html` offre la ricerca globale per testo, anno, mese e autore; `anni.html` elenca le annate, comprese quelle ancora vuote. Le citazioni sono raggruppate per anno e mese in ordine cronologico, con le voci senza data alla fine. L’ordinamento per voti agisce soltanto all’interno del mese. Tutte le pagine condividono la stessa navigazione.

### Modificare ed eliminare citazioni

Usa Modifica o Elimina sulle schede dell’archivio. La richiesta va confermata su GitHub con l’account proprietario: il workflow rifiuta gli altri account. Le modifiche sono registrate in `public/data/changes.json`; le fonti originali restano immutate e le citazioni eliminate non compaiono nell’archivio pubblico, ricerca o Wrapped. Il correttore usa il dizionario nativo del browser e una lista locale di errori comuni, con suggerimenti facoltativi. Nessuna frase viene inviata a servizi esterni di correzione.

### Gestione delle immagini

Nella Galleria, sulle schede e nel visualizzatore, usa Modifica titolo oppure Elimina. Conferma la richiesta su GitHub con l’account proprietario. Il registro `public/data/image-changes.json` conserva le modifiche: il titolo non altera il nome del file o l’identificativo dei voti, e le rimozioni escludono l’immagine dalla Galleria e dai nuovi voti. La rimozione è logica: il file originale resta nel repository e può essere raggiungibile tramite il suo URL diretto. Non vengono cancellati i file storici.
