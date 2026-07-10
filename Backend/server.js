require("dotenv").config();

const express = require("express");
const cors = require("cors");
const documentRoutes = require("./routes/document.routes");

const app = express();

app.use(cors());
app.use(express.json({ limit: "25mb" }));

app.use("/api/document", documentRoutes);

app.get("/", (req, res) => res.send("Doc Editor API is running."));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
