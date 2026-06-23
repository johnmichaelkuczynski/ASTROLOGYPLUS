import { pgTable, text, serial, integer, boolean, jsonb, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password"),
  googleId: text("google_id").unique(),
  displayName: text("display_name"),
  birthday: text("birthday"),
  emailPreferences: jsonb("email_preferences").$type<{
    immediate: boolean;
    daily: boolean;
    weekly: boolean;
  }>(),
  astrologicalInfo: jsonb("astrological_info").$type<{
    zodiacSign: string;
    sunSign: string;
    moonSign: string;
    ascendant: string;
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
  | "Temperament Theory"
  | "Astrological"
  | "Comprehensive"
  | "True Flame";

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
    // Astrological results
    zodiacSign?: string;
    sunSign?: string;
    moonSign?: string;
    ascendant?: string;
    compatibility?: Record<string, number>;
    elementalBalance?: Record<string, number>;
    // New Comprehensive Assessment Results
    attachmentStyle?: "Secure" | "Anxious" | "Avoidant" | "Disorganized";
    emotionalNeeds?: {
      primary: string;
      secondary: string;
      description: string;
    };
    communicationStyle?: {
      primary: string;
      strengths: string[];
      challenges: string[];
    };
    // True Flame Compatibility Results
    trueFlamePotential?: {
      idealTraits: string[];
      complementaryQualities: string[];
      growthAreas: string[];
      compatibilityReasoning: string;
      matchDescription: string;
    };
    relationshipDynamics?: {
      strengths: string[];
      challenges: string[];
      growthOpportunities: string[];
    };
  }>(),
  completedAt: text("completed_at").notNull(),
});

export const insertUserSchema = createInsertSchema(users).extend({
  password: z.string().optional(),
  googleId: z.string().optional(),
  displayName: z.string().optional(),
  birthday: z.string().optional(),
  astrologicalInfo: z.object({
    zodiacSign: z.string().optional(),
    sunSign: z.string().optional(),
    moonSign: z.string().optional(),
    ascendant: z.string().optional(),
  }).optional(),
});

export const insertTestResultSchema = createInsertSchema(testResults);

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type TestResult = typeof testResults.$inferSelect;
export type InsertTestResult = z.infer<typeof insertTestResultSchema>;
