import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { getNextQuestion, analyzeResponse } from "./openai";
import { insertTestResultSchema } from "@shared/schema";
import { sendTestEmail } from "./email";

export async function registerRoutes(app: Express): Promise<Server> {
  setupAuth(app);

  app.get("/api/test/question", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const previousResponses = req.query.responses ?
      JSON.parse(req.query.responses as string) : [];

    const question = await getNextQuestion(previousResponses);
    res.json(question);
  });

  app.post("/api/test/analyze", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const { response } = req.body;
    const analysis = await analyzeResponse(response);
    res.json(analysis);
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

  app.patch("/api/user/email-preferences", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const preferences = await storage.updateEmailPreferences(
      req.user.id,
      req.body
    );
    res.json(preferences);
  });

  // Add new endpoint for sending test emails
  app.post("/api/email/test", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const user = await storage.getUser(req.user.id);
    if (!user) return res.sendStatus(404);

    const results = await storage.getTestResults(user.id);
    const latestResult = results[results.length - 1];

    const success = await sendTestEmail(
      user.username, // Using username as email for demo
      latestResult?.results
    );

    if (success) {
      res.json({ message: "Test email sent successfully" });
    } else {
      res.status(500).json({ message: "Failed to send test email" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}