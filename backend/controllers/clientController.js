import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

// ES module __dirname replacement (for controllers folder)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataPath = path.join(__dirname, "..", "data", "clients.json");

const loadClients = () => {
  const raw = fs.readFileSync(dataPath, "utf-8");
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : [];
};

const saveClients = (clients) => {
  fs.writeFileSync(dataPath, JSON.stringify(clients, null, 2), "utf-8");
};

const findClientById = (clients, id) =>
  clients.find((c) => String(c.id) === String(id));

const nextClientId = (clients) => {
  const maxId = clients.reduce((max, c) => {
    const n = Number(c.id);
    return Number.isFinite(n) ? Math.max(max, n) : max;
  }, 100);
  return maxId + 1;
};

const normalizeRisk = (riskCategory) => {
  const v = String(riskCategory || "").trim();
  if (["Low", "Medium", "High"].includes(v)) return v;
  return "";
};

const validateClientPayload = ({ fullName, email, riskCategory }) => {
  const errors = {};

  const name = String(fullName || "").trim();
  const mail = String(email || "").trim();
  const risk = normalizeRisk(riskCategory);

  if (!name) errors.fullName = "Full name is required.";

  // Simple email check (good enough for a lab)
  if (!mail) errors.email = "Email is required.";
  else if (!/^\S+@\S+\.\S+$/.test(mail)) errors.email = "Please enter a valid email address.";

  if (!risk) errors.riskCategory = "Risk category must be Low, Medium, or High.";

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    cleaned: { fullName: name, email: mail, riskCategory: risk }
  };
};

// SSR: Home
export const renderHome = (req, res) => {
  res.render("pages/home", {
    pageTitle: "Home",
    message:
      "This portal demonstrates dynamic server-side rendering using EJS layouts and partials. JSON APIs are available for an AngularJS frontend that will be added later.",
    now: new Date().toLocaleString()
  });
};

// SSR: Clients list
export const renderClientsList = (req, res) => {
  const clients = loadClients();

  res.render("pages/clients", {
    pageTitle: "Clients",
    clients,
    totalClients: clients.length,
    now: new Date().toLocaleString()
  });
};

// SSR: Client details
export const renderClientDetails = (req, res) => {
  const clients = loadClients();
  const clientt = findClientById(clients, req.params.id);

  if (!clientt) {
    return res.status(404).render("pages/home", {
      pageTitle: "Client Not Found",
      message: `No client record found for id: ${req.params.id}`,
      now: new Date().toLocaleString()
    });
  }

  res.render("pages/clientDetails", {
    pageTitle: "Client Profile",
    clientt,
    now: new Date().toLocaleString()
  });
};

// SSR: Create form
export const renderCreateClientForm = (req, res) => {
  res.render("pages/clientCreate", {
    pageTitle: "Add Client",
    errors: {},
    form: { fullName: "", email: "", riskCategory: "Low" },
    now: new Date().toLocaleString()
  });
};

// SSR: Create action
export const createClientSSR = (req, res) => {
  const { isValid, errors, cleaned } = validateClientPayload(req.body);

  if (!isValid) {
    return res.status(400).render("pages/clientCreate", {
      pageTitle: "Add Client",
      errors,
      form: { ...req.body, riskCategory: normalizeRisk(req.body.riskCategory) || "Low" },
      now: new Date().toLocaleString()
    });
  }

  const clients = loadClients();
  const newClient = {
    id: nextClientId(clients),
    ...cleaned,
    createdDate: new Date().toISOString().slice(0, 10)
  };

  clients.push(newClient);
  saveClients(clients);

  return res.redirect(`/clients/${newClient.id}`);
};

// SSR: Edit form
export const renderEditClientForm = (req, res) => {
  const clients = loadClients();
  const clientt = findClientById(clients, req.params.id);

  if (!clientt) {
    return res.status(404).render("pages/home", {
      pageTitle: "Client Not Found",
      message: `No client record found for id: ${req.params.id}`,
      now: new Date().toLocaleString()
    });
  }

  res.render("pages/clientEdit", {
    pageTitle: "Edit Client",
    errors: {},
    clientt,
    now: new Date().toLocaleString()
  });
};

// SSR: Update action
export const updateClientSSR = (req, res) => {
  const clients = loadClients();
  const clientt = findClientById(clients, req.params.id);

  if (!clientt) {
    return res.status(404).render("pages/home", {
      pageTitle: "Client Not Found",
      message: `No client record found for id: ${req.params.id}`,
      now: new Date().toLocaleString()
    });
  }

  const { isValid, errors, cleaned } = validateClientPayload(req.body);

  if (!isValid) {
    return res.status(400).render("pages/clientEdit", {
      pageTitle: "Edit Client",
      errors,
      clientt: { ...clientt, ...req.body, riskCategory: normalizeRisk(req.body.riskCategory) || clientt.riskCategory },
      now: new Date().toLocaleString()
    });
  }

  clientt.fullName = cleaned.fullName;
  clientt.email = cleaned.email;
  clientt.riskCategory = cleaned.riskCategory;

  saveClients(clients);
  return res.redirect(`/clients/${clientt.id}`);
};

// SSR: Delete confirmation page
export const renderDeleteClientConfirm = (req, res) => {
  const clients = loadClients();
  const clientt = findClientById(clients, req.params.id);

  if (!clientt) {
    return res.status(404).render("pages/home", {
      pageTitle: "Client Not Found",
      message: `No client record found for id: ${req.params.id}`,
      now: new Date().toLocaleString()
    });
  }

  res.render("pages/clientDelete", {
    pageTitle: "Delete Client",
    clientt,
    now: new Date().toLocaleString()
  });
};

// SSR: Delete action
export const deleteClientSSR = (req, res) => {
  const clients = loadClients();
  const idx = clients.findIndex((c) => String(c.id) === String(req.params.id));

  if (idx === -1) {
    return res.status(404).render("pages/home", {
      pageTitle: "Client Not Found",
      message: `No client record found for id: ${req.params.id}`,
      now: new Date().toLocaleString()
    });
  }

  clients.splice(idx, 1);
  saveClients(clients);
  return res.redirect("/clients");
};

// API: all clients
export const apiGetClients = (req, res) => {
  const clients = loadClients();
  res.json({ total: clients.length, clients });
};

// API: client by id
export const apiGetClientById = (req, res) => {
  const clients = loadClients();
  const clientt = findClientById(clients, req.params.id);

  if (!clientt) {
    return res.status(404).json({ error: "Client Not Found", id: req.params.id });
  }

  res.json({ clientt });
};

// API: create
export const apiCreateClient = (req, res) => {
  const { isValid, errors, cleaned } = validateClientPayload(req.body);
  if (!isValid) return res.status(400).json({ error: "Validation failed", errors });

  const clients = loadClients();
  const newClient = {
    id: nextClientId(clients),
    ...cleaned,
    createdDate: new Date().toISOString().slice(0, 10)
  };

  clients.push(newClient);
  saveClients(clients);
  return res.status(201).json({ clientt: newClient });
};

// API: update
export const apiUpdateClient = (req, res) => {
  const clients = loadClients();
  const clientt = findClientById(clients, req.params.id);

  if (!clientt) {
    return res.status(404).json({ error: "Client Not Found", id: req.params.id });
  }

  const { isValid, errors, cleaned } = validateClientPayload(req.body);
  if (!isValid) return res.status(400).json({ error: "Validation failed", errors });

  clientt.fullName = cleaned.fullName;
  clientt.email = cleaned.email;
  clientt.riskCategory = cleaned.riskCategory;

  saveClients(clients);
  return res.json({ clientt });
};

// API: delete
export const apiDeleteClient = (req, res) => {
  const clients = loadClients();
  const idx = clients.findIndex((c) => String(c.id) === String(req.params.id));

  if (idx === -1) {
    return res.status(404).json({ error: "Client Not Found", id: req.params.id });
  }

  const removed = clients.splice(idx, 1)[0];
  saveClients(clients);
  return res.json({ deleted: true, clientt: removed });
};
