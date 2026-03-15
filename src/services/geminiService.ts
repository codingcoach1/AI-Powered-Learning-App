import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export async function extractTextFromImage(base64Image: string, mimeType: string): Promise<string> {
  const model = "gemini-3.1-flash-lite-preview";
  const prompt = "Extract all the study-related text from this image. Return only the extracted text, cleaned and formatted for readability.";
  
  const imagePart = {
    inlineData: {
      data: base64Image.split(',')[1],
      mimeType: mimeType,
    },
  };

  const response = await ai.models.generateContent({
    model,
    contents: [{ parts: [imagePart, { text: prompt }] }],
  });

  return response.text || "";
}

export interface GeneratedQuiz {
  topic: string;
  questions: {
    text: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
  }[];
}

export async function generateQuizFromText(text: string): Promise<GeneratedQuiz> {
  const model = "gemini-3.1-flash-lite-preview";
  const prompt = `Based on the following study material, generate a quiz with 5 to 10 multiple-choice questions.
  Each question must have exactly 4 options (A, B, C, D) and only one correct answer.
  Provide a clear explanation for the correct answer.
  
  Study Material:
  ${text}
  `;

  const response = await ai.models.generateContent({
    model,
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING, description: "A short descriptive topic for the quiz" },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Exactly 4 options" },
                correctAnswer: { type: Type.STRING, description: "The exact text of the correct option" },
                explanation: { type: Type.STRING }
              },
              required: ["text", "options", "correctAnswer", "explanation"]
            }
          }
        },
        required: ["topic", "questions"]
      }
    }
  });

  const jsonStr = response.text || "{}";
  return JSON.parse(jsonStr) as GeneratedQuiz;
}
