<<<<<<< HEAD
# ShopLite (Node.js + Express + Azure Cosmos DB)

shoplite/
  backend/   Express API + Cosmos DB connection
  frontend/  HTML, CSS and JavaScript (served by the backend)

## Run it
1. Install Node.js 18 or newer.
2. cd backend
3. npm install
4. Copy .env.example to .env and fill in COSMOS_ENDPOINT and COSMOS_KEY
   (Azure Portal > your Cosmos DB account > Keys > URI and PRIMARY KEY).
5. npm start
6. Open http://localhost:3000

## API
GET    /api/products                      all products (add ?category=Electronics to filter)
GET    /api/products/:category/:id        one product
POST   /api/products                      create
PUT    /api/products/:category/:id        update
DELETE /api/products/:category/:id        delete

Never share your .env file or Primary Key. When the task is done, delete the resource group in Azure.

## Deploy to Azure App Service (from the project root, where this root package.json is)
az login
az webapp up --name shoplite-<yourname> --resource-group rg-shoplite --location centralindia --runtime "NODE:20-lts" --sku B1
az webapp config appsettings set -g rg-shoplite -n shoplite-<yourname> --settings COSMOS_ENDPOINT="<URI>" COSMOS_KEY="<PRIMARY KEY>" COSMOS_DATABASE=ShopLiteDB COSMOS_CONTAINER=Products
Then open https://shoplite-<yourname>.azurewebsites.net

## Or as a container (ACR + App Service)
docker build -t shoplite:v1 .
=======
# shoplite
Static Web App
>>>>>>> 2e81a55f2502d4cf214896dbc9a45cc5d8377d51
