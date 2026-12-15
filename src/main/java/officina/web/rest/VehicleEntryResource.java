package officina.web.rest;

import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import officina.service.VehicleEntryService;
import officina.service.model.NewVehicleEntryDTO;
import officina.service.model.VehicleEntryDTO;

@Path("/api/entries")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class VehicleEntryResource {

    private final VehicleEntryService entryService;

    public VehicleEntryResource(VehicleEntryService entryService) {
        this.entryService = entryService;
    }

    @POST
    public Response createEntry(NewVehicleEntryDTO dto) {
        VehicleEntryDTO created = entryService.create(dto);
        return Response.status(Response.Status.CREATED).entity(created).build();
    }
}
