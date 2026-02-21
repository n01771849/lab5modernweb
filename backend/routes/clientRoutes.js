import express from "express";
import {
  renderHome,
  renderClientsList,
  renderClientDetails,
  renderCreateClientForm,
  createClientSSR,
  renderEditClientForm,
  updateClientSSR,
  renderDeleteClientConfirm,
  deleteClientSSR,
  apiGetClients,
  apiGetClientById,
  apiCreateClient,
  apiUpdateClient,
  apiDeleteClient
} from "../controllers/clientController.js";

const router = express.Router();

// SSR routes
router.get("/", renderHome);
router.get("/clients", renderClientsList);
router.get("/clients/new", renderCreateClientForm);
router.post("/clients", createClientSSR);
router.get("/clients/:id", renderClientDetails);
router.get("/clients/:id/edit", renderEditClientForm);
router.post("/clients/:id", updateClientSSR);
router.get("/clients/:id/delete", renderDeleteClientConfirm);
router.post("/clients/:id/delete", deleteClientSSR);

// API routes (AngularJS-ready)
router.get("/api/clients", apiGetClients);
router.get("/api/clients/:id", apiGetClientById);
router.post("/api/clients", apiCreateClient);
router.put("/api/clients/:id", apiUpdateClient);
router.delete("/api/clients/:id", apiDeleteClient);

export default router;
