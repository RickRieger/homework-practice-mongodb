# Recipe API with MongoDB

[![Tests](https://github.com/RickRieger/homework-practice-mongodb/actions/workflows/tests.yml/badge.svg)](https://github.com/RickRieger/homework-practice-mongodb/actions/workflows/tests.yml)

**No live site.** This is an API that runs on your own computer and saves to a MongoDB database; GitHub Pages can only host static files. The badge above shows the latest test run on GitHub Actions, which starts its own MongoDB to run them.

A practice homework from the **Code Immersives** bootcamp in New York City (**May 2021**), my first app with a database. It's an **Express** app made with **Express Generator** that saves recipes to **MongoDB** through **Mongoose**. Unlike the earlier Express exercises, where data lived in an array and disappeared on restart, the recipes stay saved.

## The routes

| Route | Send | Answers |
| --- | --- | --- |
| `GET /api/recipe/get-all-recipes` | | `{ "message": "success", "data": [...] }`, every saved recipe |
| `POST /api/recipe/create-recipe` | `{ "recipeName": "pancakes" }` | `{ "message": "success", "data": {...} }`, the saved recipe with its `_id` |

A missing or blank `recipeName` answers 400. `GET /` and `GET /api/recipe` list the routes.

## Run it

You need **MongoDB** running. Use [MongoDB Community Server](https://www.mongodb.com/try/download/community) on your computer, or point `MONGODB_URI` at any MongoDB you have, such as a free Atlas cluster.

```bash
npm ci
npm start        # http://localhost:3000, saving to mongodb://localhost:27017/express-mongodb-intro
npm run dev      # same, but restarts when you save a file
```

To use another database: `MONGODB_URI="mongodb://..." npm start`. If MongoDB isn't reachable, the server still starts and says so in the terminal.

In a second terminal (on Windows PowerShell, type `curl.exe` instead of `curl`):

```bash
curl -X POST http://localhost:3000/api/recipe/create-recipe \
     -H "Content-Type: application/json" -d '{"recipeName": "pancakes"}'
curl http://localhost:3000/api/recipe/get-all-recipes
```

## How it works

The recipe code is split into three layers, each in its own folder under [`routes/recipe`](routes/recipe):

| File | Its job |
| --- | --- |
| [`model/Recipe.js`](routes/recipe/model/Recipe.js) | the **schema**: what a recipe document looks like, and its rules (`recipeName` is required) |
| [`controller/recipeController.js`](routes/recipe/controller/recipeController.js) | talks to the database through the model: `Recipe.find({})` and `new Recipe(...).save()` |
| [`recipeRouter.js`](routes/recipe/recipeRouter.js) | handles the request and response: calls the controller and turns the result into JSON |

The database calls take time, so they return **promises**, and the router waits for them with `await`:

```js
router.post("/create-recipe", async function (req, res) {
  try {
    const payload = await recipeController.createRecipe(req.body);
    res.json({ message: "success", data: payload });
  } catch (err) {
    if (err.name === "ValidationError") {          // broke the schema's rules
      return res.status(400).json({ message: Object.values(err.errors)[0].message });
    }
    serverError(res, err);                          // anything else: log it, answer 500
  }
});
```

[`bin/www`](bin/www), the start script that Express Generator makes, connects to MongoDB and starts the server. [`app.js`](app.js) only sets up the app, so the tests can load it on its own.

## Run the tests

```bash
npm test   # expected: 7 passing (3 of them need MongoDB)
```

[`app.test.js`](app.test.js) uses **Node's built-in test runner** and sends real requests with `fetch`:

- four tests need no database: the route lists, the 404 and bad-JSON answers, and a simulated database error
- three save and list real recipes in a separate test database (`MONGODB_URI`, or `homework-practice-mongodb-test` on localhost), which they empty before and after

On **GitHub Actions**, the workflow starts MongoDB 7 as a service, so all seven run on every push and pull request.

## Cleanup log

### 2026-12-15

**Mongoose 8 to 9**

*Why:* in December 2026, new advisories were published for the MongoDB driver that Mongoose 8 uses (`npm audit` counted 2 critical). They're fixed only in driver 7.8 and later, which Mongoose 9 uses, so Mongoose went from 8 to 9. The code needed no changes. `package.json` now says Mongoose 9 needs Node 20.19 or later, and GitHub Actions runs the tests on Node 22, since Node 20 has reached end of life. Now 0 advisories again.

### 2026-12-03

My two commits on May 25, 2021, both named "initial", built the model, controller and router, and saving and listing recipes worked. This repo had no README. Most of the issues came from the Express Generator starter code and from packages that had aged.

**1. Every error came back as a stack trace**

*Why:* Express Generator's error handler calls `res.render('error')`, which shows an error page from the app's views. This app has no views or view engine, so the handler itself failed ("No default engine was specified"). Every error, even a plain 404 for a mistyped path, came back as Express's fallback HTML page, with the stack trace and the server's folder paths in it. The handler now answers in JSON.

```js
// before
res.status(err.status || 500);
res.render('error');

// after (shortened)
res.status(status).json({ message });   // "Nothing at GET /nope", "The request body isn't valid JSON", ...
```

**2. Recipes with no name were saved**

*Why:* the schema had no rules for `recipeName`, so a POST without one saved a recipe with no name. It's now `required`, with `trim` so a name of only spaces doesn't count, and that answers 400. Errors also used to send the whole error object to the client (`{ message: "Error", error: err }`), which can include database details. They're logged on the server instead.

**3. Mongoose 5 to 8, and the other packages**

*Why:* `npm audit` reported 14 advisories (2 critical). Mongoose's critical one is only fixed in a newer major version. Mongoose 7 removed callbacks, so the controller now returns promises and the routes use `async`/`await`; the responses are the same. Express, Morgan and http-errors are updated, and the `useNewUrlParser`/`useUnifiedTopology` options, which had done nothing since MongoDB driver 4, are gone. Now 0 advisories.

**4. Express Generator leftovers**

*Why:* the generator adds things this app doesn't use. I removed the `/users` route ("respond with a resource") and `cookie-parser`, which has an advisory with no fix. The placeholder answers at `/` (`"index"`) and `/api/recipe` (`{ index: "index path" }`) now list the routes.

**5. The database address**

*Why:* the address was fixed in `app.js`, and loading the app connected right away. It now comes from `MONGODB_URI`, with the same local database as the default. The connection moved to `bin/www`, so tests can load the app and use their own database. A failed connection now says which address failed, instead of printing the whole error object.

**6. Tidy, `node_modules`, tests**

*Why:*

- the code is in a consistent style (`const`, quotes, accurate comments), and `package.json` has `npm run dev` and `npm test`
- all 1,057 installed package files were committed in the first commit, before the `.gitignore`, so they're now removed from the repo
- the 7 tests are new

**7. README**

*Why:* there wasn't one.
