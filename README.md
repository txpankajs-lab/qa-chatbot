# TS Chatbot

A small rule-based chatbot built with **Node.js + TypeScript** (Express backend, vanilla JS/HTML/CSS frontend), end-to-end tested with **Playwright**.

## Project structure

```
chatbot-app/
├── src/
│   ├── bot.ts          # Chatbot "brain" — rule matching + replies
│   └── server.ts       # Express server, serves UI + /api/chat, /api/health
├── public/
│   ├── index.html       # Chat UI
│   ├── style.css
│   └── app.js           # Client-side chat logic (fetches /api/chat)
├── tests/
│   └── chatbot.spec.ts  # Playwright end-to-end + API tests
├── playwright.config.ts # Auto-builds & boots the server before tests run
├── tsconfig.json
└── package.json
```

## What the bot can do

Rule-based matching in `src/bot.ts`:
- Greets you (`hi`/`hello`/`hey`) and asks your name
- Remembers your name for the session and uses it in later replies (`My name is Ada`)
- `help` — lists capabilities
- `joke` — tells a random programming joke
- `time` — tells the current server time
- Simple arithmetic, e.g. `2 + 2`, `10 * 4`
- `bye`/`goodbye` — farewell
- Falls back to a friendly "didn't understand" message otherwise

Each browser tab gets its own `sessionId` (stored in `sessionStorage`), and the server keeps an in-memory context per session so it can remember your name across messages.

## Knowledge base (teaching it new topics)

When none of the small-talk rules above match, the bot checks `data/knowledge.json` — a simple FAQ-style knowledge base — before giving up with a generic fallback. It ships with example entries for:
- **Playwright**: setup steps, the `webServer` config option, and locators
- **Gaming domain**: genres, esports, game engines, multiplayer networking basics

### How matching works

Each entry has a list of `keywords`. When a user's message contains one or more of an entry's keywords (matched as whole words/phrases, case-insensitive), that entry becomes a candidate answer. If several entries match, the one with the most matched keywords wins; ties are broken in favor of the more specific (fewer total keywords) entry. This is intentionally simple — good for a small, curated knowledge base, not a machine-learning model.

### Adding new knowledge

No code changes or "retraining" needed — just add an object to `data/knowledge.json`:

```json
{
  "id": "your-unique-id",
  "topic": "Short topic name",
  "keywords": ["keyword one", "keyword two", "another phrase"],
  "answer": "The answer the bot should give when this topic comes up."
}
```

Tips:
- Keep `keywords` focused on words/phrases a user would actually type — 3-6 per entry is usually enough.
- Multi-word phrases like `"battle royale"` work fine; they're matched as a whole phrase.
- Restart the server (or call `loadKnowledgeBase(true)` from code) to pick up changes — the file is cached in memory after first load.
- If the knowledge base grows large (dozens+ of entries) or you want fuzzier matching (synonyms, typo tolerance, semantic similarity), swap `src/knowledge.ts`'s keyword matching for an embeddings-based lookup instead — the `findKnowledgeAnswer()` function signature can stay the same, so `bot.ts` wouldn't need to change.

## Setup

```bash
npm install
```

## Run the chatbot

```bash
# Development (auto-reload on change)
npm run dev

# Or build + run production build
npm run build
npm start
```

Then open **http://localhost:3000**.

## Run the Playwright tests

```bash
# One-time: download the Chromium browser Playwright drives
npx playwright install chromium

# Run the test suite (this also builds and starts the server automatically)
npm test

# Watch it happen in a real browser window
npm run test:headed
```

`playwright.config.ts` is configured with a `webServer` block, so `npm test` will:
1. Run `npm run build && npm run start` to build and boot the app on port 3100
2. Wait for `/api/health` to respond
3. Run all tests in `tests/chatbot.spec.ts`
4. Shut the server down when finished

### What's tested (`tests/chatbot.spec.ts`)

- The page loads with an initial bot greeting
- Sending "hello" prompts the bot to ask for your name
- The bot remembers your name across multiple messages
- Arithmetic parsing (`2 + 2` → `4`)
- Joke and help commands return non-empty, relevant text
- Nonsense input triggers a graceful fallback message
- User messages render correctly in the chat log
- Direct API tests against `POST /api/chat` (happy path + validation) and `GET /api/health`

## Notes

- This chatbot is intentionally simple (rule/regex-based) so the whole stack — server, UI, and tests — stays easy to read and extend. To swap in a real LLM, replace the body of `getBotReply()` in `src/bot.ts` with a call to your model of choice, keeping the same function signature.
- Sessions are stored in memory (`Map`) in `src/server.ts` — fine for a demo, but restart the server and everyone's context resets. Swap in Redis/a DB for production use.
