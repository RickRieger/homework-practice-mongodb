var express = require('express');
var router = express.Router();

var recipeController = require("./controller/recipeController");

// Log the details on the server, and send the client a short message
// (the raw error object can include database details)
function serverError(res, err) {
  console.error(err);
  res.status(500).json({ message: "Error" });
}
/* GET home page. */
router.get('/', function(req, res, next) {
  res.json({index:'index path'});
});

router.get("/get-all-recipes", async function (req, res) {
  try {
    const payload = await recipeController.getAllRecipes();
    res.json({ message: "success", data: payload });
  } catch (err) {
    serverError(res, err);
  }
});


router.post("/create-recipe", async function (req, res) {
  try {
    const payload = await recipeController.createRecipe(req.body);
    res.json({ message: "success", data: payload });
  } catch (err) {
    // A recipe that breaks the schema's rules (no name) is the client's mistake
    if (err.name === "ValidationError") {
      return res.status(400).json({ message: Object.values(err.errors)[0].message });
    }
    serverError(res, err);
  }
});
module.exports = router;