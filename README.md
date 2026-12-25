# World Table

World Table is a Next.js recipes app. You can browse saved recipes, post your own, and search Spoonacular to save a recipe into the local collection.

A recipe reaches the database in one of two ways:

- You type it on `/recipes/create`. The row keeps the title, photo, summary, ingredients, instructions, tags, and creator.
- You save a hit from Find a recipe at `/recipes/search`. The row keeps Spoonacular's id, the title, the image address, and the source name and URL. The summary, ingredients, instructions, and tags load when a page needs them.

The app stores recipes in a local SQLite file. It does not use accounts. Anyone who can open the site can add or save a recipe.

## Requirements

- Node.js 20 or later
- npm
- A Spoonacular API key if you want search and saved Spoonacular recipe text

## Setup

1. Install dependencies:

```bash
npm install
```

2. Copy the example environment file and add your Spoonacular key:

```bash
cp .env.example .env
```

Set `SPOONACULAR_API_KEY` in `.env`. Search at `/recipes/search` and the text of a saved Spoonacular recipe both need this key. Recipes you type, and the six sample recipes, do not.

Get a key from [Spoonacular](https://spoonacular.com/food-api). The key stays on the server. Search and recipe pages send it to Spoonacular as the `x-api-key` header. Restart the dev server after you change `.env`.

3. Create the local database and insert the sample recipes:

```bash
npm run seed
```

That writes `data/recipes.db`. The file is gitignored. Run `npm run seed` again later if you want the six samples restored when they are missing. Your own recipes stay in place.

4. Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

For a production build:

```bash
npm run build
npm run start
```

## Use the app

The header links to Homepage, Recipes, Add a Recipe, and Community. Find a recipe is linked from `/recipes`.

### Home

`/` shows a food slideshow, a short introduction, and three steps: Discover, Create, and Connect. The slideshow advances every 5 seconds. Previous and Next move one photo. Moving the pointer onto the frame pauses the timer.

### Browse recipes

Open `/recipes`. Each card shows the photo, title, byline, and summary. View Recipe opens `/recipes/[slug]`.

If the table is empty, the page says there are no recipes yet and points you to add one or find one.

The list has no search box, tag filter, or sort control. Cards appear in the order SQLite returns the rows.

### Open a recipe

A recipe page shows the photo, title, byline, summary, ingredients, instructions, and tags. Empty sections are left out.

- A typed recipe shows the creator email as a `mailto:` link.
- A saved Spoonacular recipe uses the source name and source URL in the byline when that URL is set. It does not show an email line.

**Share** opens a dialog with the recipe path. **Copy link** writes the full URL, such as `http://localhost:3000/recipes/spicy-curry`. **Back to Recipes** returns to `/recipes`.

There is no screen to edit or delete a recipe.

### Add a recipe

Open `/recipes/create`.

1. Choose a PNG or JPEG photo.
2. Drag and zoom the crop. The frame is 16:9.
3. Click **Use crop**. A preview of the cropped JPEG appears.
4. Fill in the title, summary, your name, your email, ingredients, instructions, and at least one tag.
5. Click **Add Recipe**.

Ingredients are separate rows. You can add up to 10. **Add ingredient** stays disabled while any row is empty.

Tags can be typed with commas, or committed with Enter. A tag left in the box is included when you submit.

The form checks the text first, then the crop:

| Check | Message |
| --- | --- |
| Empty title | Title is required |
| Empty summary | Summary is required |
| Empty name | Creator is required |
| Empty email | Creator email is required |
| Email that is not an address | Please enter a valid email. |
| No ingredients | Ingredients are required |
| Empty instructions | Instructions are required |
| No tags | Please enter at least one tag. |
| No photo chosen | Choose a photo before adding the recipe. |
| Photo chosen, crop not confirmed | Click Use crop before adding the recipe. |
| Crop still running | Wait for the crop to finish, then add the recipe. |
| Crop moved after Use crop | The crop changed. Click Use crop again. |
| Title with no letters or numbers, such as `!!!` | Use a title with letters or numbers. |

The server checks the text again, then sniffs the image bytes. The stored file must be a JPEG, PNG, GIF, or WebP of at most 5 MiB. The normal form sends the cropped JPEG.

After a successful save, the app returns to `/recipes`. The photo is stored under `public/uploads/` with a generated file name. The recipe URL uses a slug from the title, such as `tomato-salad`. If that slug is taken, the next recipe becomes `tomato-salad-2`, then `tomato-salad-3`, up to `tomato-salad-100`.

### Search Spoonacular

Open `/recipes`, then **Find a recipe**, or go to `/recipes/search`.

1. Enter a search word. The box starts as `pasta`.
2. Optionally choose a diet, a cuisine, or a maximum cook time in minutes.
3. Click **Submit**.
4. Click **Save** on a hit you want to keep.

Search returns up to 10 hits. Each hit shows a photo when Spoonacular included one, the title, and **Save**. Hits stay off the recipes grid until you save them.

Save writes the recipe into the local database and shows a link such as `Saved as /recipes/ratatouille-pasta`. Saving the same Spoonacular id again returns the recipe you already stored and refreshes the source name and URL.

Diet values:

- gluten free
- ketogenic
- vegetarian
- lacto-vegetarian
- ovo-vegetarian
- vegan
- pescetarian
- paleo
- primal
- whole30

Cuisine values:

- african
- american
- british
- cajun
- caribbean
- chinese
- eastern european
- european
- french
- german

Search messages:

| What happened | What the page says |
| --- | --- |
| Empty search box | Enter a search word. |
| Missing API key | Search is unavailable right now. Try again later. |
| Spoonacular request failed | Spoonacular could not be reached. Try again. |
| No hits | No recipes matched that search. Try a different word, diet, cuisine, or time. |
| Save rejected | This recipe is missing details needed to save it. |
| Other search or save failure | The search could not be completed. Try again. / The recipe could not be saved. Try again. |

### Community

`/community` lists three perks. **Share and discover food from all over the world** links to `/recipes`. The other two perks are text only.

### Missing pages and errors

A slug that is not in the table shows **Page not found**, with links back to the recipes list and the home page.

A thrown error on a recipes URL shows **Something went wrong** and a **Try again** button.

## Sample recipes

`npm run seed` inserts these six recipes when their slugs are missing:

| Title | Slug | Creator |
| --- | --- | --- |
| Juicy Cheese Burger | `juicy-cheese-burger` | John Doe |
| Spicy Curry | `spicy-curry` | Dmitriy |
| Classic Mac and Cheese | `mac-and-cheese` | Laura |
| Homemade Pizza | `homemade-pizza` | Mario |
| Wiener Schnitzel | `wiener-schnitzel` | Franz |
| Fresh Tomato Salad | `tomato-salad` | Sophia |

The seed skips a sample when that slug, or a dashed suffix such as `tomato-salad-2`, is already stored. It does not delete recipes you added.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts Next.js in development |
| `npm run seed` | Creates `data/recipes.db` and inserts the sample recipes |
| `npm run build` | Builds the app |
| `npm run start` | Serves the production build |
| `npm run lint` | Runs ESLint |

## Pages

| URL | What you can do |
| --- | --- |
| `/` | Home page |
| `/recipes` | Browse saved recipes |
| `/recipes/create` | Post a recipe with a cropped photo |
| `/recipes/search` | Search Spoonacular and save a hit |
| `/recipes/[slug]` | Open one recipe |
| `/community` | Community page |

`/recipes/create` and `/recipes/search` are real folders, so those words are never treated as recipe slugs.

## API routes

These routes return JSON. They are not pages.

| Route | Method | What it does |
| --- | --- | --- |
| `/api/spoonacular/search` | `GET` | Searches Spoonacular. Query fields: `q`, `diet`, `cuisine`, `maxReadyTime` |
| `/api/spoonacular/save` | `POST` | Saves one search hit. Body: `id`, `title`, `image`, `sourceName`, `sourceUrl` |

Search needs a non-empty `q`. Save accepts an image only from `https://img.spoonacular.com`. A source URL is kept only when it starts with `http://` or `https://`.

## Two kinds of recipes

Every row uses the same table. What is filled in depends on how the recipe was added.

| Field | Typed recipe or sample | Saved Spoonacular hit |
| --- | --- | --- |
| `slug` | From the title | From the title |
| `title` | What you typed | The hit title |
| `image` | `/food-images/...` or `/uploads/...` | `https://img.spoonacular.com/...` |
| `summary`, `instructions`, `ingredients`, `tags` | Stored on the row | Empty strings. Loaded later from Spoonacular |
| `creator` | The name from the form or the seed | `Spoonacular` |
| `creator_email` | The email from the form or the seed | Empty |
| `spoonacular_id` | Empty | Spoonacular's numeric id |
| `source_name`, `source_url` | Empty | Original site name and URL when available |

A saved recipe's words stay in server memory for one hour after they load. Restarting the server clears that memory. The next open fetches the text again.

## Database

`data/recipes.db` holds one `recipes` table.

| Column | Role |
| --- | --- |
| `slug` | Primary key and the recipe URL |
| `title`, `image`, `summary`, `instructions` | Recipe text and photo path or address |
| `creator`, `creator_email` | Byline |
| `tags`, `ingredients` | Stored as text |
| `spoonacular_id` | Set only for a saved search hit |
| `source_name`, `source_url` | Attribution for a saved search hit |
| `created_at`, `updated_at` | Set when the row is inserted |

Each Spoonacular id can appear once. Many typed recipes can leave that id empty.

## Project layout

| Path | Role |
| --- | --- |
| `app/page.tsx` | Home page |
| `app/layout.tsx` | Fonts, header, and default metadata |
| `app/recipes/page.tsx` | Recipe card grid |
| `app/recipes/[slug]/page.tsx` | One recipe |
| `app/recipes/create/` | Create page, form, validation, and server action |
| `app/recipes/search/` | Search page and client form |
| `app/recipes/share/share-recipe-modal.tsx` | Share dialog |
| `app/recipes/error.tsx` | Recipes error screen |
| `app/not-found.tsx` | Missing page screen |
| `app/community/page.tsx` | Community page |
| `app/api/spoonacular/search/route.ts` | Search API |
| `app/api/spoonacular/save/route.ts` | Save API |
| `components/header.tsx` | Site header |
| `components/nav-link.tsx` | Current-page highlight |
| `components/image-slideshow.tsx` | Home slideshow |
| `lib/recipes.ts` | SQLite reads and writes |
| `lib/spoonacular-recipe.ts` | Loads saved Spoonacular recipe text |
| `scripts/initdb.js` | Seed script behind `npm run seed` |
| `data/recipes.db` | Local SQLite database |
| `public/uploads/` | Photos from recipes you post |
| `public/food-images/commercial-free/` | Local fallback photos for the home slideshow |
| `.env.example` | Placeholder for `SPOONACULAR_API_KEY` |

## Local data

Recipes live in `data/recipes.db`. Photos you upload are stored in `public/uploads/`. Both stay on this machine.

Git ignores `.env` and `data/recipes.db`. `.env.example` is the committed template.

The seed script and the app open the same project database, even if you start a command from another directory.

When the app loads, it can add missing Spoonacular columns, clear old copied Spoonacular text, and delete upload files that no recipe references and that are older than 10 minutes.

## Current limits

- Recipes cannot be edited or deleted from the site.
- The recipes list cannot be filtered or sorted in the UI.
- Search is not in the header.
- Community has no member list, chat, or events.
- There are no user accounts.
- SQLite and `public/uploads/` are local files. They are meant for this machine.

## Troubleshooting

| What you see | What to check |
| --- | --- |
| Search says it is unavailable | `SPOONACULAR_API_KEY` is missing from `.env`, or the dev server was not restarted after you added it |
| Search says Spoonacular could not be reached | The key is set, but the Spoonacular request failed |
| Search says enter a search word | The search box is empty or only spaces |
| A saved recipe shows a title and photo with no summary or steps | The API key is missing, or Spoonacular did not return the recipe text |
| A saved recipe says the details could not be loaded | The Spoonacular response body could not be read. Open the page again |
| `/recipes` fails with `no such table: recipes` | Run `npm run seed` from the project root |
| A missing recipe URL shows Page not found | That slug is not in `data/recipes.db` |
| Add Recipe says choose a photo or use crop | Choose a photo, crop it, and click **Use crop** |
| Add Recipe says the crop changed | Click **Use crop** again after moving or zooming |
| Add Recipe says someone else is saving | Another save held the database lock. Wait a few seconds and try again |
| `better-sqlite3` fails to install | Use a current Node.js version and run `npm install` again so the native module can build |
