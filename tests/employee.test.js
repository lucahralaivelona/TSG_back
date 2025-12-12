import request from "supertest";
import mongoose from "mongoose";
import app from "../server.js";
import Employee from "../models/employee.js";

describe("CRUD Employees API", () => {
  let employeeId = null;

  beforeAll(async () => {
    const mongoTestUri = "mongodb://127.0.0.1:27017/gestion_presence";
    await mongoose.connect(mongoTestUri);
  });

  beforeEach(async () => {
    await Employee.deleteMany();

    const emp = await Employee.create({
      firstName: "John",
      lastName: "Doe",
      email: "john.doe@example.com",
      phone: "123456789",
      position: "Developer",
      hireDate: new Date("2023-01-01"),
      status: "active",
      departmentId: null, // tu peux ajouter un ObjectId valide si tu veux tester la relation
    });

    employeeId = emp._id.toString();
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  // ➤ GET all
  test("➤ GET : Récupérer tous les employés", async () => {
    const res = await request(app).get("/api/employees");
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  // ➤ POST create
  test("POST /api/employees - Créer un employé", async () => {
    const res = await request(app)
      .post("/api/employees")
      .send({
        firstName: "Alice",
        lastName: "Martin",
        email: "alice.martin@example.com",
        phone: "987654321",
        position: "Manager",
        hireDate: new Date("2023-05-01"),
        status: "active",
        departmentId: null,
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.firstName).toBe("Alice");
    expect(res.body.position).toBe("Manager");
    expect(new Date(res.body.hireDate)).toEqual(new Date("2023-05-01"));
    expect(res.body.status).toBe("active");
  });

  // ➤ GET one
  test("GET /api/employees/:id - Récupérer un employé par ID", async () => {
    const res = await request(app).get(`/api/employees/${employeeId}`);
    expect(res.statusCode).toBe(200);
    expect(res.body._id).toBe(employeeId);
    expect(res.body.position).toBe("Developer");
  });

  // ➤ PUT update
  test("PUT /api/employees/:id - Modifier un employé", async () => {
    const res = await request(app)
      .put(`/api/employees/${employeeId}`)
      .send({
        firstName: "Updated",
        lastName: "User",
        email: "updated.user@example.com",
        phone: "555555555",
        position: "Admin",
        hireDate: new Date("2023-06-01"),
        status: "inactive",
        departmentId: null,
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.firstName).toBe("Updated");
    expect(res.body.position).toBe("Admin");
    expect(new Date(res.body.hireDate)).toEqual(new Date("2023-06-01"));
    expect(res.body.status).toBe("inactive");
  });

 /*  // DELETE désactivé pour vérifier dans DB
  test("DELETE /api/employees/:id - Supprimer un employé", async () => {
    const res = await request(app).delete(`/api/employees/${employeeId}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("Employee deleted");
  }); */
});
