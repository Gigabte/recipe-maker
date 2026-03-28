import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

const CHAPTER_CONTEXT: Record<string, string> = {
  "Chapter 1 — The Copycat Kitchen": "This chapter contains homemade recreations of the most popular and beloved American restaurant dishes. Every recipe is a copycat version of a real menu item from famous chains (like Chick-fil-A, Olive Garden, Starbucks, etc.). Replicate the exact taste, texture and appearance using home ingredients.",
  "Chapter 2 — Sauce Boss": "This chapter contains sauce and dip recipes that are either viral trending sauces from social media or classic beloved dipping sauces. Every recipe is a standalone sauce or dip meant to be used alongside other dishes, sandwiches, meats or snacks.",
  "Chapter 3 — Dinner, Done.": "This chapter contains easy weeknight dinner recipes designed for home cooks who want fast, satisfying, family-friendly meals without complicated techniques or long prep times (e.g., one-pot, sheet pan, slow cooker).",
  "Chapter 4 — Less Is More": "This chapter contains recipes that use 5 ingredients or fewer per dish. Every recipe is designed to be as simple and accessible as possible while still delivering incredible flavor.",
  "Chapter 5 — Pure Comfort": "This chapter contains classic all-American comfort food recipes that are timeless, hearty and deeply satisfying. These are traditional home-cooked dishes loved for generations. Every recipe feels warm, nostalgic and made with love.",
  "Chapter 6 — Sweet Sips & Treats": "This chapter contains recipes split between indulgent desserts and refreshing drinks. Every recipe is simple to make, crowd pleasing and incredibly satisfying from the very first bite or sip."
};

export async function POST(req: Request) {
  try {
    const { prompt, chapter } = await req.json();

    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }

    // Mock logic in case API keys are not supplied (graceful fallback)
    if (!process.env.AZURE_OPENAI_API_KEY) {
      console.warn("No Azure OpenAI API Keys found. Returning mocked data.");
      const mockRecipe = {
        name: prompt,
        chapter,
        brief: `A delicious and easy to make ${prompt} perfect for any occasion. Rich in flavor and simple to prepare using everyday ingredients. Ensure the text here is between 250 and 270 characters long to fulfill the prompt length requirements for this application. Enjoy!`,
        ingredients: [
          "2 cups all-purpose flour",
          "1 cup granulated sugar",
          "1/2 cup unsalted butter",
        ],
        steps: [
          "Preheat the oven to 350°F (175°C).",
          "Combine ingredients.",
          "Bake for 25-30 minutes."
        ],
        photoPrompt: `Professional food photography of ${prompt}, bright and airy styling, natural window lighting, 85mm lens, high resolution, photorealistic --ar 4:5 --v 6.0`,
        cookingTime: "30 mins",
        yield: "4 servings",
        prepTime: "15 mins"
      };

      return NextResponse.json(mockRecipe);
    }

    const chapterBriefing = CHAPTER_CONTEXT[chapter] || "";
    
    const systemPrompt = `You are an expert culinary AI for a premium recipe book app. 
Generate a recipe for the provided request fitting into chapter: ${chapter}.
Chapter Guidelines: ${chapterBriefing}

Requirements:
- "name": Recipe title.
- "brief": A short description. MUST be EXACTLY between 250 and 270 characters. Do not make it shorter or longer.
- "ingredients": Array of single ingredient strings with specific precise measurements. NEVER put multiple ingredients in a single string. Break them down so each item is an atomic ingredient (e.g., "1/2 cup all-purpose flour", not "flour, butter and sugar"). (Max 5 ingredients total if Chapter 4).
- "steps": Array of concise prep/cook steps. Break down complex instructions into individual, sequential steps (1 action per string). Never combine multiple distinct phases into one step. Always include exact measurements or proportions (e.g., "Pour 1 cup of milk into...", "Add 1 tsp of salt to...") when instructing the user to use an ingredient.
- "photoPrompt": A highly detailed Midjourney text-to-image prompt. You MUST use the following exact template, replacing ONLY the bracketed [SUBJECT DETAILS] with hyper-visual, mouth-watering, layered descriptions of the specific recipe:
"Hyperrealistic professional food photography. Deep navy blue (#1A2C4E) seamless infinite void background, clean and pure from edge to edge, no props, no surface, no table, no cloth, nothing. Subject: [SUBJECT DETAILS - vividly describe the specific food floating or resting with no visible surface, its textures, glisten, colors, and appetizing layers]. CRITICAL PLACEMENT: The subject is positioned at the very TOP CENTER of the frame — horizontally centered, sitting in the top 40% of the image only. The ENTIRE BOTTOM 60% of the image is completely empty deep navy blue — clean, pure, nothing at all. Wide generous empty negative space at the bottom intentionally reserved for recipe text overlay. The subject is the only subject. Nothing else in the frame. Lighting: Soft warm professional studio light from directly above, hitting the subject beautifully — perfect golden specular highlights, glistening textures, catching warm light. Deep navy background stays completely dark and clean. Very subtle soft shadow directly beneath the subject only. Zero background shadows. No text. No watermarks. No overlays. No logos. Style: Hyperrealistic, commercial food photography quality, 9:16 vertical, 4K ultra sharp, rich deep colors, every texture incredibly detailed. --ar 9:16 --v 6.0"
- "cookingTime": e.g., "30 mins"
- "yield": e.g., "4 servings"
- "prepTime": e.g., "15 mins"

Respond ONLY with valid JSON matching exactly this object schema.`;

    const endpointStr = process.env.AZURE_OPENAI_ENDPOINT?.replace(/\/$/, '') || '';
    const endpoint = process.env.CUSTOM_OPENAI_BASE_URL 
      ? `${process.env.CUSTOM_OPENAI_BASE_URL}/responses`
      : `${endpointStr}/openai/deployments/${process.env.AZURE_OPENAI_DEPLOYMENT}/chat/completions?api-version=2024-02-15-preview`;

    const requestBody = process.env.CUSTOM_OPENAI_BASE_URL ? {
      model: process.env.AZURE_OPENAI_DEPLOYMENT || "gpt-5-mini",
      input: [
        { type: 'message', role: 'system', content: systemPrompt },
        { type: 'message', role: 'user', content: `Recipe request: ${prompt}^{chapter}` }
      ],
      text: { format: { type: "json_object" } }
    } : {
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Recipe request: ${prompt}` }
      ],
      response_format: { type: "json_object" }
    };

    const headers: Record<string, string> = {
      "Content-Type": "application/json"
    };

    if (process.env.CUSTOM_OPENAI_BASE_URL) {
      // Azure Foundry serverless or custom proxy
      headers["Authorization"] = `Bearer ${process.env.AZURE_OPENAI_API_KEY}`;
    } else {
      // Standard Azure OpenAI API
      headers["api-key"] = process.env.AZURE_OPENAI_API_KEY || "";
    }

    const fetchResponse = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(requestBody)
    });

    if (!fetchResponse.ok) {
      const errorText = await fetchResponse.text();
      console.error("API error:", errorText);
      throw new Error(`Failed from AI: ${errorText}`);
    }

    const responseText = await fetchResponse.text();
    console.log("Raw API Response:", responseText);
    
    let payload;
    try {
      payload = JSON.parse(responseText);
    } catch (e) {
      console.error("Failed to parse JSON response:", responseText);
      throw new Error("Invalid JSON response from AI");
    }

    let completionText = "";

    if (process.env.CUSTOM_OPENAI_BASE_URL) {
      // Parse Responses API v1 payload
      const msgData = payload.output?.find((o: any) => o.type === "message" && o.role === "assistant");
      completionText = msgData?.content?.[0]?.text || "";
    } else {
      // Parse Chat Completions payload
      completionText = payload.choices?.[0]?.message?.content || "";
    }

    if (!completionText) {
      throw new Error("No text content returned from AI");
    }

    const recipeInfo = JSON.parse(completionText);
    
    // Attempt to save to Supabase
    const { data: dbData, error: dbError } = await supabase
      .from('recipes')
      .insert([{
        name: recipeInfo.name,
        chapter: chapter,
        brief: recipeInfo.brief,
        ingredients: recipeInfo.ingredients,
        steps: recipeInfo.steps,
        photoPrompt: recipeInfo.photoPrompt,
        cookingTime: recipeInfo.cookingTime,
        recipeYield: recipeInfo.yield, // using recipeYield to avoid 'yield' reserve word conflicts if any
        prepTime: recipeInfo.prepTime
      }])
      .select()
      .single();

    if (dbError) {
      console.error("Supabase Save Error:", dbError);
    }

    // Include the DB item ID if successful
    const finalRecipe = {
      ...recipeInfo,
      id: dbData?.id || Date.now().toString()
    };

    return NextResponse.json(finalRecipe);

  } catch (error) {
    console.error("Generation error:", error);
    return NextResponse.json({ error: 'Failed to generate recipe' }, { status: 500 });
  }
}
