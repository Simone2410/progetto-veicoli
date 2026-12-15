package officina.service.model;

// Richiesta di cambio stato: contiene solo il nuovo stato (es. "ACCETTATO")
public class StatusChangeDTO {

    private String status;

    public StatusChangeDTO() {
    }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
