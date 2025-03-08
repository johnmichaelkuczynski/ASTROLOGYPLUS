import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { getNextQuestion, analyzeResponse } from "./openai";
import { insertTestResultSchema, TestType } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  setupAuth(app);

  app.get("/api/test/question", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const previousResponses = req.query.responses ?
      JSON.parse(req.query.responses as string) : [];
    const testType = req.query.testType as TestType;

    const question = await getNextQuestion(previousResponses, testType);
    res.json(question);
  });

  app.post("/api/test/analyze", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const { response, testType } = req.body;
      const analysis = await analyzeResponse(response, testType);
      res.json(analysis);
    } catch (error) {
      console.error("Analysis error:", error);
      res.status(500).json({
        error: "Failed to analyze response",
        message: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  app.post("/api/test/submit", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const result = insertTestResultSchema.parse({
      ...req.body,
      userId: req.user.id,
      completedAt: new Date().toISOString(),
    });

    const savedResult = await storage.saveTestResult(result);
    res.json(savedResult);
  });

  app.get("/api/test/results", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const results = await storage.getTestResults(req.user.id);
    res.json(results);
  });

  const httpServer = createServer(app);
  return httpServer;
}