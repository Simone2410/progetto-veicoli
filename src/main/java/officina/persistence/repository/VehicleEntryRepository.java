package officina.persistence.repository;

import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import jakarta.enterprise.context.ApplicationScoped;
import officina.persistence.entity.VehicleEntry;

import java.util.Optional;

@ApplicationScoped
public class VehicleEntryRepository implements PanacheRepositoryBase<VehicleEntry, Integer> {

    // Cerca l'ingresso non ancora ritirato di una targa (ce n'e' al massimo uno)
    public Optional<VehicleEntry> findOpenByPlate(String plate) {
        return find("plate = ?1 AND status <> ?2", plate, VehicleEntry.Status.RITIRATO)
                .firstResultOptional();
    }
}
