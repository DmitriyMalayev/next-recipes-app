const sql = require("better-sqlite3");

const db = sql("data/meals.db");

const dummyMeals = [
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
    ingredients: "beef, cheese, bun, ketchup, mustard, lettuce, tomato",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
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
    ingredients: "curry, vegetables, coconut sauce, rice",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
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
    ingredients: "pasta, cheddar sauce, milk, butter, cheese",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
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
    ingredients: "dough, tomato, cheese, herbs",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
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
    ingredients: "cutlet, breadcrumbs, lemon",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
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
    ingredients: "tomatoes, olive oil, salt, basil",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

db.prepare(
  `
  DROP TABLE IF EXISTS meals;
`,
).run();

db.prepare(
  `
  CREATE TABLE IF NOT EXISTS meals (
    slug TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    image TEXT NOT NULL,
    summary TEXT NOT NULL,
    instructions TEXT NOT NULL,
    creator TEXT NOT NULL,
    creator_email TEXT NOT NULL,
    tags TEXT NOT NULL,
    ingredients TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`,
).run();

function initData() {
  const stmt = db.prepare(`
    INSERT OR REPLACE INTO meals (
      slug,
      title,
      image,
      summary,
      instructions,
      creator,
      creator_email,
      tags,
      ingredients,
      created_at,
      updated_at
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
  @ingredients,
  @created_at,
  @updated_at
)
`);

  for (const meal of dummyMeals) {
    stmt.run(meal);
  }

  const rows = db.prepare("SELECT slug FROM meals").all();
  const seedSlugs = new Set(dummyMeals.map((meal) => meal.slug));
  const deleteMeal = db.prepare("DELETE FROM meals WHERE slug = ?");

  for (const row of rows) {
    if (!seedSlugs.has(row.slug)) {
      deleteMeal.run(row.slug);
    }
  }
}

initData();
