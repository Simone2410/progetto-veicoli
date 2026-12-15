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

function statoBadge(stato) {
    return '<span class="badge ' + stato + '">' + stato.replace("_", " ") + "</span>";
}

// ---------- Banner ----------

let bannerTimer;

function showBanner(text, tipo) {
    el("banner-text").textContent = text;
    el("banner").className = "banner " + tipo;
    clearTimeout(bannerTimer);
    // Le conferme spariscono da sole, gli errori restano finche' non li chiudi
    if (tipo === "ok") {
        bannerTimer = setTimeout(hideBanner, 4000);
    }
}

function hideBanner() {
    el("banner").className = "banner hidden";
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
        showBanner(e.message, "error");
    }
}

function renderPresent(list) {
    let html = "";

    for (const entry of list) {
        const pos = STATI.indexOf(entry.status);
        const prev = pos > 0 ? STATI[pos - 1] : null;
        const next = pos < STATI.length - 1 ? STATI[pos + 1] : null;

        html += "<tr>"
            + "<td><strong>" + esc(entry.plate) + "</strong></td>"
            + "<td>" + esc(entry.ownerFirstName) + " " + esc(entry.ownerLastName) + "</td>"
            + "<td>" + esc(entry.brand) + " " + esc(entry.model) + "</td>"
            + "<td>" + formatDate(entry.entryDate) + "</td>"
            + "<td>" + formatDate(entry.workStartDate) + "</td>"
            + "<td>" + formatDate(entry.workEndDate) + "</td>"
            + "<td>" + statoBadge(entry.status) + "</td>"
            + '<td class="actions">'
            + '<button data-action="status" data-id="' + entry.id + '" data-target="' + prev + '"'
            + (prev ? ' title="Torna a ' + prev + '"' : " disabled") + ">&lsaquo; Indietro</button>"
            + '<button data-action="status" data-id="' + entry.id + '" data-target="' + next + '"'
            + (next ? ' title="Vai a ' + next + '"' : " disabled") + ">Avanti &rsaquo;</button>"
            + '<button class="secondary" data-action="edit" data-id="' + entry.id + '">Modifica</button>'
            + '<button class="secondary" data-action="history" data-plate="' + esc(entry.plate) + '">Storia</button>'
            + '<button class="danger" data-action="delete" data-id="' + entry.id + '">Elimina</button>'
            + "</td>"
            + "</tr>";
    }

    el("present-body").innerHTML = html;
    el("present-empty").className = list.length === 0 ? "" : "hidden";
}

// Un solo "ascoltatore" per tutti i pulsanti della tabella
el("present-body").addEventListener("click", function (event) {
    const button = event.target.closest("button");
    if (!button || button.disabled) return;

    const action = button.dataset.action;
    if (action === "status") changeStatus(button.dataset.id, button.dataset.target);
    if (action === "edit") startEdit(button.dataset.id);
    if (action === "history") showHistoryOf(button.dataset.plate);
    if (action === "delete") deleteEntry(button.dataset.id);
});

async function changeStatus(id, newStatus) {
    try {
        await callApi("/api/entries/" + id + "/status", jsonOptions("PUT", {status: newStatus}));
        showBanner("Stato aggiornato: " + newStatus.replace("_", " ") + ".", "ok");
        loadPresent();
    } catch (e) {
        showBanner(e.message, "error");
    }
}

async function deleteEntry(id) {
    if (!confirm("Vuoi davvero eliminare questo ingresso? Verra' cancellato anche il suo storico.")) return;

    try {
        await callApi("/api/entries/" + id, {method: "DELETE"});
        showBanner("Ingresso eliminato.", "ok");
        resetForm();
        loadPresent();
    } catch (e) {
        showBanner(e.message, "error");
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
        el("btn-cancel").className = "secondary";
        el("form-section").scrollIntoView({behavior: "smooth"});
    } catch (e) {
        showBanner(e.message, "error");
    }
}

// Riporta il modulo allo stato "nuovo ingresso"
function resetForm() {
    el("entry-form").reset();
    el("f-id").value = "";
    el("f-plate").readOnly = false;
    el("form-title").textContent = "Nuovo ingresso";
    el("btn-save").textContent = "Salva ingresso";
    el("btn-cancel").className = "secondary hidden";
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
            showBanner("Ingresso modificato.", "ok");
        } else {
            await callApi("/api/entries", jsonOptions("POST", data));
            showBanner("Ingresso registrato.", "ok");
        }
        resetForm();
        loadPresent();
    } catch (e) {
        showBanner(e.message, "error");
    }
});

// ---------- Storia di un veicolo ----------

async function searchHistory() {
    const plate = el("history-plate").value.trim();
    if (plate === "") {
        showBanner("Scrivi una targa da cercare.", "error");
        return;
    }

    try {
        const list = await callApi("/api/vehicles/" + encodeURIComponent(plate) + "/history");
        renderHistory(list);
    } catch (e) {
        el("history-result").innerHTML = "";
        showBanner(e.message, "error");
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
            + " - Fine lavorazione: " + formatDate(entry.workEndDate)
            + " - Ritiro: " + formatDate(entry.pickupDate) + "</p>"
            + "<p><strong>Cambi di stato:</strong></p><ul>";

        for (const change of entry.history) {
            const testo = change.oldStatus === null
                ? "Ingresso registrato come " + change.newStatus.replace("_", " ")
                : change.oldStatus.replace("_", " ") + " &rarr; " + change.newStatus.replace("_", " ");
            html += "<li>" + testo + " (" + formatDateTime(change.changedAt) + ")</li>";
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

el("banner-close").addEventListener("click", hideBanner);
el("btn-refresh").addEventListener("click", loadPresent);
el("present-date").addEventListener("change", loadPresent);

// La data di oggi, nel formato AAAA-MM-GG (e non si puo' scegliere un giorno futuro)
const oggi = new Date().toLocaleDateString("sv-SE");
el("present-date").value = oggi;
el("present-date").max = oggi;
el("f-entry").max = oggi;

loadPresent();
