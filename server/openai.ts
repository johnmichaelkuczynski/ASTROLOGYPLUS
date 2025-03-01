import OpenAI from "openai";
import { TestType } from "@shared/schema";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

type PersonalityQuestion = {
  question: string;
  followUp?: string;
};

type PersonalityAnalysis = {
  traits: {
    // Big Five
    openness?: number;
    conscientiousness?: number;
    extraversion?: number;
    agreeableness?: number;
    neuroticism?: number;
    // MBTI
    mindEnergy?: "E" | "I";
    informationProcessing?: "S" | "N";
    decisionMaking?: "T" | "F";
    lifestyle?: "J" | "P";
    // Enneagram
    type?: number;
    wing?: number;
    // DISC
    dominance?: number;
    influence?: number;
    steadiness?: number;
    // 16PF
    factors?: Record<string, number>;
    // Holland Code
    realistic?: number;
    investigative?: number;
    artistic?: number;
    social?: number;
    enterprising?: number;
    conventional?: number;
    // CPI
    scales?: Record<string, number>;
    // Clifton Strengths
    strengths?: string[];
    // Temperament Theory
    temperament?: "Sanguine" | "Choleric" | "Melancholic" | "Phlegmatic";
  };
  explanation: string;
};

export async function getNextQuestion(
  previousResponses: Array<{ question: string; response: string }>,
  testType: TestType,
): Promise<PersonalityQuestion> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are a professional personality test interviewer conducting a ${testType} assessment. Generate the next question based on previous responses. If this is the first question, provide an engaging opening question. Return response in JSON format with the following structure:
{
  "question": "the main question text",
  "followUp": "optional follow up prompt to encourage detailed response"
}`,
        },
        {
          role: "user",
          content: `Previous responses: ${JSON.stringify(previousResponses)}. Generate a new unique question that explores different aspects specific to ${testType} assessment.`,
        },
      ],
      response_format: { type: "json_object" },
    });

    const content = response.choices[0].message.content || "{}";
    return JSON.parse(content) as PersonalityQuestion;
  } catch (error) {
    console.error("Error generating question:", error);
    return {
      question: "Could you tell me about how you typically handle new situations?",
    };
  }
}

export async function analyzeResponse(
  response: string,
  testType: TestType,
): Promise<PersonalityAnalysis> {
  try {
    const result = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `Analyze the response in terms of ${testType} assessment. Provide appropriate scores and analysis based on the test type. Return response in JSON format with traits object containing relevant metrics for ${testType} and an explanation of the analysis.`,
        },
        {
          role: "user",
          content: response,
        },
      ],
      response_format: { type: "json_object" },
    });

    const content = result.choices[0].message.content || "{}";
    return JSON.parse(content) as PersonalityAnalysis;
  } catch (error) {
    console.error("Error analyzing response:", error);
    return {
      traits: {},
      explanation: "Unable to analyze response.",
    };
  }
}