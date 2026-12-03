const express = require("express");
const router = express.Router();

// GET / : what this API has
router.get("/", function (req, res) {
  res.json({
    message: "Recipe API",
    routes: ["GET /api/recipe/get-all-recipes", "POST /api/recipe/create-recipe"],
  });
});

module.exports = router;
