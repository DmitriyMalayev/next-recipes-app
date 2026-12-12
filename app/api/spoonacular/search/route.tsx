import { unstable_rethrow } from "next/navigation";
import { type NextRequest } from "next/server";

const DIETS = new Set([
  "gluten free",
  "ketogenic",
  "vegetarian",
  "lacto-vegetarian",
  "ovo-vegetarian",
  "vegan",
  "pescetarian",
  "paleo",
  "primal",
  "whole30",
]);

const CUISINES = new Set([
  "african",
  "american",
  "british",
  "cajun",
  "caribbean",
  "chinese",
  "eastern european",
  "european",
  "french",
  "german",
]);

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const q = params.get("q")?.trim();
  if (!q) {
    return Response.json({ message: "Missing query" }, { status: 400 });
  }
  const apiKey = process.env.SPOONACULAR_API_KEY;
  if (!apiKey) {
    return Response.json({ message: "Missing API key" }, { status: 500 });
  }

  const url = new URL("https://api.spoonacular.com/recipes/complexSearch");
  url.searchParams.set("query", q);
  url.searchParams.set("number", "10");
  url.searchParams.set("addRecipeInformation", "true");

  const diet = params.get("diet")?.trim().toLowerCase() ?? "";
  if (DIETS.has(diet)) {
    url.searchParams.set("diet", diet);
  }
  const cuisine = params.get("cuisine")?.trim().toLowerCase() ?? "";
  if (CUISINES.has(cuisine)) {
    url.searchParams.set("cuisine", cuisine);
  }
  const maxReadyTime = params.get("maxReadyTime")?.trim() ?? "";
  if (/^\d+$/.test(maxReadyTime)) {
    url.searchParams.set("maxReadyTime", maxReadyTime);
  }
  const minReadyTime = params.get("minReadyTime")?.trim() ?? "";
  if (/^\d+$/.test(minReadyTime)) {
    url.searchParams.set("minReadyTime", minReadyTime);
  }
  try {
    const response = await fetch(url, {
      headers: { "x-api-key": apiKey },
      cache: "no-store",
    });
    if (!response.ok) {
      return Response.json(
        { message: "Spoonacular request failed" },
        { status: 502 },
      );
    }
    return Response.json(await response.json());
  } catch (error) {
    unstable_rethrow(error);
    return Response.json(
      { message: "Spoonacular request failed" },
      { status: 502 },
    );
  }
}
