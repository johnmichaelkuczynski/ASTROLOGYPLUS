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
  //Astrological additions
  zodiacSign?: string;
  sunSign?: string;
  moonSign?: string;
  ascendant?: string;
  elementalBalance?: {fire: number; earth: number; air: number; water: number};
  compatibility?: {romantic: number; friendship: number; professional: number};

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
    case "Astrological":
      const elementalBalance = traits.elementalBalance || { fire: 0, earth: 0, air: 0, water: 0 };
      const compatibility = traits.compatibility || { romantic: 0, friendship: 0, professional: 0 };

      // Normalize elemental balance scores
      const normalizedElementalBalance = {
        fire: Math.min(100, Math.max(0, Number(elementalBalance.fire))),
        earth: Math.min(100, Math.max(0, Number(elementalBalance.earth))),
        air: Math.min(100, Math.max(0, Number(elementalBalance.air))),
        water: Math.min(100, Math.max(0, Number(elementalBalance.water))),
      };

      // Normalize compatibility scores
      const normalizedCompatibility = {
        romantic: Math.min(100, Math.max(0, Number(compatibility.romantic))),
        friendship: Math.min(100, Math.max(0, Number(compatibility.friendship))),
        professional: Math.min(100, Math.max(0, Number(compatibility.professional))),
      };

      return {
        zodiacSign: traits.zodiacSign,
        sunSign: traits.sunSign,
        moonSign: traits.moonSign,
        ascendant: traits.ascendant,
        elementalBalance: normalizedElementalBalance,
        compatibility: normalizedCompatibility,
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
` : testType === "Big Five" ? `
- For Openness: Ask about creativity, intellectual curiosity, and openness to new experiences
- For Conscientiousness: Explore organization, responsibility, and goal-oriented behavior
- For Extraversion: Investigate social interaction preferences and energy sources
- For Agreeableness: Examine empathy, cooperation, and interpersonal relationships
- For Neuroticism: Look into emotional stability and stress response patterns` : ""}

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

Maintain a purely traditional astrological tone throughout the analysis, focusing on cosmic patterns and celestial influences. Integrate ancient wisdom with the native's chart placements.` : `You are an expert in ${testType} personality assessment with years of clinical experience.`} Your task is to provide an in-depth, detailed analysis that is specific to this test type and backed by concrete evidence from the response.

CRITICAL REQUIREMENTS FOR NUMERICAL SCORES:
1. All numerical scores MUST be provided as integers between 0 and 100
2. Never return decimals or percentages with % symbols
3. Never return 0 unless there is absolutely no evidence for a trait
4. Always provide a score between 20-80 if there is any evidence at all
5. Format example: "openness": 65 (not 0.65 or "65%" or 0)

${testType === "Astrological" ? `
Return astrological scores and interpretations:
{
  "traits": {
    "zodiacSign": "Leo",
    "sunSign": "Virgo",
    "moonSign": "Pisces",
    "ascendant": "Gemini",
    "elementalBalance": {
      "fire": 65,
      "earth": 40,
      "air": 75,
      "water": 50
    },
    "compatibility": {
      "romantic": 70,
      "friendship": 65,
      "professional": 80
    }
  }
}` : testType === "Big Five" ? `
You must return these exact fields with scores 0-100:
{
  "openness": 75,
  "conscientiousness": 60,
  "extraversion": 45,
  "agreeableness": 80,
  "neuroticism": 30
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
    throw error;
  }
}