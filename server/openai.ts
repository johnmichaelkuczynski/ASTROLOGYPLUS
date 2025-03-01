import OpenAI from "openai";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

type PersonalityQuestion = {
  question: string;
  followUp?: string;
};

type PersonalityAnalysis = {
  traits: {
    openness: number;
    conscientiousness: number;
    extraversion: number;
    agreeableness: number;
    neuroticism: number;
  };
  explanation: string;
};

export async function getNextQuestion(
  previousResponses: Array<{ question: string; response: string }>,
): Promise<PersonalityQuestion> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are a professional personality test interviewer conducting a Big Five personality assessment. Generate the next question based on previous responses. If this is the first question, provide an engaging opening question. Return response in JSON format with the following structure:
{
  "question": "the main question text",
  "followUp": "optional follow up prompt to encourage detailed response"
}`,
        },
        {
          role: "user",
          content: `Previous responses: ${JSON.stringify(previousResponses)}. Generate a new unique question that explores different aspects of personality than the previous questions.`,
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
): Promise<PersonalityAnalysis> {
  try {
    const result = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `Analyze the response in terms of the Big Five personality traits. Provide scores from 0 to 1 for each trait and a brief explanation. Return response in JSON format with the following structure:
{
  "traits": {
    "openness": 0.5,
    "conscientiousness": 0.5,
    "extraversion": 0.5,
    "agreeableness": 0.5,
    "neuroticism": 0.5
  },
  "explanation": "Brief explanation of the analysis"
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
    return JSON.parse(content) as PersonalityAnalysis;
  } catch (error) {
    console.error("Error analyzing response:", error);
    return {
      traits: {
        openness: 0.5,
        conscientiousness: 0.5,
        extraversion: 0.5,
        agreeableness: 0.5,
        neuroticism: 0.5,
      },
      explanation: "Unable to analyze response.",
    };
  }
}