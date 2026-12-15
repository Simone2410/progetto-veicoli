package officina.service.model;

import officina.persistence.entity.VehicleEntry;
import officina.persistence.entity.VehicleStatusHistory;

import java.time.LocalDateTime;

// Una riga dello storico dei cambi di stato
public class StatusHistoryDTO {

    private VehicleEntry.Status oldStatus;
    private VehicleEntry.Status newStatus;
    private LocalDateTime changedAt;

    public StatusHistoryDTO(VehicleEntry.Status oldStatus, VehicleEntry.Status newStatus, LocalDateTime changedAt) {
        this.oldStatus = oldStatus;
        this.newStatus = newStatus;
        this.changedAt = changedAt;
    }

    public static StatusHistoryDTO from(VehicleStatusHistory history) {
        return new StatusHistoryDTO(
                history.getOldStatus(),
                history.getNewStatus(),
                history.getChangedAt()
        );
    }

    public VehicleEntry.Status getOldStatus() { return oldStatus; }
    public void setOldStatus(VehicleEntry.Status oldStatus) { this.oldStatus = oldStatus; }

    public VehicleEntry.Status getNewStatus() { return newStatus; }
    public void setNewStatus(VehicleEntry.Status newStatus) { this.newStatus = newStatus; }

    public LocalDateTime getChangedAt() { return changedAt; }
    public void setChangedAt(LocalDateTime changedAt) { this.changedAt = changedAt; }
}
