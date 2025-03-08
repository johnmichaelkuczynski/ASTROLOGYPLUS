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
  zodiacSign?: string;
  sunSign?: string;
  moonSign?: string;
  ascendant?: string;
  elementalInfluences?: {fire: string; earth: string; air: string; water: string};
  relationships?: {romantic: string; friendship: string; professional: string};
};

type PersonalityAnalysis = {
  traits: PersonalityResults;
  traitAnalysis: Record<string, string>;
  evidenceQuotes: string[];
  overallSummary: string;
  analysisProcess?: string;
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

${testType === "Astrological" ? `
Test-specific guidelines for Astrological assessment:
- Ask about experiences during major planetary transits
- Explore how different house placements manifest in their life
- Investigate the influence of their Sun, Moon, and Rising signs
- Examine the impact of planetary aspects on their personality
- Look into how elemental balances affect their decision-making
- Consider the role of zodiac compatibility in their relationships
- Explore how retrograde periods affect their life experiences
` : ""}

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
          content: `${testType === "Astrological" ? `You are an expert astrologer with deep knowledge of traditional astrological principles. Analyze the response using proper astrological terminology and concepts, providing rich and detailed interpretations.

Key areas to analyze in depth:
1. Zodiac Signs Analysis:
- Interpret Sun, Moon, and Rising signs' influence on personality and life path
- Analyze planetary rulerships and dignities in the natal chart
- Consider the intricate balance of elements (Fire, Earth, Air, Water) and their impact
- Examine the influence of fixed stars and lunar nodes
- Interpret the Midheaven and IC axis for life direction

2. Planetary Influences:
- Major planetary placements and their aspects, particularly to luminaries
- Current transits and their effects on life circumstances
- Retrograde periods and their karmic implications
- Planetary hours and their influence on daily life
- Critical degrees and sensitive points in the chart

3. Houses and Aspects:
- Analyze house placements and their manifestation in different life areas
- Consider major aspects (conjunctions, squares, trines, oppositions, sextiles)
- Evaluate angular house placements and their immediate impact
- Interpret intercepted houses and their karmic significance
- Study house rulers and their dignity

4. Elemental & Modal Qualities:
- Balance of elements in the chart and their expression
- Cardinal, Fixed, and Mutable qualities in personality expression
- Hemispheric emphasis and its influence on life approach
- Elemental triplicities and their spiritual significance
- Modal crosses and their role in life challenges

5. Predictive Techniques:
- Current progressions and their unfolding narrative
- Upcoming planetary returns and their transformative potential
- Eclipse influences on personal evolution
- Profection years and activated time lords
- Planetary periods and their cyclic influence

6. Traditional Concepts:
- Lots and Arabic Parts significance
- Traditional planetary joys and their manifestation
- Essential and accidental dignities
- Traditional planetary hours and elections
- Fixed star alignments and their ancient meanings

IMPORTANT: For astrological readings, follow these requirements:
1. In "evidenceQuotes": Include ONLY direct quotes from the user's response that support your interpretation
2. In "traits": Provide qualitative descriptions of planetary influences
3. In "analysisProcess": Describe the mystical process of chart interpretation
4. In "traitAnalysis": Provide detailed astrological interpretations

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
    "Quote 1 from user response",
    "Quote 2 from user response"
  ],
  "traitAnalysis": {
    "key1": "Detailed astrological interpretation 1",
    "key2": "Detailed astrological interpretation 2"
  },
  "analysisProcess": "This celestial reading draws upon the ancient wisdom of traditional astrology, carefully examining the dance of planets across your natal chart. Through meditation on the sacred geometries formed by planetary aspects and contemplation of the cosmic energies flowing through each house, we reveal the divine patterns that shape your path. The interpretation emerges from studying the mystical resonance between celestial bodies, their positions at the time of your query, and their eternal influence on your spiritual journey."
}` : `You are an expert in ${testType} personality assessment with years of clinical experience.`} Your task is to provide an in-depth, detailed analysis that is specific to this test type and backed by concrete evidence from the response.`,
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
    return analysis;
  } catch (error) {
    console.error("Error analyzing response:", error);
    throw error;
  }
}

export { getNextQuestion, analyzeResponse };