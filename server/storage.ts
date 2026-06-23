import session from "express-session";
import createMemoryStore from "memorystore";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { users, testResults } from "@shared/schema";
import { InsertUser, User, TestResult, InsertTestResult } from "@shared/schema";

const MemoryStore = createMemoryStore(session);

export interface IStorage {
  sessionStore: session.Store;
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByGoogleId(googleId: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(userId: number, updates: Partial<User>): Promise<User>;
  saveTestResult(result: InsertTestResult): Promise<TestResult>;
  getTestResults(userId: number): Promise<TestResult[]>;
  updateEmailPreferences(
    userId: number,
    preferences: NonNullable<User["emailPreferences"]>,
  ): Promise<NonNullable<User["emailPreferences"]>>;
  updateUserPassword(userId: number, newPassword: string): Promise<void>;
  saveResetToken(username: string, token: string): Promise<void>;
  getUserByResetToken(token: string): Promise<User | undefined>;
  clearResetToken(username: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;
  private resetTokens: Map<string, { username: string; expires: Date }>;

  constructor() {
    this.resetTokens = new Map();
    this.sessionStore = new MemoryStore({ checkPeriod: 86400000 });
  }

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async getUserByGoogleId(googleId: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.googleId, googleId));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values({
        username: insertUser.username,
        password: insertUser.password ?? null,
        googleId: insertUser.googleId ?? null,
        displayName: insertUser.displayName ?? null,
        birthday: insertUser.birthday ?? null,
        emailPreferences: insertUser.emailPreferences ?? {
          immediate: true,
          daily: false,
          weekly: false,
        },
        astrologicalInfo: insertUser.astrologicalInfo ?? null,
      })
      .returning();
    return user;
  }

  async updateUser(userId: number, updates: Partial<User>): Promise<User> {
    const [user] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, userId))
      .returning();
    if (!user) throw new Error("User not found");
    return user;
  }

  async saveTestResult(result: InsertTestResult): Promise<TestResult> {
    const [testResult] = await db
      .insert(testResults)
      .values({
        userId: result.userId,
        testType: result.testType,
        length: result.length,
        responses: result.responses ?? [],
        results: result.results ?? {},
        completedAt: result.completedAt,
      })
      .returning();
    return testResult;
  }

  async getTestResults(userId: number): Promise<TestResult[]> {
    return db.select().from(testResults).where(eq(testResults.userId, userId));
  }

  async updateEmailPreferences(
    userId: number,
    preferences: NonNullable<User["emailPreferences"]>,
  ): Promise<NonNullable<User["emailPreferences"]>> {
    await db
      .update(users)
      .set({ emailPreferences: preferences })
      .where(eq(users.id, userId));
    return preferences;
  }

  async updateUserPassword(userId: number, newPassword: string): Promise<void> {
    await db
      .update(users)
      .set({ password: newPassword })
      .where(eq(users.id, userId));
  }

  async saveResetToken(username: string, token: string): Promise<void> {
    const expires = new Date();
    expires.setHours(expires.getHours() + 1);
    this.resetTokens.set(token, { username, expires });
  }

  async getUserByResetToken(token: string): Promise<User | undefined> {
    const resetToken = this.resetTokens.get(token);
    if (!resetToken) return undefined;
    if (resetToken.expires < new Date()) {
      this.resetTokens.delete(token);
      return undefined;
    }
    return this.getUserByUsername(resetToken.username);
  }

  async clearResetToken(username: string): Promise<void> {
    for (const [token, data] of this.resetTokens) {
      if (data.username === username) {
        this.resetTokens.delete(token);
      }
    }
  }
}

export const storage = new DatabaseStorage();
