package officina.persistence.repository;

import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import jakarta.enterprise.context.ApplicationScoped;
import officina.persistence.entity.VehicleEntry;
import officina.persistence.entity.VehicleStatusHistory;

import java.util.List;

@ApplicationScoped
public class VehicleStatusHistoryRepository implements PanacheRepositoryBase<VehicleStatusHistory, Integer> {

    // Storico di un ingresso, dal cambio piu' vecchio al piu' recente
    public List<VehicleStatusHistory> findByEntry(VehicleEntry entry) {
        return list("vehicleEntry = ?1 ORDER BY changedAt, id", entry);
    }

    // Cancella tutto lo storico di un ingresso (serve prima di cancellare l'ingresso)
    public void deleteByEntry(VehicleEntry entry) {
        delete("vehicleEntry = ?1", entry);
    }
}
