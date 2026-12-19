// Logica della pagina principale (veicoli presenti). Usa le funzioni di common.js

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
    if (action === "delete") deleteEntry(button.dataset.id, button.dataset.plate);
    // "Modifica" e "Storia" aprono le altre pagine, passando l'id o la targa nell'indirizzo
    if (action === "edit") window.location.href = "new-entry.html?id=" + button.dataset.id;
    if (action === "history") window.location.href = "history.html?plate=" + encodeURIComponent(button.dataset.plate);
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
        loadPresent();
    } catch (e) {
        showToast(e.message, "error");
    }
}

el("btn-refresh").addEventListener("click", loadPresent);
el("present-date").addEventListener("change", loadPresent);

// La data di oggi, nel formato AAAA-MM-GG (e non si puo' scegliere un giorno futuro)
const oggi = new Date().toLocaleDateString("sv-SE");
el("present-date").value = oggi;
el("present-date").max = oggi;

// Mostra un'eventuale notifica arrivata da un'altra pagina (es. "Ingresso modificato")
showFlash();
loadPresent();
