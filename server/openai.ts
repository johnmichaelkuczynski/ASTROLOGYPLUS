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

type PersonalityResults = {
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
  elementalInfluences?: {
    fire: string;
    earth: string;
    air: string;
    water: string;
  };
  relationships?: {
    romantic: string;
    friendship: string;
    professional: string;
  };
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
    romanticStyle: {
      attractionTriggers: string[];
      expressionStyle: string;
      intimacyNeeds: string[];
    };
    idealPartnerTraits: {
      essential: string[];
      complementary: string[];
      challenging: string[];
    };
    attractionPatterns: {
      initialAttractions: string[];
      deeperConnections: string[];
      redFlags: string[];
    };
    relationshipDynamics: {
      communicationStyle: string;
      emotionalBonds: string;
      growthAreas: string[];
    };
    compatibilityInsights: {
      bestMatches: string[];
      matchReasons: string[];
      potentialChallenges: string[];
    };
    matchingGuidance: {
      whereToFind: string[];
      howToRecognize: string[];
      connectionStrategies: string[];
    };
  };
};

type PersonalityAnalysis = {
  traits: PersonalityResults;
  traitAnalysis: Record<string, string>;
  evidenceQuotes: string[];
  overallSummary: string;
  analysisProcess: string;
};

async function getNextQuestion(
  previousResponses: Array<{ question: string; response: string }>,
  testType: TestType,
): Promise<PersonalityQuestion> {
  try {
    const systemPrompt = testType === "True Flame" 
      ? `You are an expert matchmaker and relationship coach helping someone understand their ideal romantic matches. Generate questions that explore:

         - Their attraction patterns and what draws them to others
         - Their relationship history and what they've learned
         - Their emotional needs and communication style in relationships
         - Their ideal partner qualities and deal-breakers
         - Their romantic aspirations and relationship goals

         Each question should help build a detailed profile for romantic compatibility matching.
         Focus on gathering insights about:
         - What initially attracts them to others
         - Their deeper connection needs
         - Their relationship patterns
         - Their ideal relationship dynamic

         Return the response in JSON format with:
         {
           "question": "Your insightful question here",
           "followUp": "Optional follow-up prompt for more detail"
         }`
      : testType === "Comprehensive" 
        ? `You are an expert psychological profiler conducting a comprehensive personality assessment. Generate probing questions that explore:
         - Big Five personality traits
         - MBTI preferences
         - Attachment style patterns
         - Emotional needs and communication style
         - Relationship patterns and preferences
         - Life experiences and values

         Focus on gathering detailed insights about the person's:
         - Past relationship experiences
         - Communication preferences
         - Emotional responses
         - Personal growth journey
         - Values and life goals

         Each question should build upon previous responses to create a complete psychological profile.

         Return the response in JSON format with:
         {
           "question": "Your insightful question here",
           "followUp": "Optional follow-up prompt for more detail"
         }`
        : `You are a professional ${testType === "Astrological" ? "astrologer" : "personality test interviewer"} conducting a ${testType} assessment.
         Return the response in JSON format with:
         {
           "question": "Your insightful question here",
           "followUp": "Optional follow-up prompt for more detail"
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
          content: `Previous responses: ${JSON.stringify(previousResponses)}. Generate a new unique question that deeply explores specific aspects of ${testType} not yet covered in previous responses. Return as JSON.`,
        },
      ],
      response_format: { type: "json_object" },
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
      ? `You are an expert matchmaker analyzing someone's romantic compatibility profile. Analyze the response for:

         1. Attraction & Connection Profile:
         - Initial attraction triggers
         - Deeper connection needs
         - Communication and intimacy style

         2. Ideal Partner Profile:
         - Essential qualities needed
         - Complementary traits that would work well
         - Potential relationship dynamics

         3. Matching Insights:
         - Best personality types for compatibility
         - Where to find potential matches
         - How to recognize compatible partners

         4. Relationship Success Factors:
         - Key compatibility indicators
         - Potential growth areas
         - Connection strategies

         Return a JSON object with detailed matching and compatibility insights focusing on:
         1. "traits": Comprehensive romantic compatibility metrics
         2. "traitAnalysis": Detailed interpretation of matching potential
         3. "evidenceQuotes": Supporting quotes about relationship patterns
         4. "overallSummary": Clear guidance on ideal matches
         5. "analysisProcess": Explanation of the matching approach`
      : testType === "Comprehensive"
        ? `You are an expert psychological profiler synthesizing personality assessment data. Analyze the response for:

1. Core Personality Profile:
- Big Five trait levels
- MBTI type indicators
- Attachment style patterns
- Communication preferences
- Emotional needs and expression

2. Relationship Dynamics:
- Interpersonal patterns
- Conflict resolution style
- Emotional intelligence markers
- Trust and intimacy patterns

3. True Flame Compatibility Profile:
- Ideal partner characteristics
- Complementary personality traits
- Growth potential in relationships
- Relationship success factors

Return a JSON object with:
1. "traits": Comprehensive personality metrics and True Flame compatibility indicators
2. "traitAnalysis": Detailed interpretation of each trait and its relationship implications
3. "evidenceQuotes": Supporting quotes from the response
4. "overallSummary": Synthesis of key findings
5. "analysisProcess": Explanation of the analytical approach used`
        : `You are an expert in ${testType} assessment. Return your analysis in JSON format with the following structure:
         {
           "traits": {},
           "traitAnalysis": {},
           "evidenceQuotes": [],
           "overallSummary": "",
           "analysisProcess": ""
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
          content: `Analyze this response in JSON format: ${response}`,
        },
      ],
      response_format: { type: "json_object" },
    });

    const content = result.choices[0].message.content || "{}";
    return JSON.parse(content) as PersonalityAnalysis;
  } catch (error) {
    console.error("Error analyzing response:", error);
    throw error;
  }
}

export { getNextQuestion, analyzeResponse };