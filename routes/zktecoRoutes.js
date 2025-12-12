const express = require("express");
const { getUsers } = require("../controllers/zktecoController");

const router = express.Router();

router.get("/users", getUsers);

module.exports = router;
