const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 16888;

// Middleware
app.use(cors());
app.use(express.json());
// Use absolute path so it works in packaged Electron app (asar)
app.use(express.static(path.join(__dirname, "public")));

// Import API routes
const apiRoutes = require("./routes/api");

// Register API routes
app.use("/api", apiRoutes);

// Start server only when run directly (npm start), not when required by Electron
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
    console.log("Open your browser and navigate to the above URL");
  });
}

module.exports = app;
