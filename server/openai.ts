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
    // Big Five results (all scores 0-1)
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
    // Enneagram results (type: 1-9, wing: adjacent type)
    type?: number;
    wing?: number;
    // DISC results (all scores 0-1)
    dominance?: number;
    influence?: number;
    steadiness?: number;
    conscientiousness?: number;
    // 16PF results (all scores 0-1)
    factors?: Record<string, number>;
    // Holland Code results (all scores 0-1)
    realistic?: number;
    investigative?: number;
    artistic?: number;
    social?: number;
    enterprising?: number;
    conventional?: number;
    // CPI results (all scores 0-1)
    scales?: Record<string, number>;
    // Clifton Strengths results (top 5 strengths)
    strengths?: string[];
    // Temperament Theory results
    temperament?: "Sanguine" | "Choleric" | "Melancholic" | "Phlegmatic";
  };
  explanation: string;
};

function normalizeScore(score: number): number {
  return Math.max(0, Math.min(1, score));
}

function normalizeTraits(traits: PersonalityAnalysis['traits'], testType: TestType): PersonalityAnalysis['traits'] {
  switch (testType) {
    case "Big Five":
      return {
        openness: normalizeScore(traits.openness || 0),
        conscientiousness: normalizeScore(traits.conscientiousness || 0),
        extraversion: normalizeScore(traits.extraversion || 0),
        agreeableness: normalizeScore(traits.agreeableness || 0),
        neuroticism: normalizeScore(traits.neuroticism || 0),
      };
    case "DISC":
      return {
        dominance: normalizeScore(traits.dominance || 0),
        influence: normalizeScore(traits.influence || 0),
        steadiness: normalizeScore(traits.steadiness || 0),
        conscientiousness: normalizeScore(traits.conscientiousness || 0),
      };
    case "Holland Code":
      return {
        realistic: normalizeScore(traits.realistic || 0),
        investigative: normalizeScore(traits.investigative || 0),
        artistic: normalizeScore(traits.artistic || 0),
        social: normalizeScore(traits.social || 0),
        enterprising: normalizeScore(traits.enterprising || 0),
        conventional: normalizeScore(traits.conventional || 0),
      };
    case "16PF":
      if (traits.factors) {
        const normalizedFactors: Record<string, number> = {};
        Object.entries(traits.factors).forEach(([key, value]) => {
          normalizedFactors[key] = normalizeScore(value);
        });
        return { factors: normalizedFactors };
      }
      return {};
    case "CPI":
      if (traits.scales) {
        const normalizedScales: Record<string, number> = {};
        Object.entries(traits.scales).forEach(([key, value]) => {
          normalizedScales[key] = normalizeScore(value);
        });
        return { scales: normalizedScales };
      }
      return {};
    case "Enneagram":
      return {
        type: Math.max(1, Math.min(9, Math.round(traits.type || 1))),
        wing: Math.max(1, Math.min(9, Math.round(traits.wing || 1))),
      };
    case "MBTI":
      return {
        mindEnergy: traits.mindEnergy || "E",
        informationProcessing: traits.informationProcessing || "S",
        decisionMaking: traits.decisionMaking || "T",
        lifestyle: traits.lifestyle || "J",
      };
    case "Clifton Strengths":
      return {
        strengths: traits.strengths?.slice(0, 5) || [],
      };
    case "Temperament Theory":
      return {
        temperament: traits.temperament || "Sanguine",
      };
    default:
      return traits;
  }
}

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
          content: `You are an expert in ${testType} personality assessment. Analyze the response and provide scores according to these guidelines:

For numerical scores, always use values between 0 and 1 (e.g., 0.7 for 70%).

Test-specific guidelines:
- Big Five: Score each trait (openness, conscientiousness, extraversion, agreeableness, neuroticism) from 0 to 1
- DISC: Score each factor (dominance, influence, steadiness, conscientiousness) from 0 to 1
- Holland Code: Score each type (realistic, investigative, artistic, social, enterprising, conventional) from 0 to 1
- 16PF: Provide normalized factor scores (0-1) for relevant personality factors
- CPI: Provide normalized scale scores (0-1) for relevant scales
- Enneagram: Identify primary type (1-9) and wing
- MBTI: Determine each dimension (E/I, S/N, T/F, J/P)
- Clifton Strengths: List top 5 strengths (no scores needed)
- Temperament Theory: Identify primary temperament (Sanguine/Choleric/Melancholic/Phlegmatic)

Return response in JSON format with appropriate traits for ${testType} and an explanation.`,
        },
        {
          role: "user",
          content: response,
        },
      ],
      response_format: { type: "json_object" },
    });

    const content = result.choices[0].message.content || "{}";
    const analysis = JSON.parse(content) as PersonalityAnalysis;
    analysis.traits = normalizeTraits(analysis.traits, testType);
    return analysis;
  } catch (error) {
    console.error("Error analyzing response:", error);
    return {
      traits: {},
      explanation: "Unable to analyze response.",
    };
  }
}