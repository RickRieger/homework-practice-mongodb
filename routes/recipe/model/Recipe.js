const mongoose = require("mongoose");

// The shape of a recipe document. required and trim make Mongoose refuse
// a recipe with no name (or only spaces) before anything is saved.
const recipeSchema = new mongoose.Schema({
  recipeName: {
    type: String,
    required: [true, "Please send a recipeName, for example { \"recipeName\": \"pancakes\" }"],
    trim: true,
  },
});

module.exports = mongoose.model("recipe", recipeSchema);
