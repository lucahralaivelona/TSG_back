import request from "supertest";
import mongoose from "mongoose";
import app from "../server.js";
import Shift from "../models/shift.js";

describe("CRUD Shift API", () => {
  let shiftId = null;

  // Connexion MongoDB
  beforeAll(async () => {
    const mongoTestUri = "mongodb://127.0.0.1:27017/gestion_presence";
    await mongoose.connect(mongoTestUri);
  });

  // Réinitialiser & créer une entrée avant chaque test
  beforeEach(async () => {
    await Shift.deleteMany();

    const shift = await Shift.create({
      name: "Shift Matin",
      startTime: "08:00",
      endTime: "12:00",
      description: "Quart de travail du matin"
    });

    shiftId = shift._id.toString();
  });

  // Fermer la base
  afterAll(async () => {
    await mongoose.connection.close();
  });

  // ➤ GET : Tous les shifts
  test("GET /api/shifts - Récupérer tous les shifts", async () => {
    const res = await request(app).get("/api/shifts");

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  // ➤ POST : Créer un shift
  test("POST /api/shifts - Créer un shift", async () => {
    const res = await request(app)
      .post("/api/shifts")
      .send({
        name: "Shift Soir",
        startTime: "16:00",
        endTime: "22:00",
        description: "Quart du soir"
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.name).toBe("Shift Soir");
    expect(res.body.startTime).toBe("16:00");
  });

  // ➤ GET : Récupérer un shift par ID
  test("GET /api/shifts/:id - Récupérer un shift par ID", async () => {
    const res = await request(app).get(`/api/shifts/${shiftId}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.name).toBe("Shift Matin");
  });

  // ➤ PUT : Modifier un shift
  test("PUT /api/shifts/:id - Modifier un shift", async () => {
    const res = await request(app)
      .put(`/api/shifts/${shiftId}`)
      .send({
        name: "Shift Modifié",
        startTime: "09:00",
        endTime: "13:00",
        description: "Shift mis à jour"
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.name).toBe("Shift Modifié");
    expect(res.body.startTime).toBe("09:00");
  });

  /* // ➤ DELETE : Supprimer un shift
  test("DELETE /api/shifts/:id - Supprimer un shift", async () => {
    const res = await request(app).delete(`/api/shifts/${shiftId}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("Shift deleted");
  }); */
});
