import { GoogleGenAI, Chat, GenerateContentResponse } from "@google/genai";
import { Message, Role, ModelId } from "../types";

// Ensure API Key is present
const apiKey = process.env.API_KEY;
if (!apiKey) {
  console.error("API_KEY is missing from environment variables.");
}

const ai = new GoogleGenAI({ apiKey: apiKey || 'dummy-key-to-prevent-crash-render' });

export const createChatSession = (modelId: ModelId): Chat => {
  return ai.chats.create({
    model: modelId,
    config: {
      systemInstruction: "You are a helpful, concise, and intelligent AI assistant. Use Markdown to format your responses efficiently.",
    },
  });
};

/**
 * Streams the response from Gemini.
 * returns an async generator that yields chunks of text.
 */
export async function* streamMessage(
  chat: Chat,
  message: string
): AsyncGenerator<string, void, unknown> {
  try {
    const result = await chat.sendMessageStream({ message });
    
    for await (const chunk of result) {
      // Cast to strictly typed response object if needed, though the SDK types are usually sufficient
      const c = chunk as GenerateContentResponse; 
      if (c.text) {
        yield c.text;
      }
    }
  } catch (error) {
    console.error("Error streaming message:", error);
    throw error;
  }
}

export const generateTitle = async (firstMessage: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Generate a very short (max 4 words) title for a chat that starts with: "${firstMessage}". Do not use quotes.`,
    });
    return response.text?.trim() || "New Chat";
  } catch (e) {
    return "New Chat";
  }
};
