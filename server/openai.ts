import OpenAI from "openai";
import { TestType } from "@shared/schema";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY,
  timeout: 30000, // 30 second timeout
  maxRetries: 2   // Allow 2 retries
});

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
  traitAnalysis: Record<string, string>;
  evidenceQuotes: string[];
  overallSummary: string;
};

function normalizeScore(score: number | string | undefined): number {
  if (score === undefined) return 0;
  if (typeof score === 'string') {
    // Try to parse percentage strings like "75%" or "75"
    const numValue = parseFloat(score.replace('%', ''));
    if (isNaN(numValue)) return 0;
    score = numValue;
  }
  // If score is already between 0 and 1, return it
  if (score >= 0 && score <= 1) return score;
  // Otherwise, assume it's a percentage and convert to decimal
  return Math.max(0, Math.min(1, score / 100));
}

function normalizeTraits(traits: PersonalityResults, testType: TestType): PersonalityResults {
  if (!traits) return {};

  switch (testType) {
    case "Big Five":
      return {
        openness: normalizeScore(traits.openness),
        conscientiousness: normalizeScore(traits.conscientiousness),
        extraversion: normalizeScore(traits.extraversion),
        agreeableness: normalizeScore(traits.agreeableness),
        neuroticism: normalizeScore(traits.neuroticism),
      };
    case "DISC":
      return {
        dominance: normalizeScore(traits.dominance),
        influence: normalizeScore(traits.influence),
        steadiness: normalizeScore(traits.steadiness),
        conscientiousness: normalizeScore(traits.conscientiousness),
      };
    case "Holland Code":
      return {
        realistic: normalizeScore(traits.realistic),
        investigative: normalizeScore(traits.investigative),
        artistic: normalizeScore(traits.artistic),
        social: normalizeScore(traits.social),
        enterprising: normalizeScore(traits.enterprising),
        conventional: normalizeScore(traits.conventional),
      };
    case "16PF":
      if (traits.scales) {
        const normalizedScales: Record<string, number> = {};
        Object.entries(traits.scales).forEach(([key, value]) => {
          normalizedScales[key] = normalizeScore(value);
        });
        return { scales: normalizedScales };
      }
      return { scales: {} };
    case "CPI":
      if (traits.scales) {
        const normalizedScales: Record<string, number> = {};
        Object.entries(traits.scales).forEach(([key, value]) => {
          normalizedScales[key] = normalizeScore(value);
        });
        return { scales: normalizedScales };
      }
      return { scales: {} };
    case "Enneagram":
      return {
        type: Math.max(1, Math.min(9, Math.round(Number(traits.type) || 1))),
        wing: Math.max(1, Math.min(9, Math.round(Number(traits.wing) || 1))),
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
          content: `You are a professional personality test interviewer conducting a ${testType} assessment. Generate the next question based on previous responses. If this is the first question, provide an engaging opening question. 

Your questions should be highly specific and designed to elicit detailed, personal responses. Each question should build upon previous responses to explore new aspects of the personality dimension being assessed.

Test-specific guidelines:
${testType === "Big Five" ? `
- For Openness: Ask about creativity, intellectual curiosity, and openness to new experiences
- For Conscientiousness: Explore organization, responsibility, and goal-oriented behavior
- For Extraversion: Investigate social interaction preferences and energy sources
- For Agreeableness: Examine empathy, cooperation, and interpersonal relationships
- For Neuroticism: Look into emotional stability and stress response patterns` : ""}

${testType === "MBTI" ? `
- For E/I: Explore energy sources and social interaction preferences
- For S/N: Investigate information processing and decision-making approaches
- For T/F: Examine decision-making criteria and value systems
- For J/P: Look into lifestyle preferences and organization styles` : ""}

${testType === "Enneagram" ? `
- Focus on core motivations and fears
- Explore childhood patterns and defense mechanisms
- Investigate stress and growth patterns
- Look into relationship dynamics
- Examine decision-making processes` : ""}

${testType === "DISC" ? `
- Investigate workplace communication styles
- Explore leadership approaches
- Look into conflict resolution methods
- Examine team dynamics preferences
- Investigate stress response patterns` : ""}

${testType === "16PF" ? `
- Explore warmth and social boldness
- Investigate reasoning and problem-solving approaches
- Look into emotional stability
- Examine rule-consciousness and perfectionism
- Investigate openness to change` : ""}

${testType === "Holland Code" ? `
- Explore specific work activities preferences
- Investigate skill development patterns
- Look into career values and goals
- Examine preferred work environments
- Investigate problem-solving approaches` : ""}

${testType === "CPI" ? `
- Explore social interaction patterns
- Investigate leadership and responsibility
- Look into self-control and maturity
- Examine interpersonal attitudes
- Investigate achievement motivation` : ""}

${testType === "Clifton Strengths" ? `
- Explore specific achievement situations
- Investigate natural talents and abilities
- Look into preferred work methods
- Examine learning patterns
- Investigate relationship building approaches` : ""}

${testType === "Temperament Theory" ? `
- Explore emotional response patterns
- Investigate social interaction preferences
- Look into activity and energy levels
- Examine adaptability to change
- Investigate stress coping mechanisms` : ""}

Return response in JSON format with the following structure:
{
  "question": "A specific, contextual question based on previous responses",
  "followUp": "A prompt encouraging detailed, personal examples"
}`,
        },
        {
          role: "user",
          content: `Previous responses: ${JSON.stringify(previousResponses)}. Generate a new unique question that deeply explores specific aspects of ${testType} not yet covered in previous responses.`,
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
    const result = await Promise.race([
      openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: `You are an expert in ${testType} personality assessment with years of clinical experience. Your task is to provide an in-depth, detailed analysis that is specific to this test type and backed by concrete evidence from the response.

CRITICAL REQUIREMENTS FOR NUMERICAL SCORES:
1. All numerical scores MUST be provided as integers between 0 and 100
2. Never return decimals or percentages with % symbols
3. Never return 0 unless there is absolutely no evidence for a trait
4. Always provide a score between 20-80 if there is any evidence at all
5. Format example: "openness": 65 (not 0.65 or "65%" or 0)

Specific scoring requirements for ${testType}:

${testType === "Big Five" ? `
You must return these exact fields with scores 0-100:
{
  "openness": 75,        // Example score
  "conscientiousness": 60,
  "extraversion": 45,
  "agreeableness": 80,
  "neuroticism": 30
}` : ""}

${testType === "Holland Code" ? `
You must return these exact fields with scores 0-100:
{
  "realistic": 65,      // Example score
  "investigative": 70,
  "artistic": 55,
  "social": 45,
  "enterprising": 80,
  "conventional": 35
}` : ""}

${testType === "DISC" ? `
You must return these exact fields with scores 0-100:
{
  "dominance": 75,     // Example score
  "influence": 60,
  "steadiness": 45,
  "conscientiousness": 80
}` : ""}

${testType === "CPI" ? `
Return relevant scales with scores 0-100:
{
  "scales": {
    "dominance": 75,    // Example score
    "sociability": 60,
    "self_acceptance": 45,
    // Add other relevant scales
  }
}` : ""}

${testType === "16PF" ? `
Return relevant factors with scores 0-100:
{
  "factors": {
    "warmth": 75,       // Example score
    "reasoning": 60,
    "emotional_stability": 45,
    // Add other relevant factors
  }
}` : ""}

${testType === "MBTI" ? `
Return exact letter preferences (no scores):
{
  "mindEnergy": "E",          // Must be "E" or "I"
  "informationProcessing": "N", // Must be "S" or "N"
  "decisionMaking": "T",      // Must be "T" or "F"
  "lifestyle": "J"           // Must be "J" or "P"
}` : ""}

${testType === "Enneagram" ? `
Return type and wing as numbers:
{
  "type": 3,    // Must be 1-9
  "wing": 4     // Must be 1-9, adjacent to type
}` : ""}

${testType === "Clifton Strengths" ? `
Return exactly 5 strengths as strings:
{
  "strengths": [
    "Achiever",
    "Strategic",
    "Learner",
    "Individualization",
    "Analytical"
  ]
}` : ""}

${testType === "Temperament Theory" ? `
Return single temperament type:
{
  "temperament": "Sanguine"  // Must be one of: "Sanguine", "Choleric", "Melancholic", "Phlegmatic"
}` : ""}

Return a JSON object with:
{
  "traits": {
    // Scores as specified above for this test type
  },
  "traitAnalysis": {
    // Detailed analysis for each trait
  },
  "evidenceQuotes": [
    // Supporting quotes from the response
  ],
  "overallSummary": "Brief overall summary",
  "explanation": "Detailed explanation of analysis process"
}`,
          },
          {
            role: "user",
            content: response,
          },
        ],
        response_format: { type: "json_object" },
      }),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error("Analysis timed out after 30 seconds")), 30000)
      )
    ]);

    const content = result.choices[0].message.content || "{}";
    const analysis = JSON.parse(content) as PersonalityAnalysis;
    analysis.traits = normalizeTraits(analysis.traits, testType);
    return analysis;
  } catch (error) {
    console.error("Error analyzing response:", error);
    throw error; // Re-throw to be handled by the client
  }
}