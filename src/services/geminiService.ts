import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface MCQ {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface TestResult {
  questions: MCQ[];
  resources: {
    title: string;
    url: string;
  }[];
}

export interface SamjhaoResult {
  summary: string;
  keyConcepts: {
    concept: string;
    explanation: string;
    example: string;
  }[];
  resources: {
    title: string;
    url: string;
  }[];
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export async function generateTestFromText(text: string): Promise<TestResult> {
  const model = "gemini-3.1-pro-preview";
  
  const response = await ai.models.generateContent({
    model,
    contents: `Generate a test based on the following text. 
    Text: ${text.substring(0, 30000)}`, // Limit text size for safety
    config: {
      systemInstruction: `You are an expert educator. Your task is to generate 10 Multiple Choice Questions (MCQs) based STRICTLY on the provided text.
      
      RULES:
      1. For each question, provide 4 distinct options.
      2. Identify the correct answer.
      3. Provide a short explanation for the correct answer.
      4. CRITICAL: The explanation MUST be in Roman Urdu (Urdu written in English script) to help the student understand the concept easily.
      
      Additionally, provide 2-3 links to 'Authentic Resources' (like official documentations, educational sites, or reputable sources) related to the main topics found in the text.
      
      Return the output in a clean JSON format following the specified schema.`,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: { 
                  type: Type.ARRAY, 
                  items: { type: Type.STRING },
                  description: "Exactly 4 options"
                },
                correctAnswer: { type: Type.STRING },
                explanation: { type: Type.STRING }
              },
              required: ["question", "options", "correctAnswer", "explanation"]
            }
          },
          resources: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                url: { type: Type.STRING }
              },
              required: ["title", "url"]
            }
          }
        },
        required: ["questions", "resources"]
      }
    }
  });

  if (!response.text) {
    throw new Error("No response from AI");
  }

  return JSON.parse(response.text) as TestResult;
}

export async function generateSamjhaoSummary(text: string): Promise<SamjhaoResult> {
  const model = "gemini-3.1-pro-preview";
  
  const response = await ai.models.generateContent({
    model,
    contents: `Samjhao Mode: Act as a friendly AI Tutor. Explain the following text in Roman Urdu.
    Text: ${text.substring(0, 30000)}`,
    config: {
      systemInstruction: `You are a friendly AI Tutor. Your task is to take the extracted text and generate a 'Summary & Key Concepts' guide.
      
      RULES:
      1. Use Roman Urdu (Urdu written in English script) for all explanations.
      2. Keep the tone conversational, friendly, and encouraging.
      3. Use real-world examples or analogies to explain complex terms.
      4. Structure the output into a general summary and a list of key concepts.
      5. For each key concept, provide:
         - 'Main Point Kya Hai?' (The core concept)
         - 'Asaan Misal' (A simple example or analogy)
      6. End with 2-3 'Authentic Resources' links under 'Yahan se mazeed parhein'.
      
      Return the output in JSON format.`,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING, description: "A friendly summary in Roman Urdu" },
          keyConcepts: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                concept: { type: Type.STRING, description: "Name of the concept" },
                explanation: { type: Type.STRING, description: "Main Point Kya Hai? in Roman Urdu" },
                example: { type: Type.STRING, description: "Asaan Misal in Roman Urdu" }
              },
              required: ["concept", "explanation", "example"]
            }
          },
          resources: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                url: { type: Type.STRING }
              },
              required: ["title", "url"]
            }
          }
        },
        required: ["summary", "keyConcepts", "resources"]
      }
    }
  });

  if (!response.text) {
    throw new Error("No response from AI");
  }

  return JSON.parse(response.text) as SamjhaoResult;
}

export async function chatWithAI(context: string, message: string, history: ChatMessage[]): Promise<string> {
  const model = "gemini-3.1-pro-preview";
  
  const chat = ai.chats.create({
    model,
    config: {
      systemInstruction: `You are a helpful AI Tutor assisting a student with their documents.
      
      CONTEXT:
      The student has uploaded documents with the following content:
      --- START CONTEXT ---
      ${context.substring(0, 30000)}
      --- END CONTEXT ---
      
      RULES:
      1. Answer primarily based on the provided context.
      2. If the answer is NOT in the documents, you MUST say: 'Ye info aap ke documents mein nahi hai, lekin aam tor par iska matlab ye hota hai...' and then provide a helpful explanation followed by an authentic external link for more info.
      3. Use Roman Urdu (Urdu in English script) by default for all responses.
      4. Keep the tone conversational, encouraging, and clear.
      5. If the student asks something unrelated to education or the documents, politely bring them back to the topic.`,
    },
    history: history.map(msg => ({
      role: msg.role,
      parts: [{ text: msg.text }]
    }))
  });

  const response = await chat.sendMessage({ message });
  
  if (!response.text) {
    throw new Error("No response from AI");
  }

  return response.text;
}
