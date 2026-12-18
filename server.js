const path = require("path");
const crypto = require("crypto");
const express = require("express");
const cors = require("cors");
const { getContainer } = require("./cosmos");

const app = express();
app.use(cors());
app.use(express.json());

// Serve the frontend from ../frontend so one server runs everything.
app.use(express.static(path.join(__dirname, "..", "frontend")));

let container;

// Helpers
function cleanProduct(body) {
  const name = String(body.name ?? "").trim();
  const category = String(body.category ?? "").trim();
  const price = Number(body.price);
  if (!name) return { error: "Name is required." };
  if (!category) return { error: "Category is required." };
  if (!Number.isFinite(price) || price < 0) return { error: "Price must be a number of 0 or more." };

  const product = { name, category, price, inStock: body.inStock === true || body.inStock === "true" };
  if (Array.isArray(body.sizes) && body.sizes.length) product.sizes = body.sizes;
  return { product };
}

function stripSystemFields(item) {
  const { _rid, _self, _etag, _attachments, _ts, ...rest } = item;
  return rest;
}

// GET /api/products          -> all products
// GET /api/products?category=Electronics -> products in one category (single-partition query)
app.get("/api/products", async (req, res) => {
  try {
    const { category } = req.query;
    const querySpec = category
      ? { query: "SELECT * FROM c WHERE c.category = @category", parameters: [{ name: "@category", value: category }] }
      : { query: "SELECT * FROM c" };

    const { resources, requestCharge } = await container.items.query(querySpec).fetchAll();
    resources.sort((a, b) => Number(a.id) - Number(b.id) || String(a.name).localeCompare(b.name));
    res.set("X-Request-Charge", String(requestCharge));
    res.json(resources.map(stripSystemFields));
  } catch (err) {
    handleError(res, err);
  }
});

// GET /api/products/:category/:id -> one product (point read, cheapest operation)
app.get("/api/products/:category/:id", async (req, res) => {
  try {
    const { category, id } = req.params;
    const { resource } = await container.item(id, category).read();
    if (!resource) return res.status(404).json({ error: "Product not found." });
    res.json(stripSystemFields(resource));
  } catch (err) {
    handleError(res, err);
  }
});

// POST /api/products -> create a product
app.post("/api/products", async (req, res) => {
  try {
    const { product, error } = cleanProduct(req.body);
    if (error) return res.status(400).json({ error });
    product.id = crypto.randomUUID();
    const { resource } = await container.items.create(product);
    res.status(201).json(stripSystemFields(resource));
  } catch (err) {
    handleError(res, err);
  }
});

// PUT /api/products/:category/:id -> update a product
// The partition key of an existing item cannot change, so if the category changes
// we delete the old item and create a new one in the new partition.
app.put("/api/products/:category/:id", async (req, res) => {
  try {
    const { category: oldCategory, id } = req.params;
    const { product, error } = cleanProduct(req.body);
    if (error) return res.status(400).json({ error });
    product.id = id;

    if (product.category === oldCategory) {
      const { resource } = await container.item(id, oldCategory).replace(product);
      return res.json(stripSystemFields(resource));
    }
    await container.item(id, oldCategory).delete();
    const { resource } = await container.items.create(product);
    res.json(stripSystemFields(resource));
  } catch (err) {
    handleError(res, err);
  }
});

// DELETE /api/products/:category/:id -> delete a product
app.delete("/api/products/:category/:id", async (req, res) => {
  try {
    const { category, id } = req.params;
    await container.item(id, category).delete();
    res.status(204).end();
  } catch (err) {
    handleError(res, err);
  }
});

function handleError(res, err) {
  console.error(err.code || "", err.message);
  if (err.code === 404) return res.status(404).json({ error: "Product not found." });
  if (err.code === 429) return res.status(429).json({ error: "Too many requests (RU/s limit reached). Try again in a moment." });
  res.status(500).json({ error: "Something went wrong talking to Cosmos DB.", detail: err.message });
}

const PORT = process.env.PORT || 3000;
getContainer()
  .then((c) => {
    container = c;
    app.listen(PORT, () => console.log(`ShopLite running at http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error("Could not connect to Cosmos DB:", err.message);
    process.exit(1);
  });
