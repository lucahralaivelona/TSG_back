import request from "supertest";
import mongoose from "mongoose";
import app from "../server.js";

import Notification from "../models/notification.js";
import Employee from "../models/employee.js";
import Department from "../models/department.js";

describe("CRUD Notifications API", () => {
  let employee;
  let notificationId;

  beforeAll(async () => {
    // Connexion à MongoDB local
    const mongoTestUri = "mongodb://127.0.0.1:27017/gestion_presence";
    await mongoose.connect(mongoTestUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
  });

  beforeEach(async () => {
    // Nettoyer les collections
    await Department.deleteMany();
    await Employee.deleteMany();
    await Notification.deleteMany();

    // Créer un département et un employé
    const dept = await Department.create({ name: "IT", description: "Département IT" });
    employee = await Employee.create({
      firstName: "Alice",
      lastName: "Martin",
      email: "alice.martin@example.com",
      phone: "0340000001",
      departmentId: dept._id,
      position: "Développeur",
      hireDate: new Date("2024-01-01"),
      status: "active"
    });
    console.log("Employé créé :", employee);
console.log("Database utilisée :", mongoose.connection.name);


    // Créer une notification
    const notification = await Notification.create({
      employeeId: employee._id,
      title: "Notification test",
      message: "Ceci est un test"
    });

    notificationId = notification._id.toString();
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  // GET all notifications
  test("GET /api/notifications - Récupérer toutes les notifications", async () => {
    const res = await request(app).get("/api/notifications");
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  // CREATE notification
  test("POST /api/notifications - Créer une notification", async () => {
    const res = await request(app)
      .post("/api/notifications")
      .send({
        employeeId: employee._id.toString(),
        title: "Nouvelle notification",
        message: "Message test"
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.title).toBe("Nouvelle notification");
    expect(res.body.employeeId).toBe(employee._id.toString());
    expect(res.body.read).toBe(false);
  });

  // GET by ID
  test("GET /api/notifications/:id - Récupérer une notification", async () => {
    const res = await request(app).get(`/api/notifications/${notificationId}`);
    expect(res.statusCode).toBe(200);
    expect(res.body._id).toBe(notificationId);
  });

  // UPDATE notification
  test("PUT /api/notifications/:id - Modifier une notification", async () => {
    const res = await request(app)
      .put(`/api/notifications/${notificationId}`)
      .send({ read: true });

    expect(res.statusCode).toBe(200);
    expect(res.body.read).toBe(true);
  });

  // DELETE notification (optionnel)
  /* test("DELETE /api/notifications/:id - Supprimer une notification", async () => {
    const res = await request(app).delete(`/api/notifications/${notificationId}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("Notification deleted");
  }); */
});
