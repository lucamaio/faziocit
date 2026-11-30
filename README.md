# FazioCit

Archivio di citazioni con ricerca, raccolte mensili, reperti illustrati e proposte moderate. Il sito statico è disponibile su [GitHub Pages](https://lucamaio.github.io/faziocit/).

La [home](https://lucamaio.github.io/faziocit/#archivio) cerca in tutto l’archivio. Le raccolte [2026](https://lucamaio.github.io/faziocit/2026.html) e [2025](https://lucamaio.github.io/faziocit/2025.html) hanno ciascuna ricerca e filtro per mese. Le illustrazioni sono nella [Galleria](https://lucamaio.github.io/faziocit/galleria.html).

## Proporre e approvare una citazione

1. Dal sito, seleziona **Proponi una citazione**. Inserisci il testo, la data e gli eventuali dettagli.
2. Seleziona **Continua su GitHub**. Accedi, se richiesto, e conferma l’invio della segnalazione pubblica. Mantieni il titolo e il blocco JSON generati dal modulo.
3. Chi gestisce il repository legge la proposta nelle [segnalazioni](https://github.com/lucamaio/faziocit/issues). Per approvarla, apre [Actions → Pubblica FazioCit](https://github.com/lucamaio/faziocit/actions/workflows/pages.yml), seleziona **Run workflow** sul ramo `main` e inserisce il numero della proposta. Per respingerla può chiuderla dalle segnalazioni.
4. GitHub verifica la proposta, salva la citazione in `public/data/community.json`, pubblica l’archivio aggiornato e chiude la segnalazione. Un nuovo tentativo usa il numero della segnalazione per evitare duplicati.

Il sito apre la pagina GitHub con il modulo compilato. GitHub gestisce l’accesso e l’invio. Il workflow usa la credenziale temporanea assegnata da GitHub Actions, con i permessi specifici di ciascun passaggio.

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

Il ramo `main` pubblica la cartella `public` con GitHub Actions. Con Node.js 20+ puoi verificare dati e moderazione tramite `node scripts/check.mjs`. Per un’anteprima locale puoi avviare `python -m http.server 8080 --directory public` dalla radice del repository e aprire `http://localhost:8080/`.
