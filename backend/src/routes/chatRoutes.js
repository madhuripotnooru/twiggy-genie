const express = require("express");
const controller = require("../controllers/chatController");

const router = express.Router();

router.post("/session", controller.startSession);

router.post("/message", controller.sendMessage);

router.post("/confirm", controller.confirm);

router.post("/reject", controller.reject);

module.exports = router;