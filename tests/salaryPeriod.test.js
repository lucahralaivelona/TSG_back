import request from "supertest";
import mongoose from "mongoose";
import app from "../server.js";

import SalaryPeriod from "../models/salaryPeriod.js";

describe("CRUD SalaryPeriod API", () => {
    let salaryPeriodId = null;

    // Connexion MongoDB
    beforeAll(async () => {
        const mongoTestUri = "mongodb://127.0.0.1:27017/gestion_presence";
        await mongoose.connect(mongoTestUri);

        await SalaryPeriod.deleteMany({});
    });

    // Déconnexion après les tests
    afterAll(async () => {
        await mongoose.connection.close();
    });

    // CREATE
    it("POST /api/salaryPeriods - Créer une période salariale", async () => {
        const res = await request(app)
            .post("/api/salaryPeriods")
            .send({
                startDate: "2025-01-01",
                endDate: "2025-01-31",
                status: "open"
            });

        expect(res.statusCode).toBe(201);
        expect(res.body).toHaveProperty("_id");
        expect(res.body.startDate).toBe("2025-01-01T00:00:00.000Z");
        expect(res.body.endDate).toBe("2025-01-31T00:00:00.000Z");
        expect(res.body.status).toBe("open");

        salaryPeriodId = res.body._id;
    });

    // GET ALL
    it("GET /api/salaryPeriods - Récupérer toutes les périodes", async () => {
        const res = await request(app).get("/api/salaryPeriods");

        expect(res.statusCode).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
        expect(res.body.length).toBe(1);
    });

    // GET ONE
    it("GET /api/salaryPeriods/:id - Récupérer une période par ID", async () => {
        const res = await request(app).get(`/api/salaryPeriods/${salaryPeriodId}`);

        expect(res.statusCode).toBe(200);
        expect(res.body._id).toBe(salaryPeriodId);
        expect(res.body.status).toBe("open");
    });

    // UPDATE
    it("PUT /api/salaryPeriods/:id - Modifier une période", async () => {
        const res = await request(app)
            .put(`/api/salaryPeriods/${salaryPeriodId}`)
            .send({
                status: "closed"
            });

        expect(res.statusCode).toBe(200);
        expect(res.body.status).toBe("closed");
    });

    // DELETE
    it("DELETE /api/salaryPeriods/:id - Supprimer une période", async () => {
        const res = await request(app).delete(`/api/salaryPeriods/${salaryPeriodId}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.message).toBe("SalaryPeriod deleted");

        const check = await SalaryPeriod.findById(salaryPeriodId);
        expect(check).toBeNull();
    });
});
