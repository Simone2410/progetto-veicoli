package officina.persistence.entity;

import jakarta.persistence.*;

import java.time.LocalDate;

@Entity
@Table(name = "vehicle_entry")
public class VehicleEntry {

    // Gli stati nell'ordine in cui avviene la lavorazione
    public enum Status {
        ARRIVATO, ACCETTATO, IN_LAVORAZIONE, PRONTO, RITIRATO
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String plate;

    @Column(name = "owner_first_name", columnDefinition = "TEXT", nullable = false)
    private String ownerFirstName;

    @Column(name = "owner_last_name", columnDefinition = "TEXT", nullable = false)
    private String ownerLastName;

    @Column(name = "owner_phone", columnDefinition = "TEXT")
    private String ownerPhone;

    @Column(name = "owner_email", columnDefinition = "TEXT")
    private String ownerEmail;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String brand;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String model;

    @Column(name = "production_year")
    private Integer productionYear;

    @Column(name = "entry_date", nullable = false)
    private LocalDate entryDate;

    @Column(name = "work_start_date")
    private LocalDate workStartDate;

    @Column(name = "work_end_date")
    private LocalDate workEndDate;

    @Column(name = "pickup_date")
    private LocalDate pickupDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status = Status.ARRIVATO;

    public VehicleEntry() {
    }

    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }

    public String getPlate() { return plate; }
    public void setPlate(String plate) { this.plate = plate; }

    public String getOwnerFirstName() { return ownerFirstName; }
    public void setOwnerFirstName(String ownerFirstName) { this.ownerFirstName = ownerFirstName; }

    public String getOwnerLastName() { return ownerLastName; }
    public void setOwnerLastName(String ownerLastName) { this.ownerLastName = ownerLastName; }

    public String getOwnerPhone() { return ownerPhone; }
    public void setOwnerPhone(String ownerPhone) { this.ownerPhone = ownerPhone; }

    public String getOwnerEmail() { return ownerEmail; }
    public void setOwnerEmail(String ownerEmail) { this.ownerEmail = ownerEmail; }

    public String getBrand() { return brand; }
    public void setBrand(String brand) { this.brand = brand; }

    public String getModel() { return model; }
    public void setModel(String model) { this.model = model; }

    public Integer getProductionYear() { return productionYear; }
    public void setProductionYear(Integer productionYear) { this.productionYear = productionYear; }

    public LocalDate getEntryDate() { return entryDate; }
    public void setEntryDate(LocalDate entryDate) { this.entryDate = entryDate; }

    public LocalDate getWorkStartDate() { return workStartDate; }
    public void setWorkStartDate(LocalDate workStartDate) { this.workStartDate = workStartDate; }

    public LocalDate getWorkEndDate() { return workEndDate; }
    public void setWorkEndDate(LocalDate workEndDate) { this.workEndDate = workEndDate; }

    public LocalDate getPickupDate() { return pickupDate; }
    public void setPickupDate(LocalDate pickupDate) { this.pickupDate = pickupDate; }

    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }
}
