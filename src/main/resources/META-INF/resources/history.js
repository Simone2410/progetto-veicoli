// Logica della pagina "Storico". Usa le funzioni di common.js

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

// Se nell'indirizzo c'e' ?plate=AB123CD (arrivando dal pulsante "Storia"), cerca subito
const plateFromUrl = new URLSearchParams(window.location.search).get("plate");
if (plateFromUrl) {
    el("history-plate").value = plateFromUrl;
    searchHistory();
}
