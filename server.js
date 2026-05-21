const express = require("express");
const multer = require("multer");
const sharp = require("sharp");
const path = require("path");
const fs = require("fs/promises");
const { createWriteStream } = require("fs");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;

const uploadDir = path.join(__dirname, "uploads");
const outputDir = path.join(__dirname, "output");
const zipDir = path.join(outputDir, "zip");
const dataDir = path.join(__dirname, "data");
const statsFile = path.join(dataDir, "stats.json");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024,
    files: 20,
  },
  fileFilter: (_req, file, cb) => {
    const ok = ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype);
    cb(ok ? null : new Error("Only JPG, PNG and WEBP are supported"), ok);
  },
});

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
app.use("/files", express.static(outputDir));

async function ensureDirs() {
  await fs.mkdir(uploadDir, { recursive: true });
  await fs.mkdir(outputDir, { recursive: true });
  await fs.mkdir(zipDir, { recursive: true });
  await fs.mkdir(dataDir, { recursive: true });
}

async function getStats() {
  try {
    const raw = await fs.readFile(statsFile, "utf8");
    const parsed = JSON.parse(raw);
    return {
      compressCount: Number(parsed.compressCount) || 0,
    };
  } catch {
    return { compressCount: 0 };
  }
}

async function setStats(stats) {
  await fs.writeFile(statsFile, JSON.stringify(stats, null, 2), "utf8");
}

async function increaseCompressCount() {
  const stats = await getStats();
  stats.compressCount += 1;
  await setStats(stats);
  return stats;
}

function outputName(originalName, ext) {
  const base = path.parse(originalName).name.replace(/[^\p{L}\p{N}_-]/gu, "_");
  return `${base}_${Date.now()}_${Math.floor(Math.random() * 1000)}.${ext}`;
}

function normalizeFilename(filename) {
  return Buffer.from(filename, "latin1").toString("utf8");
}

function safeZipEntryName(name) {
  return name.replace(/[\\/:*?"<>|]/g, "_");
}

async function createBatchZip(items) {
  const { default: archiver } = await import("archiver");
  const batchId = crypto.randomUUID();
  const zipName = `tinyimage_${batchId}.zip`;
  const zipPath = path.join(zipDir, zipName);

  await new Promise((resolve, reject) => {
    const output = createWriteStream(zipPath);
    const archive = archiver("zip", { zlib: { level: 9 } });

    output.on("close", resolve);
    output.on("error", reject);
    archive.on("error", reject);

    archive.pipe(output);
    for (const item of items) {
      archive.file(item.filePath, { name: safeZipEntryName(item.downloadName) });
    }
    archive.finalize();
  });

  return `/files/zip/${zipName}`;
}

app.get("/api/stats", async (_req, res) => {
  const stats = await getStats();
  return res.json(stats);
});

app.post("/api/compress", upload.array("images", 20), async (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: "No files uploaded" });
  }

  const quality = Math.min(95, Math.max(40, Number(req.body.quality) || 80));
  const format = ["jpeg", "png", "webp"].includes(req.body.format) ? req.body.format : "webp";

  try {
    const stats = await increaseCompressCount();
    const results = await Promise.all(
      req.files.map(async (file) => {
        const originalName = normalizeFilename(file.originalname);
        const inputSize = file.size;
        let transformer = sharp(file.buffer).rotate();

        if (format === "jpeg") transformer = transformer.jpeg({ quality, mozjpeg: true });
        if (format === "png") transformer = transformer.png({ quality, compressionLevel: 9, palette: true });
        if (format === "webp") transformer = transformer.webp({ quality });

        const outBuffer = await transformer.toBuffer();
        const filename = outputName(originalName, format === "jpeg" ? "jpg" : format);
        const outPath = path.join(outputDir, filename);

        await fs.writeFile(outPath, outBuffer);

        const outputSize = outBuffer.length;
        const saved = Math.max(0, inputSize - outputSize);
        const ratio = inputSize > 0 ? (saved / inputSize) * 100 : 0;

        return {
          originalName,
          inputSize,
          outputSize,
          saved,
          ratio: Number(ratio.toFixed(2)),
          url: `/files/${filename}`,
          filePath: outPath,
          downloadName: filename,
        };
      })
    );

    const zipUrl = await createBatchZip(results);
    const cleanedResults = results.map(({ filePath, downloadName, ...rest }) => rest);
    return res.json({ results: cleanedResults, zipUrl, stats });
  } catch (error) {
    return res.status(500).json({ error: error.message || "Compression failed" });
  }
});

app.use((err, _req, res, _next) => {
  return res.status(400).json({ error: err.message || "Bad request" });
});

ensureDirs().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
});
