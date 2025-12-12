const express = require("express");
const controller = require("../controllers/employeeController");
const upload = require("../middleware/upload"); // pas de dossier, pas de stockage = lecture simple
const router = express.Router();
router.post("/", upload.single("employeeImage"), controller.create);
router.get("/", controller.getAll);
router.get("/:id", controller.getOne);
router.put("/:id", controller.update);
router.delete("/:id", controller.delete);
router.post("/sync", controller.createOrUpdate);

module.exports = router;
