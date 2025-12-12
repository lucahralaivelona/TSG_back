import request from "supertest";
import { connect, connection } from "mongoose";
import app from "../server.js";

import Department from "../models/department.js";
import Employee from "../models/employee.js";
import Shift from "../models/shift.js";
import EmployeeShift from "../models/employeeShift.js";

describe("CRUD EmployeeShift API", () => {

    // Connexion à MongoDB avant tous les tests
    beforeAll(async () => {
        await connect("mongodb://127.0.0.1:27017/gestion_presence");
    });

    // Nettoyage des collections avant chaque test
    beforeEach(async () => {
        await Department.deleteMany({});
        await Employee.deleteMany({});
        await Shift.deleteMany({});
        await EmployeeShift.deleteMany({});
    });

    // Fermeture de la connexion après tous les tests
    afterAll(async () => {
        await connection.close();
    });

    // Helper pour créer des données de base
    const createBaseData = async () => {
        const department = await Department.create({
            name: "RH",
            description: "Département Ressources Humaines"
        });

        const employee = await Employee.create({
            firstName: "John",
            lastName: "Doe",
            email: "john.doe@example.com",
            phone: "0340000000",
            departmentId: department._id,
            position: "Manager",
            hireDate: new Date("2023-05-10"),
            status: "active"
        });

        const shift = await Shift.create({
            name: "Shift Matin",
            startTime: "08:00",
            endTime: "16:00",
            description: "Travail du matin"
        });

        return { department, employee, shift };
    };

    // ➤ TEST POST
    it("POST /api/employeeShifts - Créer un EmployeeShift", async () => {
        const { employee, shift } = await createBaseData();

        const res = await request(app)
            .post("/api/employeeShifts")
            .send({
                employeeId: employee._id,
                shiftId: shift._id,
                date: "2025-01-01"
            });

        expect(res.statusCode).toBe(201);
        expect(res.body).toHaveProperty("_id");
        expect(res.body.employeeId).toBe(employee._id.toString());
        expect(res.body.shiftId).toBe(shift._id.toString());
    });

    // ➤ TEST GET ALL
    it("GET /api/employeeShifts - Récupérer tous les EmployeeShifts", async () => {
        const { employee, shift } = await createBaseData();

        await EmployeeShift.create({
            employeeId: employee._id,
            shiftId: shift._id,
            date: "2025-01-01"
        });

        const res = await request(app).get("/api/employeeShifts");

        expect(res.statusCode).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
        expect(res.body.length).toBe(1);
    });

    // ➤ TEST GET BY ID
    it("GET /api/employeeShifts/:id - Obtenir un EmployeeShift par ID", async () => {
        const { employee, shift } = await createBaseData();

        const employeeShift = await EmployeeShift.create({
            employeeId: employee._id,
            shiftId: shift._id,
            date: "2025-01-01"
        });

        const res = await request(app).get(`/api/employeeShifts/${employeeShift._id}`);

        expect(res.statusCode).toBe(200);
        expect(res.body).toHaveProperty("_id");
        expect(res.body.employeeId).toBe(employee._id.toString());
    });

    // ➤ TEST PUT (update)
    it("PUT /api/employeeShifts/:id - Modifier un EmployeeShift", async () => {
        const { employee, shift } = await createBaseData();

        const employeeShift = await EmployeeShift.create({
            employeeId: employee._id,
            shiftId: shift._id,
            date: "2025-01-01"
        });

        const res = await request(app)
            .put(`/api/employeeShifts/${employeeShift._id}`)
            .send({ date: "2030-12-25" });

        expect(res.statusCode).toBe(200);
        expect(res.body.date).toBe("2030-12-25T00:00:00.000Z");
    });

    // ➤ TEST DELETE
   /*  it("DELETE /api/employeeShifts/:id - Supprimer un EmployeeShift", async () => {
        const { employee, shift } = await createBaseData();

        const employeeShift = await EmployeeShift.create({
            employeeId: employee._id,
            shiftId: shift._id,
            date: "2025-01-01"
        });

        const res = await request(app).delete(`/api/employeeShifts/${employeeShift._id}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.message).toBe("EmployeeShift deleted");
    }); */
});
