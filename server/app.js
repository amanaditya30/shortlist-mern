import express from "express";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { stages } from "../stages.js";

const field = z.string().trim().min(1).max(90);
const application = z.strictObject({
  company: field,
  role: field,
  stage: z.enum(stages),
  applied: z.iso.date(),
  notes: z.string().trim().max(1000).default(""),
});

export function createApp(collection) {
  const app = express();
  app.use(express.json({ limit: "16kb" }));
  app.get("/api/applications", async (_, res) => {
    res.json(await collection.find().sort({ applied: -1, _id: -1 }).toArray());
  });
  app.param("id", (req, res, next, id) => {
    if (!ObjectId.isValid(id))
      return res.status(400).json({ error: "Invalid ID" });
    req.key = { _id: new ObjectId(id) };
    next();
  });
  function validate(req, res, next) {
    const result = application.safeParse(req.body);
    if (!result.success) {
      const issue = result.error.issues[0];
      return res
        .status(400)
        .json({
          error: (issue.path[0] || "Application") + " — " + issue.message,
        });
    }
    req.data = result.data;
    next();
  }
  app.post("/api/applications", validate, async (req, res) => {
    const { insertedId } = await collection.insertOne(req.data);
    res.status(201).json({ ...req.data, _id: insertedId });
  });
  app.put("/api/applications/:id", validate, async (req, res, next) => {
    const row = await collection.findOneAndUpdate(
      req.key,
      { $set: req.data },
      { returnDocument: "after" },
    );
    if (!row) return next();
    res.json(row);
  });
  app.delete("/api/applications/:id", async (req, res, next) => {
    if (!(await collection.deleteOne(req.key)).deletedCount) return next();
    res.status(204).end();
  });
  app.use("/api", (_, res) =>
    res.status(404).json({ error: "Resource not found. Refresh and retry." }),
  );
  app.use(express.static("dist"));
  app.use((err, req, res, next) => {
    if (err.status === 413)
      return res.status(413).json({ error: "Request too large" });
    if (err.status === 400)
      return res.status(400).json({ error: "Malformed request" });
    console.error(err.name);
    res.status(503).json({ error: "Database unavailable. Please retry." });
  });
  return app;
}
