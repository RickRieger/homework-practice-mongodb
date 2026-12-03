const createError = require("http-errors");
const express = require("express");
const logger = require("morgan");

// The MongoDB connection is made in bin/www (npm start), not here, so
// the tests can load the app and connect to their own test database.

const indexRouter = require("./routes/index");
const recipeRouter = require("./routes/recipe/recipeRouter");

const app = express();

app.use(logger("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use("/", indexRouter);
app.use("/api/recipe", recipeRouter);

// catch 404 and forward to error handler
app.use(function (req, res, next) {
  next(createError(404));
});

// error handler. Express Generator's version rendered an "error" view,
// but this app has no views or view engine, so it answers in JSON.
app.use(function (err, req, res, next) {
  const status = err.status || 500;
  if (status >= 500) {
    console.error(err);
  }
  let message = "Something went wrong on the server";
  if (status === 404) {
    message = `Nothing at ${req.method} ${req.originalUrl}`;
  } else if (err.type === "entity.parse.failed") {
    message = "The request body isn't valid JSON";
  } else if (err.expose) {
    message = err.message;
  }
  res.status(status).json({ message });
});

module.exports = app;
