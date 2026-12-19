// Logica della pagina "Nuovo ingresso". Serve anche per modificare un ingresso:
// con ?id=5 nell'indirizzo la pagina carica l'ingresso 5 e lo modifica.
// Usa le funzioni di common.js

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
    } catch (e) {
        // Ingresso non trovato: torniamo all'elenco e mostriamo l'errore li'
        saveFlash(e.message, "error");
        window.location.href = "index.html";
    }
}

// Svuota il modulo
function resetForm() {
    el("entry-form").reset();
    el("f-id").value = "";
}

// "Annulla modifica" riporta all'elenco
el("btn-cancel").addEventListener("click", function () {
    window.location.href = "index.html";
});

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
            // Modifica: salviamo e torniamo all'elenco, dove compare la notifica verde
            await callApi("/api/entries/" + id, jsonOptions("PUT", data));
            saveFlash("Ingresso modificato.", "ok");
            window.location.href = "index.html";
        } else {
            // Nuovo ingresso: restiamo qui, cosi' si puo' registrare un'altra auto
            await callApi("/api/entries", jsonOptions("POST", data));
            showToast("Ingresso registrato.", "ok");
            resetForm();
        }
    } catch (e) {
        showToast(e.message, "error");
    }
});

// La data di ingresso non puo' essere nel futuro
el("f-entry").max = new Date().toLocaleDateString("sv-SE");

// Se nell'indirizzo c'e' ?id=5 siamo in modifica
const editId = new URLSearchParams(window.location.search).get("id");
if (editId) {
    startEdit(editId);
}
