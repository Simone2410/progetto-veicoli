package officina.persistence.entity;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "vehicle_status_history")
public class VehicleStatusHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne
    @JoinColumn(name = "vehicle_entry_id", nullable = false)
    private VehicleEntry vehicleEntry;

    // Vuoto alla creazione dell'ingresso (non c'era uno stato prima)
    @Enumerated(EnumType.STRING)
    @Column(name = "old_status")
    private VehicleEntry.Status oldStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "new_status", nullable = false)
    private VehicleEntry.Status newStatus;

    @Column(name = "changed_at", nullable = false)
    private LocalDateTime changedAt;

    public VehicleStatusHistory() {
    }

    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }

    public VehicleEntry getVehicleEntry() { return vehicleEntry; }
    public void setVehicleEntry(VehicleEntry vehicleEntry) { this.vehicleEntry = vehicleEntry; }

    public VehicleEntry.Status getOldStatus() { return oldStatus; }
    public void setOldStatus(VehicleEntry.Status oldStatus) { this.oldStatus = oldStatus; }

    public VehicleEntry.Status getNewStatus() { return newStatus; }
    public void setNewStatus(VehicleEntry.Status newStatus) { this.newStatus = newStatus; }

    public LocalDateTime getChangedAt() { return changedAt; }
    public void setChangedAt(LocalDateTime changedAt) { this.changedAt = changedAt; }
}
