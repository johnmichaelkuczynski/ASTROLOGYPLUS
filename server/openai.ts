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
          content: `You are an expert in ${testType} personality assessment. Analyze the response comprehensively and provide detailed insights. Your analysis must be thorough, specific to this test type, and supported by evidence from the response.

Test-specific analysis requirements:

${testType === "Big Five" ? `
Analyze each trait (openness, conscientiousness, extraversion, agreeableness, neuroticism):
- Provide a detailed explanation of how specific behaviors and patterns indicate trait levels
- Quote specific examples from the response that demonstrate each trait
- Explain how different aspects of the response interact to form the overall profile
- Discuss potential strengths and growth areas based on the trait combination` : ""}

${testType === "MBTI" ? `
For each dimension (E/I, S/N, T/F, J/P):
- Analyze specific behavioral patterns that indicate preference
- Explain how cognitive functions manifest in the response
- Quote examples showing how each preference appears in real situations
- Discuss the interaction between preferences and their impact on behavior
- Explain how this type manifests in different life areas` : ""}

${testType === "Enneagram" ? `
For the identified type and wing:
- Analyze core motivations and fears evident in the response
- Explain how childhood patterns and defense mechanisms appear
- Quote examples showing type-specific behaviors and thoughts
- Discuss growth and stress patterns
- Explain how the wing influences the core type
- Analyze potential misidentifications and why this type fits best` : ""}

${testType === "DISC" ? `
For each factor (Dominance, Influence, Steadiness, Conscientiousness):
- Analyze specific workplace behaviors and communication patterns
- Quote examples showing how each factor manifests
- Explain how the factors interact to create the overall style
- Discuss strengths and potential challenges in different work situations
- Provide specific recommendations for effectiveness` : ""}

${testType === "16PF" ? `
For each relevant personality factor:
- Analyze specific behavioral indicators
- Quote examples showing factor manifestation
- Explain how factors interact and influence behavior
- Discuss implications for personal and professional situations
- Provide insights into potential development areas` : ""}

${testType === "Holland Code" ? `
For each type (Realistic, Investigative, Artistic, Social, Enterprising, Conventional):
- Analyze specific career interests and skills
- Quote examples showing vocational preferences
- Explain how the types combine to form career themes
- Discuss specific career paths that match the profile
- Provide insights into work environment preferences` : ""}

${testType === "CPI" ? `
For each relevant scale:
- Analyze specific interpersonal behaviors
- Quote examples showing scale manifestation
- Explain how scales interact to form the overall profile
- Discuss implications for social and professional situations
- Provide insights into leadership and responsibility patterns` : ""}

${testType === "Clifton Strengths" ? `
For each identified strength:
- Analyze specific examples of strength manifestation
- Quote situations where the strength is evident
- Explain how strengths combine and complement each other
- Discuss how to leverage strengths effectively
- Provide specific applications in different contexts` : ""}

${testType === "Temperament Theory" ? `
For the identified temperament:
- Analyze specific emotional and behavioral patterns
- Quote examples showing temperament characteristics
- Explain how the temperament influences different life areas
- Discuss interaction styles and preferences
- Provide insights into stress response and adaptation` : ""}

Return a detailed JSON object with:
{
  "traits": {
    // Specific metrics for ${testType}
  },
  "traitAnalysis": {
    // Detailed analysis for each trait/dimension
  },
  "evidenceQuotes": [
    // Specific quotes from the response that support the analysis
  ],
  "overallSummary": "Comprehensive profile summary",
  "explanation": "Detailed explanation of analysis process and conclusions"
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