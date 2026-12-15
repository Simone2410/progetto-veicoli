package officina.web.rest;

import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import officina.service.VehicleEntryService;
import officina.service.model.NewVehicleEntryDTO;
import officina.service.model.StatusChangeDTO;
import officina.service.model.VehicleEntryDTO;

import java.time.LocalDate;
import java.util.List;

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

    @GET
    @Path("/present")
    public Response getPresent(@QueryParam("date") String date) {
        List<VehicleEntryDTO> present = entryService.findPresent(date);
        return Response.ok(present).build();
    }

    // Scarica il file CSV dei veicoli presenti oggi
    @GET
    @Path("/present/csv")
    @Produces("text/csv; charset=UTF-8")
    public Response exportPresentCsv() {
        String csv = entryService.exportPresentCsv();
        return Response.ok(csv)
                .header("Content-Disposition", "attachment; filename=\"veicoli-presenti-" + LocalDate.now() + ".csv\"")
                .build();
    }

    @GET
    @Path("/{id}")
    public Response getEntry(@PathParam("id") Integer id) {
        VehicleEntryDTO entry = entryService.getById(id);
        return Response.ok(entry).build();
    }

    @PUT
    @Path("/{id}")
    public Response updateEntry(@PathParam("id") Integer id, NewVehicleEntryDTO dto) {
        VehicleEntryDTO saved = entryService.update(id, dto);
        return Response.ok(saved).build();
    }

    @DELETE
    @Path("/{id}")
    public Response deleteEntry(@PathParam("id") Integer id) {
        entryService.delete(id);
        return Response.noContent().build();
    }

    @PUT
    @Path("/{id}/status")
    public Response changeStatus(@PathParam("id") Integer id, StatusChangeDTO dto) {
        VehicleEntryDTO updated = entryService.changeStatus(id, dto);
        return Response.ok(updated).build();
    }
}
