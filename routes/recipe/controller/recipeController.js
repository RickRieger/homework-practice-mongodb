const Recipe = require("../model/Recipe");

// Mongoose 7 and later return promises instead of taking callbacks, so
// each function returns the promise and the router awaits it.
module.exports = {
  getAllRecipes: function () {
    return Recipe.find({});
  },

  createRecipe: function (body) {
    let createdRecipe = new Recipe({
      recipeName: body.recipeName,
    });
    return createdRecipe.save();
  },
};
