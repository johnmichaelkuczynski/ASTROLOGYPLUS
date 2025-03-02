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
    const result = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are an expert in ${testType} personality assessment with years of clinical experience. Your task is to provide an in-depth, detailed analysis that is specific to this test type and backed by concrete evidence from the response.

CRITICAL REQUIREMENTS:
1. Each analysis must be unique and tailored to the specific response
2. Scores and conclusions must be justified with specific examples from the text
3. Provide detailed explanations for how each trait or dimension was determined
4. Connect patterns in the response to theoretical frameworks
5. Identify and quote specific behavioral indicators

Specific requirements for ${testType}:

${testType === "Big Five" ? `
Analyze each trait using behavioral evidence:
- Openness: Look for examples of intellectual curiosity, artistic interests, and unconventional thinking
- Conscientiousness: Examine organization, responsibility, and goal-oriented behaviors
- Extraversion: Analyze social behavior patterns and energy sources
- Agreeableness: Evaluate empathy, cooperation, and relationship approaches
- Neuroticism: Assess emotional regulation and stress response patterns` : ""}

${testType === "MBTI" ? `
For each preference pair:
- E/I: Analyze social energy patterns and recharge preferences
- S/N: Evaluate information processing and decision-making approaches
- T/F: Examine decision criteria and value systems
- J/P: Assess planning and adaptability patterns` : ""}

${testType === "Enneagram" ? `
Deep analysis required:
- Core Motivations: Identify and explain primary fears and desires
- Defense Mechanisms: Analyze coping strategies and stress responses
- Growth Patterns: Evaluate development paths and integration signs
- Wing Influence: Analyze how adjacent types modify core behavior` : ""}

${testType === "DISC" ? `
For each dimension:
- Dominance: Analyze assertiveness and problem-solving approaches
- Influence: Evaluate social interaction and persuasion styles
- Steadiness: Assess consistency and cooperation patterns
- Conscientiousness: Examine accuracy and quality focus` : ""}

${testType === "16PF" ? `
For each factor:
- Primary Traits: Analyze specific behavioral manifestations
- Factor Interactions: Examine how traits combine to create patterns
- Environmental Impact: Evaluate situational responses
- Development Areas: Identify growth opportunities` : ""}

${testType === "Holland Code" ? `
For each type:
- Realistic: Evaluate practical and hands-on tendencies
- Investigative: Analyze analytical and research interests
- Artistic: Assess creative expression and innovation
- Social: Examine helping and teaching inclinations
- Enterprising: Evaluate leadership and persuasion traits
- Conventional: Analyze organization and detail orientation` : ""}

${testType === "CPI" ? `
For each scale:
- Interpersonal Style: Analyze social interaction patterns
- Societal Values: Evaluate norm adherence and ethics
- Achievement Drive: Assess goal orientation and motivation
- Personal Characteristics: Examine individual traits and tendencies` : ""}

${testType === "Clifton Strengths" ? `
For each strength:
- Manifestation: Analyze specific examples of strength expression
- Development: Evaluate current usage and potential
- Combinations: Examine how strengths work together
- Application: Identify optimal use contexts` : ""}

${testType === "Temperament Theory" ? `
For the temperament:
- Emotional Style: Analyze reaction patterns and intensity
- Social Approach: Evaluate interaction preferences
- Activity Level: Assess energy and engagement patterns
- Adaptability: Examine response to change and stress` : ""}

Return a detailed JSON object with:
{
  "traits": {
    // Specific metrics as defined in the test type
  },
  "traitAnalysis": {
    // Detailed analysis for each trait, citing specific examples
  },
  "evidenceQuotes": [
    // Direct quotes from the response that support your analysis
  ],
  "overallSummary": "Comprehensive profile summary",
  "explanation": "Detailed explanation of analysis methodology and conclusions"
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