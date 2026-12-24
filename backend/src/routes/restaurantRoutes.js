
const express = require("express");
const controller = require("../controllers/restaurantController");

const router = express.Router();

router.get("/", controller.searchRestaurants);

router.get("/:id/menu", controller.getMenu);

module.exports = router;
