import OpenAI from "openai";
import { TestType } from "@shared/schema";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

type PersonalityQuestion = {
  question: string;
  followUp?: string;
};

type PersonalityResults = {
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

type PersonalityAnalysis = {
  traits: PersonalityResults;
  explanation: string;
  traitAnalysis: Record<string, string>; // Detailed analysis for each trait
  evidenceQuotes: string[]; // Key quotes from responses that informed the analysis
  overallSummary: string; // High-level summary of personality profile
};

function normalizeScore(score: number): number {
  return Math.max(0, Math.min(1, score));
}

function normalizeTraits(traits: PersonalityResults, testType: TestType): PersonalityResults {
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
          content: `You are a professional personality test interviewer conducting a ${testType} assessment. Generate the next question based on previous responses. If this is the first question, provide an engaging opening question. Consider the following test-specific guidelines:

For ${testType}:
${testType === "Big Five" ? "Focus on questions that reveal openness, conscientiousness, extraversion, agreeableness, and neuroticism." : ""}
${testType === "MBTI" ? "Focus on questions that help determine E/I, S/N, T/F, and J/P preferences." : ""}
${testType === "Enneagram" ? "Focus on questions that help identify the primary type (1-9) and wing." : ""}
${testType === "DISC" ? "Focus on questions about workplace behavior, leadership style, and communication preferences." : ""}
${testType === "16PF" ? "Focus on questions that assess the primary personality factors." : ""}
${testType === "Holland Code" ? "Focus on questions about career interests, work preferences, and skills." : ""}
${testType === "CPI" ? "Focus on questions about interpersonal behavior, social norms, and values." : ""}
${testType === "Clifton Strengths" ? "Focus on questions about natural talents, achievements, and situations where the person excels." : ""}
${testType === "Temperament Theory" ? "Focus on questions about emotional responses, activity levels, and social interaction patterns." : ""}

Return response in JSON format with the following structure:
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
          content: `You are an expert in ${testType} personality assessment. Analyze the response comprehensively and provide detailed insights according to these guidelines:

For numerical scores, always use values between 0 and 1 (e.g., 0.7 for 70%).

Test-specific requirements:
${testType === "Big Five" ? `
- Score each trait (openness, conscientiousness, extraversion, agreeableness, neuroticism) from 0 to 1
- Explain how specific response elements indicate each trait level
- Connect behavioral examples to trait scores` : ""}
${testType === "MBTI" ? `
- Determine each dimension (E/I, S/N, T/F, J/P)
- Provide specific evidence for each preference
- Explain how responses indicate cognitive functions` : ""}
${testType === "Enneagram" ? `
- Identify primary type (1-9) and wing
- Explain core motivations and fears
- Connect response patterns to type characteristics` : ""}
${testType === "DISC" ? `
- Score each factor (dominance, influence, steadiness, conscientiousness) from 0 to 1
- Analyze behavioral tendencies
- Connect workplace scenarios to DISC profile` : ""}
${testType === "16PF" ? `
- Provide normalized factor scores (0-1) for relevant personality factors
- Explain how responses indicate each factor
- Describe behavioral implications` : ""}
${testType === "Holland Code" ? `
- Score each type (realistic, investigative, artistic, social, enterprising, conventional) from 0 to 1
- Connect interests to career themes
- Explain vocational implications` : ""}
${testType === "CPI" ? `
- Provide normalized scale scores (0-1) for relevant scales
- Analyze interpersonal style
- Connect responses to social outcomes` : ""}
${testType === "Clifton Strengths" ? `
- Identify top 5 strengths
- Provide specific examples from responses
- Explain how strengths manifest` : ""}
${testType === "Temperament Theory" ? `
- Identify primary temperament (Sanguine/Choleric/Melancholic/Phlegmatic)
- Analyze emotional patterns
- Connect responses to temperament characteristics` : ""}

Return a JSON object with:
{
  "traits": {
    // Relevant metrics for ${testType}
  },
  "traitAnalysis": {
    // For each trait/dimension, provide detailed analysis
  },
  "evidenceQuotes": [
    // Key quotes from the response that informed the analysis
  ],
  "overallSummary": "High-level summary of personality profile",
  "explanation": "Detailed explanation of the analysis process"
}`,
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
      traitAnalysis: {},
      evidenceQuotes: [],
      overallSummary: "Unable to analyze response.",
      explanation: "An error occurred during analysis.",
    };
  }
}