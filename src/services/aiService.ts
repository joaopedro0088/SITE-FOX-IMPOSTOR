import { GoogleGenAI } from "@google/genai";
import { GameWord } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function generateAIWords(theme: string): Promise<GameWord[]> {
  const prompt = `Gere uma lista de 5 palavras para um jogo de "Impostor" baseadas no tema: "${theme}". 
  Cada palavra deve ter uma dica sutil (máximo 5 palavras).
  Retorne APENAS um JSON válido no formato: [{"word": "string", "hint": "string", "category": "${theme}"}]`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });
    
    const text = response.text || "";
    const cleanedText = text.replace(/```json|```/g, "").trim();
    return JSON.parse(cleanedText);
  } catch (error) {
    console.error("Erro ao gerar palavras com IA:", error);
    return [];
  }
}
