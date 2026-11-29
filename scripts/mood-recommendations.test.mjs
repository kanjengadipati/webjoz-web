// mood-recommendations.test.mjs — the wizard's "Disarankan" badge reads the API
// payload (recommended_moods) and never blocks any mood.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  setMoodRecommendations,
  getRecommendedMoods,
  sortMoodsByRecommendation,
} from "../components/site-wizard/mood-recommendations.ts";

const MOODS = ["clean-modern", "warm-earthy", "bold-vibrant", "dark-premium", "bold-dark", "retro", "futuristic"].map(
  (value) => ({ value }),
);

test("nothing recommended before the payload loads", () => {
  assert.deepEqual(getRecommendedMoods("food.cafe", "food_venue"), []);
  assert.equal(sortMoodsByRecommendation(MOODS, []), MOODS);
});

test("industry wins, archetype is the fallback", () => {
  setMoodRecommendations({
    groups: [{ industries: [{ id: "food.cafe", recommended_moods: ["bold-vibrant", "warm-earthy"] }] }],
    archetypes: [{ id: "food_venue", recommended_moods: ["warm-earthy", "bold-vibrant"] }],
  });
  assert.deepEqual(getRecommendedMoods("food.cafe", "food_venue"), ["bold-vibrant", "warm-earthy"]);
  assert.deepEqual(getRecommendedMoods("food.unknown", "food_venue"), ["warm-earthy", "bold-vibrant"]);
  assert.deepEqual(getRecommendedMoods("", ""), []);
});

test("sort puts recommended first, keeps every mood and the original order for the rest", () => {
  const sorted = sortMoodsByRecommendation(MOODS, ["bold-vibrant", "warm-earthy"]).map((m) => m.value);
  assert.deepEqual(sorted.slice(0, 2), ["bold-vibrant", "warm-earthy"]);
  assert.deepEqual(sorted.slice(2), ["clean-modern", "dark-premium", "bold-dark", "retro", "futuristic"]);
  assert.equal(sorted.length, MOODS.length);
});

test("a failed or empty reload keeps the previous recommendations", () => {
  setMoodRecommendations(null);
  setMoodRecommendations({ groups: [], archetypes: [] });
  assert.deepEqual(getRecommendedMoods("food.cafe", ""), ["bold-vibrant", "warm-earthy"]);
});
