var createError = require('http-errors');
var express = require('express');
var cookieParser = require('cookie-parser');
var logger = require('morgan');

const mongoose = require("mongoose");

mongoose
  .connect("mongodb://localhost:27017/express-mongodb-intro", {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => {
    console.log(`MONGODB CONNECTED`);
  })
  .catch(function (e) {
    console.log(e);
  });


var indexRouter = require('./routes/index');
var usersRouter = require('./routes/users');
var recipeRouter = require('./routes/recipe/recipeRouter');

var app = express();


app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());


app.use('/', indexRouter);
app.use('/users', usersRouter);
app.use('/api/recipe', recipeRouter);

// catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404));
});

// error handler. Express Generator's version rendered an "error" view,
// but this app has no views or view engine, so it answers in JSON.
app.use(function(err, req, res, next) {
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
