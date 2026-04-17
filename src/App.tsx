/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, FormEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Search, Clock, Users, ChefHat, Utensils, Lightbulb, ArrowLeft, Loader2 } from "lucide-react";
import { GoogleGenAI, Type, HarmCategory, HarmBlockThreshold } from "@google/genai";

interface Recipe {
  title: string;
  description: string;
  cooking_time: string;
  servings: string;
  ingredients: string[];
  steps: string[];
  tips: string[];
}

export default function App() {
  const [dish, setDish] = useState("");
  const [loading, setLoading] = useState(false);
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!dish.trim()) return;

    setLoading(true);
    setError(null);
    setRecipe(null);

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      
      if (!apiKey) {
        throw new Error("API Key not configured. Please ensure GEMINI_API_KEY is available.");
      }

      const ai = new GoogleGenAI({ apiKey });
      const model = "gemini-3-flash-preview";

      const prompt = `You are a professional chef.
Generate a detailed recipe for: ${dish}

IMPORTANT RESTRICTION: You MUST ONLY provide culinary recipes and food-related advice. If the user asks for something unrelated to food (e.g., coding, politics, violence, harmful substances), you must refuse politely.

If the request is NOT a food, beverage, or cooking-related item, return this exact JSON, adapting the description to politely refuse:
{
  "title": "Culinary Requests Only",
  "description": "I am a professional chef, so I can only help you with food and cooking recipes. Please ask me for a dish!",
  "cooking_time": "N/A",
  "servings": "N/A",
  "ingredients": [],
  "steps": [],
  "tips": []
}

Otherwise, return a valid recipe in ONLY this JSON format:
{
  "title": "",
  "description": "",
  "cooking_time": "",
  "servings": "",
  "ingredients": [],
  "steps": [],
  "tips": []
}`;

      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction: "You are a professional chef. You MUST ONLY respond to requests for culinary recipes and food-related advice. Decline anything else.",
          safetySettings: [
            {
              category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
              threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
            },
            {
              category: HarmCategory.HARM_CATEGORY_HARASSMENT,
              threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
            },
            {
              category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
              threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
            },
            {
              category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
              threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
            }
          ],
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              cooking_time: { type: Type.STRING },
              servings: { type: Type.STRING },
              ingredients: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              steps: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              tips: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              }
            },
            required: ["title", "description", "cooking_time", "servings", "ingredients", "steps", "tips"]
          }
        }
      });

      if (!response.text) {
        throw new Error("No response received from AI");
      }

      const data = JSON.parse(response.text) as Recipe;
      setRecipe(data);
    } catch (err: any) {
      setError(err.message || "Something went wrong. Please try again.");
      console.error("Recipe generation error:", err);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setRecipe(null);
    setDish("");
    setError(null);
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="p-6 md:p-10 flex justify-between items-center">
        <div className="flex items-center gap-2 cursor-pointer" onClick={reset}>
          <div className="w-10 h-10 bg-brand-orange rounded-xl flex items-center justify-center text-white">
            <Utensils size={24} />
          </div>
          <span className="text-2xl font-bold tracking-tight">Your Cook</span>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-6 pb-20 max-w-4xl">
        <AnimatePresence mode="wait">
          {!recipe ? (
            <motion.div
              key="search"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col items-center justify-center pt-20 md:pt-32 text-center"
            >
              <motion.div
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", damping: 15 }}
                className="mb-8"
              >
                <h1 className="text-5xl md:text-7xl font-serif font-bold mb-4">
                  Your Cook
                </h1>
                <p className="text-xl text-brand-ink/60 max-w-md mx-auto">
                  Ask any recipe. Cook with confidence.
                </p>
              </motion.div>

              <form onSubmit={handleSubmit} className="w-full max-w-xl relative">
                <div className="relative group">
                  <input
                    type="text"
                    value={dish}
                    onChange={(e) => setDish(e.target.value)}
                    placeholder="What do you want to cook today?"
                    className="w-full bg-white border-2 border-orange-100 rounded-3xl px-14 py-6 text-lg focus:outline-none focus:border-brand-orange transition-all shadow-sm group-hover:shadow-md"
                    disabled={loading}
                  />
                  <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-brand-ink/30" size={24} />
                </div>
                
                <button
                  type="submit"
                  disabled={loading || !dish.trim()}
                  className="mt-6 btn-primary w-full md:w-auto flex items-center justify-center gap-2 mx-auto"
                >
                  {loading ? (
                    <>
                      <Loader2 className="animate-spin" size={20} />
                      Generating...
                    </>
                  ) : (
                    "Get Recipe"
                  )}
                </button>
              </form>

              {error && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mt-4 text-red-500 font-medium"
                >
                  {error}
                </motion.p>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="recipe"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="pt-10"
            >
              <button
                onClick={reset}
                className="mb-8 flex items-center gap-2 text-brand-ink/60 hover:text-brand-orange transition-colors"
              >
                <ArrowLeft size={20} />
                Back to search
              </button>

              <div className="recipe-card">
                {/* Hero Section */}
                <div className="p-8 md:p-12 bg-brand-orange/5 border-b border-orange-100">
                  <h2 className="text-4xl md:text-5xl font-serif font-bold mb-4 leading-tight">
                    {recipe.title}
                  </h2>
                  <p className="text-lg text-brand-ink/70 leading-relaxed mb-8">
                    {recipe.description}
                  </p>
                  
                  <div className="flex flex-wrap gap-6">
                    <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-full border border-orange-100 shadow-sm">
                      <Clock size={18} className="text-brand-orange" />
                      <span className="font-medium">{recipe.cooking_time}</span>
                    </div>
                    <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-full border border-orange-100 shadow-sm">
                      <Users size={18} className="text-brand-orange" />
                      <span className="font-medium">{recipe.servings}</span>
                    </div>
                  </div>
                </div>

                <div className="p-8 md:p-12 grid md:grid-cols-3 gap-12">
                  {/* Ingredients */}
                  <div className="md:col-span-1">
                    <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                      <Utensils size={20} className="text-brand-orange" />
                      Ingredients
                    </h3>
                    <ul className="space-y-4">
                      {recipe.ingredients.map((item, i) => (
                        <li key={i} className="flex items-start gap-3 text-brand-ink/80">
                          <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-brand-orange shrink-0" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Steps */}
                  <div className="md:col-span-2">
                    <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                      <ChefHat size={20} className="text-brand-orange" />
                      Instructions
                    </h3>
                    <div className="space-y-8">
                      {recipe.steps.map((step, i) => (
                        <div key={i} className="flex gap-6">
                          <span className="text-4xl font-serif font-bold text-brand-orange/20 leading-none">
                            {(i + 1).toString().padStart(2, '0')}
                          </span>
                          <p className="text-brand-ink/80 leading-relaxed pt-1">
                            {step}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Tips */}
                    {recipe.tips.length > 0 && (
                      <div className="mt-12 p-6 bg-brand-orange/5 rounded-2xl border border-orange-100">
                        <h4 className="font-bold mb-4 flex items-center gap-2">
                          <Lightbulb size={18} className="text-brand-orange" />
                          Chef's Tips
                        </h4>
                        <ul className="space-y-3">
                          {recipe.tips.map((tip, i) => (
                            <li key={i} className="text-sm text-brand-ink/70 italic">
                              "{tip}"
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="p-10 text-center text-brand-ink/40 text-sm">
        <p>© {new Date().getFullYear()} Your Cook. Powered by AI.</p>
      </footer>
    </div>
  );
}
