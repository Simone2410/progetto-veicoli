package officina.resource;

import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import officina.service.VehicleEntryService;
import officina.service.model.VehicleEntryDTO;

import java.util.List;

@Path("/api/vehicles")
@Produces(MediaType.APPLICATION_JSON)
public class VehicleResource {

    private final VehicleEntryService entryService;

    public VehicleResource(VehicleEntryService entryService) {
        this.entryService = entryService;
    }

    @GET
    @Path("/{plate}/history")
    public Response getHistory(@PathParam("plate") String plate) {
        List<VehicleEntryDTO> history = entryService.getHistoryByPlate(plate);
        return Response.ok(history).build();
    }
}
