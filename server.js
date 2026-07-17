const express = require("express");
const http = require("http");
const path = require("path");
const cors = require("cors");
const mongoose = require("mongoose");

require("dotenv").config();

const app = express();
const port = process.env.PORT || 4050;
const mongodbUri = process.env.MONGODB_URI;

app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST"],
  }),
);

app.use(express.json());

// Serve static files from the frontend build directory
app.use(express.static(path.resolve(__dirname, "./frontend/build")));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "./frontend/build", "index.html"));
});

app.get("/indexEmployeeMongo", async (req, res) => {
  const { schoolName, employeeName } = req.query;

  if (!schoolName || !employeeName) {
    return res.status(400).json({
      error: "schoolName and employeeName are required",
    });
  }

  const employeeNameToFind = employeeName.trim().toUpperCase();

  try {
    const collection = mongoose.connection.db.collection("dataFile");

    const school = await collection.findOne({
      name: schoolName.trim(),
    });

    if (!school) {
      console.log("School not found:", schoolName);
      return res.status(404).send("School not found");
    }

    const employee = school.employees?.find(
      (employee) => employee.name === employeeNameToFind,
    );

    if (!employee) {
      console.log("Employee not found in", schoolName);
      return res.status(404).send("Employee not found");
    }

    console.log(
      "Payrolls for",
      employeeNameToFind,
      "at",
      schoolName,
      ":",
      employee.payrolls,
    );

    return res.json(employee.payrolls);
  } catch (error) {
    console.error("Error retrieving data from MongoDB:", error);
    return res.status(500).send("Internal Server Error");
  }
});

app.get("/testing", (req, res) => {
  res.send("Hello World!");
});

const server = http.createServer(app);

async function startServer() {
  if (!mongodbUri) {
    console.error(
      "MONGODB_URI is missing. Make sure it is defined in your .env file.",
    );
    process.exit(1);
  }

  try {
    await mongoose.connect(mongodbUri);

    console.log("Connected to MongoDB");

    server.listen(port, () => {
      console.log(`Server running on port ${port}`);
    });
  } catch (error) {
    console.error("Failed to connect to MongoDB:", error);
    process.exit(1);
  }
}

mongoose.connection.on("disconnected", () => {
  console.warn("MongoDB disconnected");
});

startServer();
