const { mkdirSync } = require("fs");
const path = require("path");
const sql = require("better-sqlite3");

const dataDir = path.join(__dirname, "..", "data");
mkdirSync(dataDir, { recursive: true });
const db = sql(path.join(dataDir, "recipes.db"));
db.pragma("busy_timeout = 5000");

// sample data for the database and what runs on seed script
const dummyRecipes = [
  {
    title: "Juicy Cheese Burger",
    slug: "juicy-cheese-burger",
    image: "/food-images/commercial-free/burger-01.jpg",
    summary: "A juicy beef patty with melted cheese, served in a soft bun.",
    instructions:
      "Season the beef and form it into a patty. Cook it in a hot pan until browned on both sides, then melt the cheese over the top. Toast the bun and assemble the burger.",
    creator: "John Doe",
    creator_email: "john.doe@example.com",
    tags: "burger, cheese, beef, toasted bun",
    ingredients: "beef\ncheese\nbun\nketchup\nmustard\nlettuce\ntomato",
  },
  {
    title: "Spicy Curry",
    slug: "spicy-curry",
    image: "/food-images/commercial-free/curry-01.jpg",
    summary: "A rich curry with warm spices and a creamy coconut sauce.",
    instructions:
      "Warm the spices in oil, then stir in the vegetables and coconut sauce. Simmer until the sauce thickens. Serve over rice.",
    creator: "Dmitriy",
    creator_email: "dmitriy@example.com",
    tags: "curry, warm spices, creamy coconut sauce",
    ingredients: "curry\nvegetables\ncoconut sauce\nrice",
  },
  {
    title: "Classic Mac and Cheese",
    slug: "mac-and-cheese",
    image: "/food-images/commercial-free/mac-and-cheese-01.jpg",
    summary: "Creamy cheddar sauce folded through tender pasta.",
    instructions:
      "Boil the pasta until tender. Stir it into a cheddar sauce, then bake until the top is bubbling.",
    creator: "Laura",
    creator_email: "laura@example.com",
    tags: "mac and cheese, cheddar sauce, pasta",
    ingredients: "pasta\ncheddar sauce\nmilk\nbutter\ncheese",
  },
  {
    title: "Homemade Pizza",
    slug: "homemade-pizza",
    image: "/food-images/commercial-free/pizza-01.jpg",
    summary: "A crisp crust topped with tomato, cheese, and fresh herbs.",
    instructions:
      "Stretch the dough, spread on the tomato, and add the cheese and herbs. Bake on a hot stone until the crust is crisp.",
    creator: "Mario",
    creator_email: "mario@example.com",
    tags: "pizza, tomato, cheese, fresh herbs",
    ingredients: "dough\ntomato\ncheese\nherbs",
  },
  {
    title: "Wiener Schnitzel",
    slug: "wiener-schnitzel",
    image: "/food-images/commercial-free/schnitzel-01.jpg",
    summary: "Crispy breaded cutlet with a squeeze of lemon.",
    instructions:
      "Pound the cutlet thin, coat it in breadcrumbs, and fry it until golden. Finish with lemon.",
    creator: "Franz",
    creator_email: "franz@example.com",
    tags: "wiener schnitzel, crispy breaded cutlet, lemon",
    ingredients: "cutlet\nbreadcrumbs\nlemon",
  },
  {
    title: "Fresh Tomato Salad",
    slug: "tomato-salad",
    image: "/food-images/commercial-free/tomato-salad-01.jpg",
    summary: "Ripe tomatoes, olive oil, and basil, served chilled.",
    instructions:
      "Slice the tomatoes, dress them with olive oil, salt, and basil, and chill before serving.",
    creator: "Sophia",
    creator_email: "sophia@example.com",
    tags: "fresh tomato salad, ripe tomatoes, olive oil, basil",
    ingredients: "tomatoes\nolive oil\nsalt\nbasil",
  },
];

db.prepare(
  `
  CREATE TABLE IF NOT EXISTS recipes (
    slug TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    image TEXT NOT NULL,
    summary TEXT NOT NULL,
    instructions TEXT NOT NULL,
    creator TEXT NOT NULL,
    creator_email TEXT NOT NULL,
    tags TEXT NOT NULL,
    ingredients TEXT NOT NULL,
    spoonacular_id INTEGER,
    source_name TEXT,
    source_url TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`,
).run();

const recipeColumns = db.prepare("PRAGMA table_info(recipes)").all();
if (!recipeColumns.some((column) => column.name === "spoonacular_id")) {
  db.exec("ALTER TABLE recipes ADD COLUMN spoonacular_id INTEGER");
}
if (!recipeColumns.some((column) => column.name === "source_name")) {
  db.exec("ALTER TABLE recipes ADD COLUMN source_name TEXT");
}
if (!recipeColumns.some((column) => column.name === "source_url")) {
  db.exec("ALTER TABLE recipes ADD COLUMN source_url TEXT");
}
db.exec(
  "CREATE UNIQUE INDEX IF NOT EXISTS recipes_spoonacular_id ON recipes (spoonacular_id) WHERE spoonacular_id IS NOT NULL",
);

function initData() {
  const insertRecipe = db.prepare(`
    INSERT INTO recipes (
      slug,
      title,
      image,
      summary,
      instructions,
      creator,
      creator_email,
      tags,
      ingredients
    )
   VALUES (
  @slug,
  @title,
  @image,
  @summary,
  @instructions,
  @creator,
  @creator_email,
  @tags,
  @ingredients
)
`);
  const sampleTaken = db.prepare(
    "SELECT 1 FROM recipes WHERE slug = ? OR slug LIKE ? ESCAPE '\\' LIMIT 1",
  );

  try {
    db.exec("BEGIN IMMEDIATE");
    for (const recipe of dummyRecipes) {
      if (sampleTaken.get(recipe.slug, `${recipe.slug}-%`)) {
        continue;
      }
      insertRecipe.run(recipe);
    }
    db.exec("COMMIT");
  } catch (error) {
    if (db.inTransaction) {
      db.exec("ROLLBACK");
    }
    throw error;
  }
}

initData();
