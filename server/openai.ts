import OpenAI from "openai";
import { TestType } from "@shared/schema";

const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY,
  timeout: 30000,
  maxRetries: 2
});

type PersonalityQuestion = {
  question: string;
  followUp?: string;
};

interface TrueFlameProfile {
  romanticStyle: {
    attractionTriggers: string[];
    intimacyNeeds: string[];
    expressionStyle: string;
  };
  idealPartnerTraits: {
    essential: string[];
    bestMatches: string[];
    compatibility: Record<string, number>;
  };
  matchingGuidance: {
    whereToFind: string[];
    connectionStrategies: string[];
  };
}

interface PersonalityResults {
  // Big Five results
  openness?: number;
  conscientiousness?: number;
  extraversion?: number;
  agreeableness?: number;
  neuroticism?: number;

  // MBTI results
  mindEnergy?: string;
  informationProcessing?: string;
  decisionMaking?: string;
  lifestyle?: string;

  // DISC results
  dominance?: number;
  influence?: number;
  steadiness?: number;

  // Holland Code results
  realistic?: number;
  investigative?: number;
  artistic?: number;
  social?: number;
  enterprising?: number;
  conventional?: number;

  // True Flame results
  trueFlamePotential?: TrueFlameProfile;
}

interface PersonalityAnalysis {
  traits: PersonalityResults;
  traitAnalysis: Record<string, string>;
  evidenceQuotes: string[];
  overallSummary: string;
  analysisProcess: string;
}

async function getNextQuestion(
  previousResponses: Array<{ question: string; response: string }>,
  testType: TestType,
): Promise<PersonalityQuestion> {
  try {
    const systemPrompt = testType === "True Flame"
      ? `You are an expert matchmaker helping people find their ideal romantic match. Generate questions that explore:
         - What initially attracts them to others (physical and personality traits)
         - Their relationship patterns and dealbreakers
         - Their emotional needs and love language
         - Their ideal relationship dynamic
         - Where they're most likely to find compatible partners

         Focus on gathering specific details about their romantic preferences and compatibility factors.

         Return your response in this exact JSON format:
         {
           "question": "Your question here",
           "followUp": "Optional followup prompt"
         }`
      : `You are an expert ${testType} assessment professional. Generate questions that explore core aspects of ${testType} analysis.

         Return your response in this exact JSON format:
         {
           "question": "Your question here",
           "followUp": "Optional followup prompt"
         }`;

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: `Previous responses: ${JSON.stringify(previousResponses)}. Generate the next question to build a complete ${testType} profile.`,
        },
      ],
      response_format: { type: "json_object" }
    });

    const content = response.choices[0].message.content || "{}";
    return JSON.parse(content) as PersonalityQuestion;
  } catch (error) {
    console.error("Error generating question:", error);
    throw error;
  }
}

async function analyzeResponse(
  response: string,
  testType: TestType,
): Promise<PersonalityAnalysis> {
  try {
    const systemPrompt = testType === "True Flame"
      ? `You are an expert matchmaker helping people find their true romantic match. 
         Based on their response, provide detailed insights about:

         1. Romantic Compatibility Profile:
         - Their attraction patterns and preferences
         - Their emotional needs and love language
         - Their relationship style and approach to intimacy
         - Their ideal match characteristics and deal-breakers

         2. Matching Recommendations:
         - Specific personality types they would match well with
         - Where they're most likely to find compatible partners
         - How to recognize potential matches
         - Connection strategies for building relationships

         Return your analysis in this exact JSON format:
         {
           "traits": {
             "trueFlamePotential": {
               "romanticStyle": {
                 "attractionTriggers": ["specific traits that attract them"],
                 "intimacyNeeds": ["emotional and intimate connection needs"],
                 "expressionStyle": "how they express love and affection"
               },
               "idealPartnerTraits": {
                 "essential": ["must-have qualities in a partner"],
                 "bestMatches": ["specific personality types they match with"]
               },
               "matchingGuidance": {
                 "whereToFind": ["specific places or contexts to meet matches"],
                 "connectionStrategies": ["how to build connection with matches"]
               }
             }
           },
           "traitAnalysis": {
             "romanticStyle": "detailed analysis of their romantic approach",
             "partnerPreferences": "analysis of their ideal match preferences",
             "connectionPotential": "insights about their relationship potential"
           },
           "evidenceQuotes": ["relevant quotes about their romantic patterns"],
           "overallSummary": "comprehensive romantic compatibility summary",
           "analysisProcess": "explanation of the matching analysis approach"
         }`
      : `You are an expert ${testType} assessment professional.
         Analyze the response for core ${testType} traits and provide your analysis in this exact JSON format:
         {
           "traits": {
             "openness": 0.85,
             "conscientiousness": 0.75,
             "extraversion": 0.65,
             "agreeableness": 0.80,
             "neuroticism": 0.45
           },
           "traitAnalysis": {
             "openness": "detailed analysis of openness",
             "conscientiousness": "detailed analysis of conscientiousness"
           },
           "evidenceQuotes": ["relevant quote 1", "relevant quote 2"],
           "overallSummary": "comprehensive personality summary",
           "analysisProcess": "explanation of analysis method"
         }`;

    const result = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: `Analyze this response in detail: ${response}`,
        },
      ],
      response_format: { type: "json_object" }
    });

    const content = result.choices[0].message.content || "{}";
    return JSON.parse(content) as PersonalityAnalysis;
  } catch (error) {
    console.error("Error analyzing response:", error);
    throw error;
  }
}

export { getNextQuestion, analyzeResponse };