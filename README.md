# Officina - Gestione veicoli

API REST (Quarkus) e interfaccia web per gestire i veicoli che si trovano in un'officina.
Si tiene traccia di targa, proprietario, dati del veicolo, entrata in officina, stato di
lavorazione, date di inizio e fine lavorazione e data di ritiro.

## Cosa fa
- Registra l'ingresso di un veicolo in officina.
- Fa avanzare (o tornare indietro di) un passo lo stato di lavorazione.
- Modifica i dati di un ingresso e lo cancella.
- Mostra la storia di un veicolo (tutti i suoi ingressi e i cambi di stato).
- Mostra quali veicoli erano in officina in un certo giorno.
- Esporta in CSV (apribile con Excel) i veicoli presenti oggi.

## Tecnologie
- Java 21 e Quarkus 3 (REST, Hibernate ORM con Panache)
- PostgreSQL 16
- Pagina web con HTML, CSS e JavaScript semplice
- Docker e Docker Compose

## Come si avvia (con Docker)

Servono solo Docker Desktop (aperto) e questo progetto.

1. Crea il file `.env` partendo dall'esempio:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Apri `.env` e scegli la password del database (`DB_PASSWORD`). Gli altri valori
   vanno bene cosi'.

3. Avvia tutto (la prima volta ci mette qualche minuto):

   ```powershell
   docker compose up --build
   ```

4. Apri il browser su <http://localhost:8080>.

Per spegnere:

```powershell
docker compose down
```

I dati del database restano salvati. Per ripartire con il database vuoto:

```powershell
docker compose down -v
```

Il database e' raggiungibile anche dal PC (per esempio con DataGrip) su `localhost:5433`,
con utente, password e nome database scritti nel file `.env`.

## Come si avvia senza Docker (per sviluppare)

1. Serve un PostgreSQL sul PC (porta 5432) con un database vuoto.
2. Esegui lo script `db/init.sql` su quel database per creare le tabelle.
3. Crea il file `.env` (come sopra) con utente, password e nome del database.
4. Avvia l'applicazione:

   ```powershell
   .\mvnw quarkus:dev
   ```

5. Apri <http://localhost:8080>.

## Stati e regole

Gli stati sono, in ordine: `ARRIVATO`, `ACCETTATO`, `IN_LAVORAZIONE`, `PRONTO`, `RITIRATO`.

- Si puo' passare solo allo stato successivo o a quello precedente. I salti non sono ammessi.
- Le date le scrive il sistema quando lo stato avanza:
  - `IN_LAVORAZIONE`: data di inizio lavorazione;
  - `PRONTO`: data di fine lavorazione;
  - `RITIRATO`: data di ritiro.
- Quando si torna indietro, la data dello stato lasciato viene cancellata.
- La targa e' in formato italiano (`AB123CD`) e viene salvata in maiuscolo e senza spazi.
- Un veicolo non puo' entrare di nuovo se l'ingresso precedente non e' stato ritirato.
- Se un veicolo ritirato torna indietro di stato, la sua targa non deve avere un altro
  ingresso aperto.
- La data di ingresso non puo' essere nel futuro. Se manca, si usa la data di oggi.
- Nome, cognome, marca e modello sono obbligatori. L'email e l'anno (tra 1900 e quest'anno)
  vengono controllati se presenti.
- Ogni cambio di stato viene salvato in uno storico con data e ora.
- Un veicolo ritirato un certo giorno non e' considerato presente in quel giorno.

Gli errori tornano nel formato `{"errore": "messaggio"}` e la pagina li mostra in una
notifica rossa.

## API

| Metodo | Indirizzo | Cosa fa |
|---|---|---|
| POST | `/api/entries` | Registra un ingresso |
| GET | `/api/entries/{id}` | Dettaglio di un ingresso, con lo storico dei cambi di stato |
| PUT | `/api/entries/{id}` | Modifica i dati di un ingresso (la targa non si cambia) |
| DELETE | `/api/entries/{id}` | Cancella un ingresso e il suo storico |
| PUT | `/api/entries/{id}/status` | Cambia lo stato, con `{"status": "ACCETTATO"}` |
| GET | `/api/entries/present?date=AAAA-MM-GG` | Veicoli presenti in quel giorno (senza data: oggi) |
| GET | `/api/entries/present/csv` | File CSV dei veicoli presenti oggi |
| GET | `/api/vehicles/{plate}/history` | Storia di una targa |

Esempio di richiesta per registrare un ingresso:

```json
{
  "plate": "AB123CD",
  "ownerFirstName": "Mario",
  "ownerLastName": "Rossi",
  "ownerPhone": "3331234567",
  "ownerEmail": "mario@mail.it",
  "brand": "Fiat",
  "model": "Panda",
  "productionYear": 2018
}
```

## Struttura del progetto

```
db/init.sql                       script che crea le tabelle
src/main/java/officina/
  persistence/entity              classi collegate alle tabelle
  persistence/repository          query sul database
  service                         regole e controlli
  service/model                   DTO (dati che entrano ed escono dalle API)
  resource                        endpoint REST
src/main/resources/
  application.properties          configurazione (legge i valori dal file .env)
  META-INF/resources              pagine web:
    index.html + home.js          veicoli presenti
    new-entry.html + new-entry.js nuovo ingresso e modifica
    history.html + history.js     storico di un veicolo
    common.js, style.css          funzioni e stile condivisi
Dockerfile                        immagine dell'applicazione
docker-compose.yaml               applicazione e database insieme
.env.example                      esempio del file .env (valori finti)
```