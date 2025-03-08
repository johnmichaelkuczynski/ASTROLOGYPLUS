import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { getNextQuestion, analyzeResponse } from "./openai";
import { insertTestResultSchema, TestType } from "@shared/schema";
import { sendTestEmail, sendPasswordResetEmail } from "./email";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup auth first to ensure middleware is properly initialized
  await setupAuth(app);

  // Test auth middleware
  app.get("/api/auth-test", (req, res) => {
    res.json({ authenticated: req.isAuthenticated(), user: req.user });
  });

  // Add birthday update endpoint
  app.post("/api/user/birthday", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const { birthday } = req.body;
    if (!birthday) {
      return res.status(400).json({ message: "Birthday is required" });
    }

    try {
      const user = await storage.getUser(req.user.id);
      if (!user) return res.sendStatus(404);

      const updatedUser = await storage.updateUser(user.id, { birthday });
      res.json(updatedUser);
    } catch (error) {
      console.error("Failed to update birthday:", error);
      res.status(500).json({ message: "Failed to update birthday" });
    }
  });

  // Add forgot password endpoint
  app.post("/api/forgot-password", async (req, res) => {
    const { username } = req.body;
    if (!username) {
      return res.status(400).json({ message: "Username is required" });
    }

    const user = await storage.getUserByUsername(username);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Generate reset token
    const resetToken = randomBytes(32).toString("hex");
    await storage.saveResetToken(username, resetToken);

    // Send reset email
    const success = await sendPasswordResetEmail(username, resetToken);
    if (!success) {
      return res.status(500).json({ message: "Failed to send reset email" });
    }

    res.json({ message: "Password reset email sent" });
  });

  // Add reset password endpoint
  app.post("/api/reset-password", async (req, res) => {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const user = await storage.getUserByResetToken(token);
    if (!user) {
      return res.status(404).json({ message: "Invalid or expired reset token" });
    }

    // Update password
    const hashedPassword = await hashPassword(newPassword);
    await storage.updateUserPassword(user.id, hashedPassword);
    await storage.clearResetToken(user.username);

    res.json({ message: "Password updated successfully" });
  });

  // Add password change endpoint
  app.post("/api/user/change-password", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // Get user from storage
    const user = await storage.getUser(req.user.id);
    if (!user) return res.sendStatus(404);

    // Compare current password
    const [hashedPassword, salt] = user.password.split(".");
    const hashedBuf = Buffer.from(hashedPassword, "hex");
    const suppliedBuf = (await scryptAsync(currentPassword, salt, 64)) as Buffer;

    if (!timingSafeEqual(hashedBuf, suppliedBuf)) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }

    // Hash new password and update
    const newHashedPassword = await hashPassword(newPassword);
    await storage.updateUserPassword(user.id, newHashedPassword);

    res.json({ message: "Password updated successfully" });
  });

  // Test endpoints
  app.get("/api/test/question", async (req, res) => {
    // Add debug logging
    console.log("Auth status:", req.isAuthenticated(), "User:", req.user);

    if (!req.isAuthenticated()) {
      console.log("User not authenticated");
      return res.sendStatus(401);
    }

    try {
      const previousResponses = req.query.responses 
        ? JSON.parse(req.query.responses as string) 
        : [];
      const testType = req.query.testType as TestType;

      const question = await getNextQuestion(previousResponses, testType);
      res.json(question);
    } catch (error) {
      console.error("Error generating question:", error);
      res.status(500).json({ 
        error: "Failed to generate question",
        message: error instanceof Error ? error.message : "Unknown error"
      });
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
      res.status(500).json({
        error: "Failed to analyze response",
        message: error instanceof Error ? error.message : "Unknown error"
      });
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
      res.status(500).json({
        error: "Failed to submit test result",
        message: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  app.get("/api/test/results", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const results = await storage.getTestResults(req.user.id);
      res.json(results);
    } catch (error) {
      console.error("Results error:", error);
      res.status(500).json({
        error: "Failed to fetch test results",
        message: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Email preference endpoints
  app.patch("/api/user/email-preferences", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const preferences = await storage.updateEmailPreferences(
        req.user.id,
        req.body
      );
      res.json(preferences);
    } catch (error) {
      console.error("Email preferences error:", error);
      res.status(500).json({
        error: "Failed to update email preferences",
        message: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Email test endpoints
  app.post("/api/email/test", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    try {
      const user = await storage.getUser(req.user.id);
      if (!user) return res.sendStatus(404);

      const results = await storage.getTestResults(user.id);
      const latestResult = results[results.length - 1];

      const success = await sendTestEmail(
        user.username,
        latestResult?.testType || "Unknown",
        latestResult?.results || {},
        latestResult?.responses?.[0]?.aiAnalysis || {}
      );

      if (success) {
        res.json({ message: "Test email sent successfully" });
      } else {
        res.status(500).json({ message: "Failed to send test email" });
      }
    } catch (error) {
      console.error("Test email error:", error);
      res.status(500).json({
        error: "Failed to send test email",
        message: error instanceof Error ? error.message : "Unknown error"
      });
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
      console.error("Test result email error:", error);
      res.status(500).json({
        error: "Failed to send test results",
        message: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}