import { pgTable, text, serial, integer, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  emailPreferences: jsonb("email_preferences").$type<{
    immediate: boolean;
    daily: boolean;
    weekly: boolean;
  }>(),
});

export type TestType = 
  | "Big Five"
  | "MBTI"
  | "Enneagram"
  | "DISC"
  | "16PF"
  | "Holland Code"
  | "CPI"
  | "Clifton Strengths"
  | "Temperament Theory";

export const testResults = pgTable("test_results", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  testType: text("test_type").notNull(),
  length: text("length").notNull(),
  responses: jsonb("responses").$type<Array<{
    question: string;
    response: string;
    aiAnalysis: {
      traitAnalysis: Record<string, string>;
      evidenceQuotes: string[];
      overallSummary: string;
      explanation: string;
    };
  }>>(),
  results: jsonb("results").$type<{
    // Big Five results
    openness?: number;
    conscientiousness?: number;
    extraversion?: number;
    agreeableness?: number;
    neuroticism?: number;
    // MBTI results
    mindEnergy?: "E" | "I";
    informationProcessing?: "S" | "N";
    decisionMaking?: "T" | "F";
    lifestyle?: "J" | "P";
    // Enneagram results
    type?: number;
    wing?: number;
    // DISC results
    dominance?: number;
    influence?: number;
    steadiness?: number;
    conscientiousness?: number;
    // 16PF results
    factors?: Record<string, number>;
    // Holland Code results
    realistic?: number;
    investigative?: number;
    artistic?: number;
    social?: number;
    enterprising?: number;
    conventional?: number;
    // CPI results
    scales?: Record<string, number>;
    // Clifton Strengths results
    strengths?: string[];
    // Temperament Theory results
    temperament?: "Sanguine" | "Choleric" | "Melancholic" | "Phlegmatic";
  }>(),
  completedAt: text("completed_at").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertTestResultSchema = createInsertSchema(testResults);

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type TestResult = typeof testResults.$inferSelect;
export type InsertTestResult = z.infer<typeof insertTestResultSchema>;