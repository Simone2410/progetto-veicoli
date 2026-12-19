// Funzioni usate da tutte le pagine. Va caricato PRIMA del file js della pagina.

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

// Mostra una notifica in alto al centro. tipo: "ok" (verde) oppure "error" (rossa).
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

// Le notifiche spariscono quando si cambia pagina. Per mostrarne una nella pagina
// successiva la salviamo qui (saveFlash) e la pagina nuova la legge (showFlash).
function saveFlash(text, tipo) {
    sessionStorage.setItem("flash", JSON.stringify({text: text, tipo: tipo}));
}

function showFlash() {
    const salvato = sessionStorage.getItem("flash");
    if (!salvato) return;

    sessionStorage.removeItem("flash");
    const messaggio = JSON.parse(salvato);
    showToast(messaggio.text, messaggio.tipo);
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
