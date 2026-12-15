package officina.service.model;

import officina.persistence.entity.VehicleEntry;
import officina.persistence.entity.VehicleStatusHistory;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

// Un ingresso in officina, come lo restituiamo al client
public class VehicleEntryDTO {

    private int id;
    private String plate;
    private String ownerFirstName;
    private String ownerLastName;
    private String ownerPhone;
    private String ownerEmail;
    private String brand;
    private String model;
    private Integer productionYear;
    private LocalDate entryDate;
    private LocalDate workStartDate;
    private LocalDate workEndDate;
    private LocalDate pickupDate;
    private VehicleEntry.Status status;
    private List<StatusHistoryDTO> history;

    public VehicleEntryDTO() {
    }

    public static VehicleEntryDTO from(VehicleEntry entry, List<VehicleStatusHistory> historyRows) {
        VehicleEntryDTO dto = new VehicleEntryDTO();
        dto.setId(entry.getId());
        dto.setPlate(entry.getPlate());
        dto.setOwnerFirstName(entry.getOwnerFirstName());
        dto.setOwnerLastName(entry.getOwnerLastName());
        dto.setOwnerPhone(entry.getOwnerPhone());
        dto.setOwnerEmail(entry.getOwnerEmail());
        dto.setBrand(entry.getBrand());
        dto.setModel(entry.getModel());
        dto.setProductionYear(entry.getProductionYear());
        dto.setEntryDate(entry.getEntryDate());
        dto.setWorkStartDate(entry.getWorkStartDate());
        dto.setWorkEndDate(entry.getWorkEndDate());
        dto.setPickupDate(entry.getPickupDate());
        dto.setStatus(entry.getStatus());

        List<StatusHistoryDTO> history = new ArrayList<>();
        for (VehicleStatusHistory row : historyRows) {
            history.add(StatusHistoryDTO.from(row));
        }
        dto.setHistory(history);

        return dto;
    }

    public int getId() { return id; }
    public void setId(int id) { this.id = id; }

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

    public VehicleEntry.Status getStatus() { return status; }
    public void setStatus(VehicleEntry.Status status) { this.status = status; }

    public List<StatusHistoryDTO> getHistory() { return history; }
    public void setHistory(List<StatusHistoryDTO> history) { this.history = history; }
}
