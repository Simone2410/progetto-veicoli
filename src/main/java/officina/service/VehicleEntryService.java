package officina.service;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.ClientErrorException;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.core.Response;
import officina.persistence.entity.VehicleEntry;
import officina.persistence.entity.VehicleStatusHistory;
import officina.persistence.repository.VehicleEntryRepository;
import officina.persistence.repository.VehicleStatusHistoryRepository;
import officina.service.model.NewVehicleEntryDTO;
import officina.service.model.StatusChangeDTO;
import officina.service.model.VehicleEntryDTO;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;

@ApplicationScoped
public class VehicleEntryService {

    private final VehicleEntryRepository entryRepository;
    private final VehicleStatusHistoryRepository historyRepository;

    public VehicleEntryService(VehicleEntryRepository entryRepository,
                               VehicleStatusHistoryRepository historyRepository) {
        this.entryRepository = entryRepository;
        this.historyRepository = historyRepository;
    }

    @Transactional
    public VehicleEntryDTO create(NewVehicleEntryDTO dto) {
        validateData(dto);

        String plate = normalizePlate(dto.getPlate());
        if (!plate.matches("[A-Z]{2}[0-9]{3}[A-Z]{2}")) {
            throw new BadRequestException("La targa non è valida (formato italiano, es. AB123CD).");
        }

        // Una targa non puo' entrare di nuovo se l'ingresso precedente non e' stato ritirato
        if (entryRepository.findOpenByPlate(plate).isPresent()) {
            throw new ClientErrorException("Questo veicolo è già in officina e non è stato ancora ritirato.",
                    Response.Status.CONFLICT);
        }

        // Se la data di ingresso non c'e', usiamo oggi
        LocalDate entryDate = dto.getEntryDate() != null ? dto.getEntryDate() : LocalDate.now();
        if (entryDate.isAfter(LocalDate.now())) {
            throw new BadRequestException("La data di ingresso non può essere nel futuro.");
        }

        VehicleEntry entry = new VehicleEntry();
        entry.setPlate(plate);
        entry.setOwnerFirstName(dto.getOwnerFirstName().strip());
        entry.setOwnerLastName(dto.getOwnerLastName().strip());
        entry.setOwnerPhone(cleanOptional(dto.getOwnerPhone()));
        entry.setOwnerEmail(cleanOptional(dto.getOwnerEmail()));
        entry.setBrand(dto.getBrand().strip());
        entry.setModel(dto.getModel().strip());
        entry.setProductionYear(dto.getProductionYear());
        entry.setEntryDate(entryDate);
        entry.setStatus(VehicleEntry.Status.ARRIVATO);
        entryRepository.persist(entry);

        // Prima riga dello storico: prima non c'era nessuno stato
        saveHistory(entry, null, VehicleEntry.Status.ARRIVATO);

        return toDTO(entry);
    }

    // Modifica i dati di proprietario e veicolo. La targa e lo stato non si cambiano da qui.
    @Transactional
    public VehicleEntryDTO update(Integer id, NewVehicleEntryDTO dto) {
        VehicleEntry entry = findEntry(id);

        validateData(dto);

        if (!normalizePlate(dto.getPlate()).equals(entry.getPlate())) {
            throw new BadRequestException("La targa non si può modificare. Se è sbagliata, cancella l'ingresso e registralo di nuovo.");
        }

        // La data di ingresso si cambia solo se arriva nella richiesta
        if (dto.getEntryDate() != null) {
            if (dto.getEntryDate().isAfter(LocalDate.now())) {
                throw new BadRequestException("La data di ingresso non può essere nel futuro.");
            }
            if (entry.getWorkStartDate() != null && dto.getEntryDate().isAfter(entry.getWorkStartDate())) {
                throw new BadRequestException("La data di ingresso non può essere dopo l'inizio lavorazione.");
            }
            entry.setEntryDate(dto.getEntryDate());
        }

        entry.setOwnerFirstName(dto.getOwnerFirstName().strip());
        entry.setOwnerLastName(dto.getOwnerLastName().strip());
        entry.setOwnerPhone(cleanOptional(dto.getOwnerPhone()));
        entry.setOwnerEmail(cleanOptional(dto.getOwnerEmail()));
        entry.setBrand(dto.getBrand().strip());
        entry.setModel(dto.getModel().strip());
        entry.setProductionYear(dto.getProductionYear());

        return toDTO(entry);
    }

    // Cancella l'ingresso e il suo storico. Prima lo storico, perche' dipende dall'ingresso.
    @Transactional
    public void delete(Integer id) {
        VehicleEntry entry = findEntry(id);

        historyRepository.deleteByEntry(entry);
        entryRepository.delete(entry);
    }

    @Transactional
    public VehicleEntryDTO getById(Integer id) {
        VehicleEntry entry = findEntry(id);
        return toDTO(entry);
    }

    // Storia di un veicolo: tutti i suoi ingressi (dal piu' recente), ognuno con i cambi di stato
    @Transactional
    public List<VehicleEntryDTO> getHistoryByPlate(String plate) {
        List<VehicleEntry> entries = entryRepository.findByPlate(normalizePlate(plate));
        if (entries.isEmpty()) {
            throw new NotFoundException("Nessun ingresso trovato per questa targa.");
        }
        return toDTOList(entries);
    }

    // Veicoli presenti in officina nel giorno indicato (formato AAAA-MM-GG). Senza data: oggi.
    @Transactional
    public List<VehicleEntryDTO> findPresent(String dateText) {
        LocalDate day = LocalDate.now();
        if (!isBlank(dateText)) {
            try {
                day = LocalDate.parse(dateText.strip());
            } catch (DateTimeParseException e) {
                throw new BadRequestException("La data non è valida. Usa il formato AAAA-MM-GG, es. 2026-12-15.");
            }
        }
        if (day.isAfter(LocalDate.now())) {
            throw new BadRequestException("La data non può essere nel futuro.");
        }
        return toDTOList(entryRepository.findPresentOn(day));
    }

    private List<VehicleEntryDTO> toDTOList(List<VehicleEntry> entries) {
        List<VehicleEntryDTO> result = new ArrayList<>();
        for (VehicleEntry entry : entries) {
            result.add(toDTO(entry));
        }
        return result;
    }

    // Elenco dei veicoli presenti oggi in formato CSV (separatore ";", si apre in Excel)
    @Transactional
    public String exportPresentCsv() {
        List<VehicleEntry> present = entryRepository.findPresentOn(LocalDate.now());

        // Il carattere ﻿ all'inizio serve a Excel per leggere bene gli accenti
        StringBuilder csv = new StringBuilder("﻿");
        csv.append("Targa;Nome;Cognome;Telefono;Email;Marca;Modello;Anno;Data ingresso;Inizio lavorazione;Fine lavorazione;Stato\n");

        for (VehicleEntry e : present) {
            csv.append(csvField(e.getPlate())).append(';')
               .append(csvField(e.getOwnerFirstName())).append(';')
               .append(csvField(e.getOwnerLastName())).append(';')
               .append(csvField(e.getOwnerPhone())).append(';')
               .append(csvField(e.getOwnerEmail())).append(';')
               .append(csvField(e.getBrand())).append(';')
               .append(csvField(e.getModel())).append(';')
               .append(e.getProductionYear() != null ? e.getProductionYear() : "").append(';')
               .append(csvDate(e.getEntryDate())).append(';')
               .append(csvDate(e.getWorkStartDate())).append(';')
               .append(csvDate(e.getWorkEndDate())).append(';')
               .append(e.getStatus())
               .append('\n');
        }
        return csv.toString();
    }

    // Se il testo contiene ; o virgolette o a capo, lo mettiamo tra virgolette
    private String csvField(String text) {
        if (text == null) return "";
        if (text.contains(";") || text.contains("\"") || text.contains("\n") || text.contains("\r")) {
            return "\"" + text.replace("\"", "\"\"") + "\"";
        }
        return text;
    }

    // Date nel formato italiano (15/12/2026), che Excel riconosce
    private String csvDate(LocalDate date) {
        if (date == null) return "";
        return date.format(DateTimeFormatter.ofPattern("dd/MM/yyyy"));
    }

    // Si puo' andare solo allo stato dopo o a quello prima. Le date le mette il sistema.
    @Transactional
    public VehicleEntryDTO changeStatus(Integer id, StatusChangeDTO dto) {
        VehicleEntry entry = findEntry(id);

        if (isBlank(dto.getStatus())) {
            throw new BadRequestException("Lo stato è obbligatorio.");
        }

        VehicleEntry.Status newStatus;
        try {
            newStatus = VehicleEntry.Status.valueOf(dto.getStatus().strip().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Stato non valido. Gli stati possibili sono: ARRIVATO, ACCETTATO, IN_LAVORAZIONE, PRONTO, RITIRATO.");
        }

        VehicleEntry.Status oldStatus = entry.getStatus();

        // La posizione nell'enum dice di quanti passi ci muoviamo: +1 avanti, -1 indietro
        int step = newStatus.ordinal() - oldStatus.ordinal();
        if (step != 1 && step != -1) {
            throw new BadRequestException("Dallo stato " + oldStatus
                    + " si può passare solo allo stato successivo o a quello precedente.");
        }

        if (step == 1) {
            // Avanti: scriviamo la data di oggi per il nuovo stato
            setStatusDate(entry, newStatus, LocalDate.now());
        } else {
            // Indietro da RITIRATO: la targa non deve avere un altro ingresso aperto
            if (oldStatus == VehicleEntry.Status.RITIRATO
                    && entryRepository.findOpenByPlate(entry.getPlate()).isPresent()) {
                throw new ClientErrorException("Non si può tornare indietro: questa targa ha già un altro ingresso in officina.",
                        Response.Status.CONFLICT);
            }
            // Indietro: cancelliamo la data dello stato che lasciamo
            setStatusDate(entry, oldStatus, null);
        }

        entry.setStatus(newStatus);
        saveHistory(entry, oldStatus, newStatus);

        return toDTO(entry);
    }

    // Collega ogni stato alla sua data. ARRIVATO e ACCETTATO non hanno una data.
    private void setStatusDate(VehicleEntry entry, VehicleEntry.Status status, LocalDate date) {
        switch (status) {
            case IN_LAVORAZIONE -> entry.setWorkStartDate(date);
            case PRONTO -> entry.setWorkEndDate(date);
            case RITIRATO -> entry.setPickupDate(date);
            default -> { }
        }
    }

    // Cerca un ingresso per id: se non esiste, errore 404
    private VehicleEntry findEntry(Integer id) {
        return entryRepository.findByIdOptional(id)
                .orElseThrow(() -> new NotFoundException("Ingresso non trovato."));
    }

    // Controlli sui dati obbligatori e sui formati (la targa e la data si controllano a parte)
    private void validateData(NewVehicleEntryDTO dto) {
        if (isBlank(dto.getPlate()))          throw new BadRequestException("La targa è obbligatoria.");
        if (isBlank(dto.getOwnerFirstName())) throw new BadRequestException("Il nome del proprietario è obbligatorio.");
        if (isBlank(dto.getOwnerLastName()))  throw new BadRequestException("Il cognome del proprietario è obbligatorio.");
        if (isBlank(dto.getBrand()))          throw new BadRequestException("La marca è obbligatoria.");
        if (isBlank(dto.getModel()))          throw new BadRequestException("Il modello è obbligatorio.");

        if (!isBlank(dto.getOwnerEmail())
                && !dto.getOwnerEmail().strip().matches("[^@\\s]+@[^@\\s]+\\.[^@\\s]+")) {
            throw new BadRequestException("L'email non è valida.");
        }

        Integer year = dto.getProductionYear();
        if (year != null && (year < 1900 || year > LocalDate.now().getYear())) {
            throw new BadRequestException("L'anno di produzione deve essere tra 1900 e " + LocalDate.now().getYear() + ".");
        }
    }

    // Maiuscolo e senza spazi: "ab 123 cd" diventa "AB123CD"
    private String normalizePlate(String plate) {
        return plate.replaceAll("\\s", "").toUpperCase();
    }

    private void saveHistory(VehicleEntry entry, VehicleEntry.Status oldStatus, VehicleEntry.Status newStatus) {
        VehicleStatusHistory history = new VehicleStatusHistory();
        history.setVehicleEntry(entry);
        history.setOldStatus(oldStatus);
        history.setNewStatus(newStatus);
        history.setChangedAt(LocalDateTime.now());
        historyRepository.persist(history);
    }

    private VehicleEntryDTO toDTO(VehicleEntry entry) {
        List<VehicleStatusHistory> historyRows = historyRepository.findByEntry(entry);
        return VehicleEntryDTO.from(entry, historyRows);
    }

    private boolean isBlank(String text) {
        return text == null || text.isBlank();
    }

    // Per i campi facoltativi: se e' vuoto salviamo null
    private String cleanOptional(String text) {
        return isBlank(text) ? null : text.strip();
    }
}
