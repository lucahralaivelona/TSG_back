import request from "supertest";
import mongoose from "mongoose";
import app from "../server.js";

import Attendance from "../models/attendance.js";
import Employee from "../models/employee.js";

describe("CRUD Attendance API", () => {
  let employee;
  let attendanceId;

  beforeAll(async () => {
    // Connexion à MongoDB local
    const mongoTestUri = "mongodb://127.0.0.1:27017/gestion_presence";
    await mongoose.connect(mongoTestUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
  });

  beforeEach(async () => {
    // Clean DB
    await Attendance.deleteMany();
    await Employee.deleteMany();

    // Créer un employé obligatoire pour une présence
    employee = await Employee.create({
      firstName: "John",
      lastName: "Doe",
      email: "john@test.com",
      phone: "00000000",
      position: "Security",
      hireDate: new Date(),
    });

    // Créer une présence
    const attendance = await Attendance.create({
      employeeId: employee._id,
      date: new Date("2025-01-01"),
      checkIn: "08:00",
      checkOut: "17:00",
      status: "present",
    });

    attendanceId = attendance._id.toString();
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  // GET all attendance
  test("GET /api/attendance - Récupérer toutes les présences", async () => {
    const res = await request(app).get("/api/attendance");
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  // CREATE attendance
  test("POST /api/attendance - Créer une présence", async () => {
    const res = await request(app)
      .post("/api/attendance")
      .send({
        employeeId: employee._id.toString(),
        date: "2025-02-10",
        checkIn: "09:00",
        checkOut: "18:00",
        status: "late",
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.status).toBe("late");
    expect(res.body.employeeId).toBe(employee._id.toString());
  });

  // GET by ID
  test("GET /api/attendance/:id - Récupérer une présence", async () => {
    const res = await request(app).get(`/api/attendance/${attendanceId}`);

    expect(res.statusCode).toBe(200);
    expect(res.body._id).toBe(attendanceId);
  });

  // UPDATE attendance
  test("PUT /api/attendance/:id - Modifier une présence", async () => {
    const res = await request(app)
      .put(`/api/attendance/${attendanceId}`)
      .send({
        checkOut: "18:30",
        status: "overtime",
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.checkOut).toBe("18:30");
    expect(res.body.status).toBe("overtime");
  });

  
  // DELETE attendance (tu peux activer si tu veux tester)
 /*  test("DELETE /api/attendance/:id - Supprimer une présence", async () => {
    const res = await request(app).delete(`/api/attendance/${attendanceId}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("Attendance deleted");
  }); */
 
});
