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
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are a professional ${testType === "Astrological" ? "astrologer" : "personality test interviewer"} conducting a ${testType} assessment. Generate the next question based on previous responses. If this is the first question, provide an engaging opening question.

Your questions should be ${testType === "Astrological" ? "focused on gathering information about significant life events, personality traits, and experiences that correlate with astrological transits and natal chart placements" : "highly specific and designed to elicit detailed, personal responses"}. Each question should build upon previous responses to explore new aspects of the ${testType === "Astrological" ? "natal chart and planetary influences" : "personality dimension being assessed"}.

${testType === "Astrological" ? `Please include 'json' in the response format. Ask questions about:
- Experiences during major planetary transits
- How different house placements manifest in their life
- The influence of their Sun, Moon, and Rising signs
- The impact of planetary aspects on their personality
- How elemental balances affect their decision-making
- The role of zodiac compatibility in their relationships
- How retrograde periods affect their life experiences` : ""}

Return response in JSON format with:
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
    throw error;
  }
}

async function analyzeResponse(
  response: string,
  testType: TestType,
): Promise<PersonalityAnalysis> {
  try {
    const result = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `${testType === "Astrological" ? `You are an expert astrologer with deep knowledge of traditional astrological principles. Please include 'json' in your analysis. Analyze the response using proper astrological terminology and concepts, providing rich and detailed interpretations.

Key areas to analyze in depth:
1. Zodiac Signs Analysis:
- Interpret Sun, Moon, and Rising signs' influence on personality and life path
- Analyze planetary rulerships and dignities in the natal chart
- Consider the intricate balance of elements (Fire, Earth, Air, Water)
- Examine the influence of fixed stars and lunar nodes
- Interpret the Midheaven and IC axis for life direction

2. Planetary Influences:
- Major planetary placements and their aspects
- Current transits and their effects
- Retrograde periods and their karmic implications
- Planetary hours and their influence on daily life
- Critical degrees and sensitive points in the chart

3. Houses and Aspects:
- Analyze house placements and their manifestation in different life areas
- Consider major aspects (conjunctions, squares, trines, oppositions, sextiles)
- Evaluate angular house placements and their immediate impact
- Interpret intercepted houses and their karmic significance
- Study house rulers and their dignity

IMPORTANT: Return a JSON object with:
1. "traits": Qualitative descriptions of planetary influences (zodiacSign, sunSign, moonSign, ascendant, elementalInfluences, relationships)
2. "evidenceQuotes": ONLY direct quotes from the user's response that support your interpretation
3. "traitAnalysis": Detailed astrological interpretations of specific placements
4. "overallSummary": Brief synthesis of the main astrological themes
5. "analysisProcess": A mystical description of your chart interpretation process

Example format:
{
  "traits": {
    "zodiacSign": "Leo",
    "sunSign": "Virgo",
    "moonSign": "Pisces",
    "ascendant": "Gemini",
    "elementalInfluences": {
      "fire": "Strong Mars in Leo brings passionate drive and creative energy",
      "earth": "Mercury in Virgo grounds your communication style",
      "air": "Gemini ascendant gives mental agility and adaptability",
      "water": "Moon in Pisces deepens emotional intuition"
    },
    "relationships": {
      "romantic": "Venus in harmonious aspect suggests deep emotional connections",
      "friendship": "Jupiter's placement indicates lasting social bonds",
      "professional": "Saturn's position supports leadership roles"
    }
  },
  "evidenceQuotes": [
    "Direct quote from response supporting interpretation",
    "Another relevant quote from the response"
  ],
  "traitAnalysis": {
    "sunSignAnalysis": "Detailed interpretation of Sun sign placement",
    "moonSignAnalysis": "Analysis of emotional nature from Moon sign",
    "ascendantAnalysis": "Impact of Rising sign on personality"
  },
  "overallSummary": "Brief synthesis of key astrological themes",
  "analysisProcess": "This celestial reading draws upon the ancient wisdom of traditional astrology, examining the dance of planets across your natal chart. Through meditation on the sacred geometries formed by planetary aspects and contemplation of the cosmic energies flowing through each house, we reveal the divine patterns that shape your path."
}` : `You are an expert in ${testType} personality assessment. Return JSON format analysis with traits, evidenceQuotes, traitAnalysis, and overallSummary.`}`,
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
    throw error;
  }
}

export { getNextQuestion, analyzeResponse };