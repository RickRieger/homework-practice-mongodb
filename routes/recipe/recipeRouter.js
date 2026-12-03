var express = require('express');
var router = express.Router();

var recipeController = require("./controller/recipeController");
/* GET home page. */
router.get('/', function(req, res, next) {
  res.json({index:'index path'});
});

router.get("/get-all-recipes", async function (req, res) {
  try {
    const payload = await recipeController.getAllRecipes();
    res.json({ message: "success", data: payload });
  } catch (err) {
    res.status(500).json({ message: "Error", error: err });
  }
});


router.post("/create-recipe", async function (req, res) {
  try {
    const payload = await recipeController.createRecipe(req.body);
    res.json({ message: "success", data: payload });
  } catch (err) {
    res.status(500).json({ message: "Error", error: err });
  }
});
module.exports = router;