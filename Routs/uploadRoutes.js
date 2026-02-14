// routes/uploadRoutes.js
const express = require("express");
const multer = require("multer");
const path = require("path");
const { uploadFiles } = require("../Controllers/uploadController");
const routerUpload = express.Router();

// Multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => {
    const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  },
});

const upload = multer({ storage });

// Accept any field name to avoid "Unexpected field"
routerUpload.post("/upload", upload.array("files"), uploadFiles );

module.exports = routerUpload;
// ["/uploads/1767135156587-521771270.jpg"]
