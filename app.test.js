// Tests for the recipe API, using Node's built-in test runner (node --test).
// The app is started once on a free port. The tests that save recipes
// need MongoDB: they use MONGODB_URI, or a local "-test" database, and
// empty it before and after. GitHub Actions starts a MongoDB for them.
const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const app = require('./app');
const Recipe = require('./routes/recipe/model/Recipe');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/homework-practice-mongodb-test';

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://localhost:${server.address().port}`;
});

after(async () => {
  server.closeAllConnections();
  server.close();
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
  }
  await mongoose.disconnect();
});

// Returns { status, body }. Pass rawBody to send text that isn't JSON.
async function call(method, route, { json, rawBody } = {}) {
  const options = { method, headers: {}, signal: AbortSignal.timeout(5000) };
  if (json !== undefined || rawBody !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = rawBody ?? JSON.stringify(json);
  }
  const response = await fetch(baseUrl + route, options);
  assert.match(response.headers.get('content-type'), /application\/json/, `${method} ${route} answers JSON`);
  return { status: response.status, body: await response.json() };
}

const ROUTES = ['GET /api/recipe/get-all-recipes', 'POST /api/recipe/create-recipe'];

describe('without the database', () => {
  it('GET / and GET /api/recipe list the routes', async () => {
    assert.deepEqual(await call('GET', '/'), { status: 200, body: { message: 'Recipe API', routes: ROUTES } });
    assert.deepEqual(await call('GET', '/api/recipe'), { status: 200, body: { routes: ROUTES } });
  });

  it('answers 404 in JSON for an unknown path (the error handler used to fail)', async () => {
    assert.deepEqual(await call('GET', '/nope'), { status: 404, body: { message: 'Nothing at GET /nope' } });
  });

  it('answers 400 in JSON, without a stack trace, when the body is not valid JSON', async () => {
    assert.deepEqual(await call('POST', '/api/recipe/create-recipe', { rawBody: '{"recipeName": ' }), {
      status: 400,
      body: { message: "The request body isn't valid JSON" },
    });
  });

  it('a database error answers 500 with a short message, not the error details', async (t) => {
    t.mock.method(console, 'error', () => {});
    t.mock.method(Recipe, 'find', () => Promise.reject(new Error('connection to db-host:27017 failed')));
    const { status, body } = await call('GET', '/api/recipe/get-all-recipes');
    assert.deepEqual({ status, body }, { status: 500, body: { message: 'Error' } });
  });
});

describe('with the database', () => {
  before(async () => {
    try {
      await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 3000 });
    } catch (error) {
      throw new Error(`These tests need MongoDB at ${MONGODB_URI} (start it, or set MONGODB_URI): ${error.message}`);
    }
  });

  beforeEach(async () => {
    await Recipe.deleteMany({});
  });

  it('starts empty', async () => {
    assert.deepEqual(await call('GET', '/api/recipe/get-all-recipes'), { status: 200, body: { message: 'success', data: [] } });
  });

  it('creates a recipe, trimming the name, and lists it', async () => {
    const created = await call('POST', '/api/recipe/create-recipe', { json: { recipeName: '  pancakes ' } });
    assert.equal(created.status, 200);
    assert.equal(created.body.message, 'success');
    assert.equal(created.body.data.recipeName, 'pancakes');
    assert.match(created.body.data._id, /^[0-9a-f]{24}$/);

    await call('POST', '/api/recipe/create-recipe', { json: { recipeName: 'omelette' } });
    const all = await call('GET', '/api/recipe/get-all-recipes');
    assert.deepEqual(all.body.data.map((recipe) => recipe.recipeName), ['pancakes', 'omelette']);
    assert.equal(all.body.data[0]._id, created.body.data._id);
  });

  it('answers 400 when there is no name, and saves nothing', async () => {
    for (const json of [{}, { recipeName: '' }, { recipeName: '   ' }]) {
      const { status, body } = await call('POST', '/api/recipe/create-recipe', { json });
      assert.equal(status, 400, JSON.stringify(json));
      assert.match(body.message, /Please send a recipeName/);
    }
    assert.equal(await Recipe.countDocuments(), 0);
  });
});
