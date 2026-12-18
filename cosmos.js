// Connects to Azure Cosmos DB and exposes the Products container.
require("dotenv").config();
const { CosmosClient } = require("@azure/cosmos");

const { COSMOS_ENDPOINT, COSMOS_KEY } = process.env;
const DATABASE_ID = process.env.COSMOS_DATABASE || "ShopLiteDB";
const CONTAINER_ID = process.env.COSMOS_CONTAINER || "Products";

if (!COSMOS_ENDPOINT || !COSMOS_KEY) {
  console.error("Missing COSMOS_ENDPOINT or COSMOS_KEY. Copy .env.example to .env and fill it in.");
  process.exit(1);
}

const client = new CosmosClient({ endpoint: COSMOS_ENDPOINT, key: COSMOS_KEY });

// Makes sure the database and container exist (partition key must be /category).
// If you already created them in the portal, this simply reuses them.
async function getContainer() {
  const { database } = await client.databases.createIfNotExists({ id: DATABASE_ID });
  const { container } = await database.containers.createIfNotExists({
    id: CONTAINER_ID,
    partitionKey: { paths: ["/category"] },
  });
  return container;
}

module.exports = { getContainer };
