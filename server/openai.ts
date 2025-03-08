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
         Format your response as a question with an optional follow-up prompt.`
      : testType === "Comprehensive" 
        ? `You are an expert psychological profiler conducting a comprehensive personality assessment. Generate probing questions that explore:
         - Big Five personality traits
         - MBTI preferences
         - Attachment style patterns
         - Emotional needs and communication style
         - Relationship patterns and preferences
         - Life experiences and values

         Format your response as a question with an optional follow-up prompt.`
        : `You are a professional ${testType === "Astrological" ? "astrologer" : "personality test interviewer"} conducting a ${testType} assessment.
         Format your response as a question with an optional follow-up prompt.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: `Previous responses: ${JSON.stringify(previousResponses)}. Generate a new unique question that deeply explores specific aspects of ${testType} not yet covered in previous responses.`,
        },
      ],
    });

    const message = response.choices[0].message.content || "";

    // Parse out question and followup from the message
    const lines = message.split('\n').filter(line => line.trim());
    return {
      question: lines[0],
      followUp: lines.length > 1 ? lines[1] : undefined
    };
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

         Structure your response with:
         1. Traits (matching metrics)
         2. Analysis of each trait
         3. Supporting evidence quotes
         4. Overall summary
         5. Process explanation`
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

         Structure your response with:
         1. Traits
         2. Analysis of each trait
         3. Supporting evidence quotes
         4. Overall summary
         5. Process explanation`
        : `You are an expert in ${testType} assessment. 
           Structure your response with traits, analysis, evidence quotes, summary, and process explanation.`;

    const result = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: `Analyze this response: ${response}`,
        },
      ],
    });

    const content = result.choices[0].message.content || "";

    // Parse the response into sections
    const sections = content.split('\n\n');
    const analysis: PersonalityAnalysis = {
      traits: {},
      traitAnalysis: {},
      evidenceQuotes: [],
      overallSummary: "",
      analysisProcess: ""
    };

    let currentSection = "";
    for (const section of sections) {
      if (section.toLowerCase().includes("trait")) {
        const traits = section.split('\n').slice(1);
        traits.forEach(trait => {
          const [key, value] = trait.split(':').map(s => s.trim());
          if (key && value) {
            analysis.traits[key] = value;
          }
        });
      } else if (section.toLowerCase().includes("analysis")) {
        const analysisLines = section.split('\n').slice(1);
        analysisLines.forEach(line => {
          const [key, value] = line.split(':').map(s => s.trim());
          if (key && value) {
            analysis.traitAnalysis[key] = value;
          }
        });
      } else if (section.toLowerCase().includes("evidence") || section.toLowerCase().includes("quotes")) {
        analysis.evidenceQuotes = section.split('\n')
          .slice(1)
          .map(quote => quote.trim())
          .filter(quote => quote.length > 0);
      } else if (section.toLowerCase().includes("summary")) {
        analysis.overallSummary = section.split('\n').slice(1).join('\n').trim();
      } else if (section.toLowerCase().includes("process")) {
        analysis.analysisProcess = section.split('\n').slice(1).join('\n').trim();
      }
    }

    return analysis;
  } catch (error) {
    console.error("Error analyzing response:", error);
    throw error;
  }
}

interface PersonalityAnalysis {
  traits: Record<string, any>;
  traitAnalysis: Record<string, string>;
  evidenceQuotes: string[];
  overallSummary: string;
  analysisProcess: string;
}

export { getNextQuestion, analyzeResponse };