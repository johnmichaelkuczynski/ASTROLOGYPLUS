import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { getNextQuestion, analyzeResponse } from "./openai";
import { insertTestResultSchema, TestType } from "@shared/schema";
import { sendTestEmail } from "./email";

export async function registerRoutes(app: Express): Promise<Server> {
  await setupAuth(app);

  app.get("/api/test/question", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const previousResponses = req.query.responses ? 
        JSON.parse(req.query.responses as string) : [];
      const testType = req.query.testType as TestType;

      const question = await getNextQuestion(previousResponses, testType);
      res.json(question);
    } catch (error) {
      console.error("Error getting question:", error);
      res.status(500).json({ message: "Failed to get question" });
    }
  });

  app.post("/api/test/analyze", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const { response, testType } = req.body;
      const analysis = await analyzeResponse(response, testType);
      res.json(analysis);
    } catch (error) {
      console.error("Analysis error:", error);
      res.status(500).json({ error: "Failed to analyze response" });
    }
  });

  app.post("/api/test/submit", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const result = insertTestResultSchema.parse({
        ...req.body,
        userId: req.user.id,
        completedAt: new Date().toISOString(),
      });

      const savedResult = await storage.saveTestResult(result);
      res.json(savedResult);
    } catch (error) {
      console.error("Submit error:", error);
      res.status(500).json({ error: "Failed to submit test" });
    }
  });

  app.get("/api/test/results", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const results = await storage.getTestResults(req.user.id);
      res.json(results);
    } catch (error) {
      console.error("Results error:", error);
      res.status(500).json({ error: "Failed to fetch results" });
    }
  });

  app.post("/api/email/test-result", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const { testId } = req.body;
      if (!testId) {
        return res.status(400).json({ message: "Test ID is required" });
      }

      const user = await storage.getUser(req.user.id);
      if (!user) return res.sendStatus(404);

      const results = await storage.getTestResults(user.id);
      const testResult = results.find(r => r.id === testId);

      if (!testResult) {
        return res.status(404).json({ message: "Test result not found" });
      }

      const success = await sendTestEmail(
        user.username,
        testResult.testType,
        testResult.results || {},
        testResult.responses?.[0]?.aiAnalysis || {}
      );

      if (success) {
        res.json({ message: "Test results sent successfully" });
      } else {
        res.status(500).json({ message: "Failed to send test results" });
      }
    } catch (error) {
      console.error("Email error:", error);
      res.status(500).json({ error: "Failed to send email" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}