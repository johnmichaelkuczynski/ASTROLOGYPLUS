import session from "express-session";
import createMemoryStore from "memorystore";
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

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private testResults: Map<number, TestResult[]>;
  private currentId: number;
  private resetTokens: Map<string, { username: string; expires: Date }>;
  sessionStore: session.Store;

  constructor() {
    this.users = new Map();
    this.testResults = new Map();
    this.resetTokens = new Map();
    this.currentId = 1;
    this.sessionStore = new MemoryStore({
      checkPeriod: 86400000,
    });
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async getUserByGoogleId(googleId: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.googleId === googleId,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentId++;
    const user: User = {
      id,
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
      astrologicalInfo: insertUser.astrologicalInfo ?? null
    };
    this.users.set(id, user);
    return user;
  }

  async saveTestResult(result: InsertTestResult): Promise<TestResult> {
    const id = this.currentId++;
    const testResult: TestResult = {
      id,
      userId: result.userId,
      testType: result.testType,
      length: result.length,
      results: result.results ?? {},
      responses: result.responses ?? [],
      completedAt: result.completedAt
    };

    const userResults = this.testResults.get(result.userId) || [];
    userResults.push(testResult);
    this.testResults.set(result.userId, userResults);

    return testResult;
  }

  async getTestResults(userId: number): Promise<TestResult[]> {
    return this.testResults.get(userId) || [];
  }

  async updateEmailPreferences(
    userId: number,
    preferences: NonNullable<User["emailPreferences"]>,
  ): Promise<NonNullable<User["emailPreferences"]>> {
    const user = await this.getUser(userId);
    if (!user) throw new Error("User not found");

    user.emailPreferences = preferences;
    this.users.set(userId, user);
    return preferences;
  }

  async updateUserPassword(userId: number, newPassword: string): Promise<void> {
    const user = await this.getUser(userId);
    if (!user) throw new Error("User not found");

    user.password = newPassword;
    this.users.set(userId, user);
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

  async updateUser(userId: number, updates: Partial<User>): Promise<User> {
    const user = await this.getUser(userId);
    if (!user) throw new Error("User not found");

    const updatedUser: User = {
      ...user,
      ...updates,
      birthday: updates.birthday ?? user.birthday,
      emailPreferences: updates.emailPreferences ?? user.emailPreferences,
      astrologicalInfo: updates.astrologicalInfo ?? user.astrologicalInfo,
    };

    this.users.set(userId, updatedUser);
    return updatedUser;
  }
}

export const storage = new MemStorage();
