package officina.persistence.repository;

import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import jakarta.enterprise.context.ApplicationScoped;
import officina.persistence.entity.VehicleEntry;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@ApplicationScoped
public class VehicleEntryRepository implements PanacheRepositoryBase<VehicleEntry, Integer> {

    // Cerca l'ingresso non ancora ritirato di una targa (ce n'e' al massimo uno)
    public Optional<VehicleEntry> findOpenByPlate(String plate) {
        return find("plate = ?1 AND status <> ?2", plate, VehicleEntry.Status.RITIRATO)
                .firstResultOptional();
    }

    // Tutti gli ingressi di una targa, dal piu' recente
    public List<VehicleEntry> findByPlate(String plate) {
        return list("plate = ?1 ORDER BY entryDate DESC, id DESC", plate);
    }

    // Veicoli in officina nel giorno indicato: entrati entro quel giorno
    // e non ancora ritirati (o ritirati dopo quel giorno)
    public List<VehicleEntry> findPresentOn(LocalDate day) {
        return list("entryDate <= ?1 AND (pickupDate IS NULL OR pickupDate > ?1) ORDER BY entryDate, id", day);
    }
}
