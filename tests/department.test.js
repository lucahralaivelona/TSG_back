import request from "supertest";
import mongoose from "mongoose";
import app from "../server.js";
import Department from "../models/department.js";

describe("CRUD Department API", () => {
  let departmentId = null;

  // Connexion DB locale
  beforeAll(async () => {
    const mongoTestUri = "mongodb://127.0.0.1:27017/gestion_presence";
    await mongoose.connect(mongoTestUri);
  });

  // Réinitialisation + création d’un département avant chaque test
  beforeEach(async () => {
    await Department.deleteMany();

    const dep = await Department.create({
      name: "Informatique",
      description: "Gère les systèmes et réseaux"
    });

    departmentId = dep._id.toString();
  });

  // Fermeture DB
  afterAll(async () => {
    await mongoose.connection.close();
  });

  // ➤ GET : Tous les départements
  test("GET /api/departments - Récupérer tous les départements", async () => {
    const res = await request(app).get("/api/departments");

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  // ➤ POST : Créer un département
  test("POST /api/departments - Créer un département", async () => {
    const res = await request(app)
      .post("/api/departments")
      .send({
        name: "RH",
        description: "Gestion du personnel"
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.name).toBe("RH");
    expect(res.body.description).toBe("Gestion du personnel");
  });

  // ➤ GET : Récupérer un département par ID
  test("GET /api/departments/:id - Récupérer un département par ID", async () => {
    const res = await request(app).get(`/api/departments/${departmentId}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.name).toBe("Informatique");
  });

  // ➤ PUT : Modifier un département
  test("PUT /api/departments/:id - Modifier un département", async () => {
    const res = await request(app)
      .put(`/api/departments/${departmentId}`)
      .send({
        name: "IT",
        description: "Services informatiques"
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.name).toBe("IT");
    expect(res.body.description).toBe("Services informatiques");
  });

  // ➤ DELETE : Supprimer un département
  /* test("DELETE /api/departments/:id - Supprimer un département", async () => {
    const res = await request(app).delete(`/api/departments/${departmentId}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("Department deleted");
  }); */
});
