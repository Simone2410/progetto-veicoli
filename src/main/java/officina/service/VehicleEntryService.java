package officina.service;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.ClientErrorException;
import jakarta.ws.rs.core.Response;
import officina.persistence.entity.VehicleEntry;
import officina.persistence.entity.VehicleStatusHistory;
import officina.persistence.repository.VehicleEntryRepository;
import officina.persistence.repository.VehicleStatusHistoryRepository;
import officina.service.model.NewVehicleEntryDTO;
import officina.service.model.VehicleEntryDTO;

import java.time.LocalDate;
import java.time.LocalDateTime;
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
