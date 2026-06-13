import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "50mb" }));

  // API Routes
  app.post("/api/scan-food", async (req, res) => {
    try {
      const { imageBase64, mimeType } = req.body;
      const apiKey = process.env.GEMINI_API_KEY;
      
      if (!apiKey) {
        return res.status(500).json({ error: "GEMINI_API_KEY not configured." });
      }

      const ai = new GoogleGenAI({ apiKey });
      
      const prompt = `Analyze this food image. Estimate the nutritional content. Return ONLY a strictly valid JSON object (no markdown formatting, no comments) with the following schema:
{
  "foodName": string,
  "calories": number,
  "protein": number,
  "carbs": number,
  "fat": number
}`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          { role: "user", parts: [
              { text: prompt },
              { inlineData: { data: imageBase64, mimeType: mimeType } }
            ]
          }
        ],
        config: {
          responseMimeType: "application/json",
        }
      });

      const text = response.text;
      let data = {};
      if (text) {
        data = JSON.parse(text);
      } else {
        throw new Error("Empty response from AI");
      }

      res.json(data);
    } catch (error) {
      console.error("Error scanning food:", error);
      res.status(500).json({ error: "Failed to scan food." });
    }
  });

  app.post("/api/generate-plan", async (req, res) => {
    try {
      const profile = req.body;
      const apiKey = process.env.GEMINI_API_KEY;
      
      if (!apiKey) {
        return res.status(500).json({ error: "GEMINI_API_KEY not configured." });
      }

      const ai = new GoogleGenAI({ apiKey });
      
      const heightStr = profile.heightUnit === 'cm' 
        ? `${profile.heightValue} cm` 
        : `${profile.heightFt} feet ${profile.heightIn} inches`;
      const weightStr = `${profile.weightValue} ${profile.weightUnit}`;
      const goalWeightStr = `${profile.goalWeight} ${profile.weightUnit}`;
      
      const prompt = `You are an expert fitness AI. Generate a dynamic fitness and meal plan based on this user profile:
Name: ${profile.name}
Goal: ${profile.goal}
Gender: ${profile.gender}
Age: ${profile.age}
Height: ${heightStr}
Weight: ${weightStr}
Goal Weight: ${goalWeightStr}
Pace: ${profile.pace}
Activity Level: ${profile.activityLevel}
Workout Time Preference: ${profile.workoutTime}
Biggest Challenge: ${profile.challenge}

Return ONLY a strictly valid JSON object (no markdown formatting, no comments, no backticks) with the following schema:
{
  "recommendations": {
    "dailyCalories": number,
    "macros": {
      "protein": number,
      "carbs": number,
      "fat": number
    },
    "hydration": string // e.g. "3000ml"
  },
  "meals": { // exactly one example of a typical day's meals
    "breakfast": { "name": string, "calories": number, "macros": string },
    "lunch": { "name": string, "calories": number, "macros": string },
    "snack": { "name": string, "calories": number, "macros": string },
    "dinner": { "name": string, "calories": number, "macros": string }
  },
  "workouts": {
    "name": string, // e.g., "Legs + Abs"
    "exercises": [
      { "name": string, "sets": number, "reps": string, "targetWeightKg": number }
    ]
  }
}
      `;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        }
      });

      const text = response.text;
      let data = {};
      if (text) {
        data = JSON.parse(text);
      } else {
        throw new Error("Empty response from AI");
      }

      res.json(data);
    } catch (error) {
      console.error("Error generating plan:", error);
      res.status(500).json({ error: "Failed to generate plan." });
    }
  });

  app.post("/api/coach", async (req, res) => {
    try {
      const { message, profile } = req.body;
      const apiKey = process.env.GEMINI_API_KEY;
      
      if (!apiKey) {
        return res.status(500).json({ error: "GEMINI_API_KEY not configured." });
      }

      const ai = new GoogleGenAI({ apiKey });
      const prompt = `You are Coach Panda, a friendly, energetic AI fitness coach. \nUser Profile: \n${JSON.stringify(profile, null, 2)}\n\nUser says: "${message}"\nReply in 1 or 2 short sentences, sounding enthusiastic. Include emojis. Be helpful and to the point. Return ONLY a valid JSON: {"response": "..."}`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        }
      });

      const text = response.text;
      let data = {};
      if (text) {
        data = JSON.parse(text);
      }
      res.json(data);
    } catch (error) {
      console.error("Error asking coach:", error);
      res.status(500).json({ error: "Failed to ask coach." });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production static serving
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
