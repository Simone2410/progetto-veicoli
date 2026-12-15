// Gli stati nell'ordine della lavorazione (stesso ordine dell'enum Java)
const STATI = ["ARRIVATO", "ACCETTATO", "IN_LAVORAZIONE", "PRONTO", "RITIRATO"];

// ---------- Funzioni di aiuto ----------

function el(id) {
    return document.getElementById(id);
}

// Toglie i caratteri speciali dai testi, cosi' un nome come "<b>" non rompe la pagina
function esc(text) {
    if (text === null || text === undefined) return "";
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

// "2026-12-15" diventa "15/12/2026"
function formatDate(date) {
    if (!date) return "-";
    const parti = date.split("-");
    return parti[2] + "/" + parti[1] + "/" + parti[0];
}

function formatDateTime(text) {
    return new Date(text).toLocaleString("it-IT");
}

function nomeStato(stato) {
    return stato.replace("_", " ");
}

function statoBadge(stato) {
    return '<span class="badge ' + stato + '">' + nomeStato(stato) + "</span>";
}

// ---------- Notifiche (toast) ----------

// Mostra una notifica in alto a destra. tipo: "ok" (verde) oppure "error" (rossa).
// Sparisce da sola dopo qualche secondo, oppure si chiude con la X.
function showToast(text, tipo) {
    const durata = tipo === "ok" ? 4000 : 7000;

    const toast = document.createElement("div");
    toast.className = "toast " + tipo;
    toast.style.setProperty("--durata", durata + "ms");
    toast.innerHTML =
        '<div class="toast-icon">' + (tipo === "ok" ? "&#10003;" : "!") + "</div>"
        + '<div class="toast-body"><strong>' + (tipo === "ok" ? "Fatto" : "Attenzione") + "</strong><span></span></div>"
        + '<button class="toast-close" type="button" aria-label="Chiudi">&times;</button>';

    // textContent e non innerHTML: il messaggio e' mostrato come semplice testo
    toast.querySelector("span").textContent = text;
    toast.querySelector("button").addEventListener("click", function () {
        closeToast(toast);
    });

    el("toasts").appendChild(toast);
    setTimeout(function () {
        closeToast(toast);
    }, durata);
}

function closeToast(toast) {
    if (!toast.isConnected || toast.classList.contains("leaving")) return;
    toast.classList.add("leaving");
    setTimeout(function () {
        toast.remove();
    }, 250);
}

// ---------- Finestra di conferma ----------

// Mostra la finestra e restituisce true (Elimina) o false (Annulla)
function askConfirm(titolo, testo, etichettaOk) {
    return new Promise(function (resolve) {
        el("modal-title").textContent = titolo;
        el("modal-text").textContent = testo;
        el("modal-ok").textContent = etichettaOk;
        el("modal").className = "modal-backdrop";
        el("modal-cancel").focus();

        function chiudi(risultato) {
            el("modal").className = "modal-backdrop hidden";
            document.removeEventListener("keydown", suTasto);
            resolve(risultato);
        }

        function suTasto(event) {
            if (event.key === "Escape") chiudi(false);
        }

        el("modal-ok").onclick = function () { chiudi(true); };
        el("modal-cancel").onclick = function () { chiudi(false); };
        // un clic sullo sfondo scuro equivale ad Annulla
        el("modal").onclick = function (event) {
            if (event.target === el("modal")) chiudi(false);
        };
        document.addEventListener("keydown", suTasto);
    });
}

// ---------- Chiamate all'API ----------

function jsonOptions(method, data) {
    return {
        method: method,
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(data)
    };
}

// Fa la chiamata e restituisce il JSON. Se il server risponde con un errore,
// lancia un errore con il messaggio {"errore": "..."} che ha mandato il server.
async function callApi(url, options) {
    let response;
    try {
        response = await fetch(url, options);
    } catch (e) {
        throw new Error("Impossibile contattare il server.");
    }

    if (response.status === 204) return null;

    let body = null;
    try {
        body = await response.json();
    } catch (e) {
        // la risposta non e' JSON: lasciamo body a null
    }

    if (!response.ok) {
        throw new Error(body && body.errore ? body.errore : "Errore " + response.status);
    }
    return body;
}

// ---------- Veicoli presenti ----------

async function loadPresent() {
    try {
        const date = el("present-date").value;
        const list = await callApi("/api/entries/present?date=" + date);
        renderPresent(list);
    } catch (e) {
        showToast(e.message, "error");
    }
}

function renderPresent(list) {
    let html = "";

    for (const entry of list) {
        const pos = STATI.indexOf(entry.status);
        const prev = pos > 0 ? STATI[pos - 1] : null;
        const next = pos < STATI.length - 1 ? STATI[pos + 1] : null;

        html += "<tr>"
            + '<td data-label="Targa"><span class="plate">' + esc(entry.plate) + "</span></td>"
            + '<td data-label="Proprietario">' + esc(entry.ownerFirstName) + " " + esc(entry.ownerLastName) + "</td>"
            + '<td data-label="Veicolo">' + esc(entry.brand) + " " + esc(entry.model) + "</td>"
            + '<td data-label="Ingresso">' + formatDate(entry.entryDate) + "</td>"
            + '<td data-label="Inizio lav.">' + formatDate(entry.workStartDate) + "</td>"
            + '<td data-label="Fine lav.">' + formatDate(entry.workEndDate) + "</td>"
            + '<td data-label="Stato">' + statoBadge(entry.status) + "</td>"
            + '<td class="actions-cell"><div class="actions">'
            + '<button class="ghost small" data-action="status" data-id="' + entry.id + '" data-target="' + prev + '"'
            + (prev ? ' title="Torna a ' + nomeStato(prev) + '"' : " disabled") + ">&lsaquo; Indietro</button>"
            + '<button class="small" data-action="status" data-id="' + entry.id + '" data-target="' + next + '"'
            + (next ? ' title="Vai a ' + nomeStato(next) + '"' : " disabled") + ">Avanti &rsaquo;</button>"
            + '<button class="ghost small" data-action="edit" data-id="' + entry.id + '">Modifica</button>'
            + '<button class="ghost small" data-action="history" data-plate="' + esc(entry.plate) + '">Storia</button>'
            + '<button class="danger-ghost small" data-action="delete" data-id="' + entry.id
            + '" data-plate="' + esc(entry.plate) + '">Elimina</button>'
            + "</div></td>"
            + "</tr>";
    }

    el("present-body").innerHTML = html;
    el("present-empty").className = list.length === 0 ? "empty" : "empty hidden";
    el("present-count").textContent = list.length + (list.length === 1 ? " veicolo" : " veicoli");
}

// Un solo "ascoltatore" per tutti i pulsanti della tabella
el("present-body").addEventListener("click", function (event) {
    const button = event.target.closest("button");
    if (!button || button.disabled) return;

    const action = button.dataset.action;
    if (action === "status") changeStatus(button.dataset.id, button.dataset.target);
    if (action === "edit") startEdit(button.dataset.id);
    if (action === "history") showHistoryOf(button.dataset.plate);
    if (action === "delete") deleteEntry(button.dataset.id, button.dataset.plate);
});

async function changeStatus(id, newStatus) {
    try {
        await callApi("/api/entries/" + id + "/status", jsonOptions("PUT", {status: newStatus}));
        showToast("Stato aggiornato: " + nomeStato(newStatus) + ".", "ok");
        loadPresent();
    } catch (e) {
        showToast(e.message, "error");
    }
}

async function deleteEntry(id, plate) {
    const confermato = await askConfirm(
        "Eliminare l'ingresso " + plate + "?",
        "Verrà cancellato anche il suo storico dei cambi di stato. L'operazione non si può annullare.",
        "Elimina");
    if (!confermato) return;

    try {
        await callApi("/api/entries/" + id, {method: "DELETE"});
        showToast("Ingresso " + plate + " eliminato.", "ok");
        resetForm();
        loadPresent();
    } catch (e) {
        showToast(e.message, "error");
    }
}

// ---------- Modulo: nuovo ingresso e modifica ----------

async function startEdit(id) {
    try {
        const entry = await callApi("/api/entries/" + id);
        el("f-id").value = entry.id;
        el("f-plate").value = entry.plate;
        el("f-plate").readOnly = true; // la targa non si modifica
        el("f-first").value = entry.ownerFirstName;
        el("f-last").value = entry.ownerLastName;
        el("f-phone").value = entry.ownerPhone || "";
        el("f-email").value = entry.ownerEmail || "";
        el("f-brand").value = entry.brand;
        el("f-model").value = entry.model;
        el("f-year").value = entry.productionYear || "";
        el("f-entry").value = entry.entryDate;

        el("form-title").textContent = "Modifica ingresso (targa " + entry.plate + ")";
        el("btn-save").textContent = "Salva modifiche";
        el("btn-cancel").className = "ghost";
        el("form-section").classList.add("editing");
        el("form-section").scrollIntoView({behavior: "smooth"});
    } catch (e) {
        showToast(e.message, "error");
    }
}

// Riporta il modulo allo stato "nuovo ingresso"
function resetForm() {
    el("entry-form").reset();
    el("f-id").value = "";
    el("f-plate").readOnly = false;
    el("form-title").textContent = "Nuovo ingresso";
    el("btn-save").textContent = "Salva ingresso";
    el("btn-cancel").className = "ghost hidden";
    el("form-section").classList.remove("editing");
}

el("btn-cancel").addEventListener("click", resetForm);

el("entry-form").addEventListener("submit", async function (event) {
    event.preventDefault();

    const data = {
        plate: el("f-plate").value,
        ownerFirstName: el("f-first").value,
        ownerLastName: el("f-last").value,
        ownerPhone: el("f-phone").value,
        ownerEmail: el("f-email").value,
        brand: el("f-brand").value,
        model: el("f-model").value,
        productionYear: el("f-year").value === "" ? null : Number(el("f-year").value),
        entryDate: el("f-entry").value === "" ? null : el("f-entry").value
    };

    const id = el("f-id").value;

    try {
        if (id) {
            await callApi("/api/entries/" + id, jsonOptions("PUT", data));
            showToast("Ingresso modificato.", "ok");
        } else {
            await callApi("/api/entries", jsonOptions("POST", data));
            showToast("Ingresso registrato.", "ok");
        }
        resetForm();
        loadPresent();
    } catch (e) {
        showToast(e.message, "error");
    }
});

// ---------- Storia di un veicolo ----------

async function searchHistory() {
    const plate = el("history-plate").value.trim();
    if (plate === "") {
        showToast("Scrivi una targa da cercare.", "error");
        return;
    }

    try {
        const list = await callApi("/api/vehicles/" + encodeURIComponent(plate) + "/history");
        renderHistory(list);
    } catch (e) {
        el("history-result").innerHTML = "";
        showToast(e.message, "error");
    }
}

function showHistoryOf(plate) {
    el("history-plate").value = plate;
    searchHistory();
    el("history-section").scrollIntoView({behavior: "smooth"});
}

function renderHistory(list) {
    let html = "";

    for (const entry of list) {
        html += '<div class="history-card">'
            + "<h3>Ingresso del " + formatDate(entry.entryDate) + " " + statoBadge(entry.status) + "</h3>"
            + "<p>Proprietario: " + esc(entry.ownerFirstName) + " " + esc(entry.ownerLastName) + "</p>"
            + "<p>Veicolo: " + esc(entry.brand) + " " + esc(entry.model) + "</p>"
            + "<p>Inizio lavorazione: " + formatDate(entry.workStartDate)
            + " &middot; Fine lavorazione: " + formatDate(entry.workEndDate)
            + " &middot; Ritiro: " + formatDate(entry.pickupDate) + "</p>"
            + '<ul class="timeline">';

        for (const change of entry.history) {
            const testo = change.oldStatus === null
                ? "Ingresso registrato come " + nomeStato(change.newStatus)
                : nomeStato(change.oldStatus) + " &rarr; " + nomeStato(change.newStatus);
            html += "<li>" + testo + "<small>" + formatDateTime(change.changedAt) + "</small></li>";
        }

        html += "</ul></div>";
    }

    el("history-result").innerHTML = html;
}

el("btn-history").addEventListener("click", searchHistory);
el("history-plate").addEventListener("keydown", function (event) {
    if (event.key === "Enter") searchHistory();
});

// ---------- Avvio della pagina ----------

el("btn-refresh").addEventListener("click", loadPresent);
el("present-date").addEventListener("change", loadPresent);

// La data di oggi, nel formato AAAA-MM-GG (e non si puo' scegliere un giorno futuro)
const oggi = new Date().toLocaleDateString("sv-SE");
el("present-date").value = oggi;
el("present-date").max = oggi;
el("f-entry").max = oggi;

loadPresent();
