import { test, expect } from "@playwright/test";

/**
 * Helper: send a message through the chat UI and wait for a new bot reply
 * to appear (bot messages count increases by 1).
 */
async function sendMessage(page: import("@playwright/test").Page, text: string) {
  const botMessagesBefore = await page.locator('[data-testid="msg-bot"]').count();
  await page.getByTestId("chat-input").fill(text);
  await page.getByTestId("send-button").click();
  await expect(page.locator('[data-testid="msg-bot"]')).toHaveCount(botMessagesBefore + 1, {
    timeout: 5000,
  });
}

test.describe("TS Chatbot UI", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("loads with an initial greeting from the bot", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "TS Chatbot" })).toBeVisible();
    const botMessages = page.locator('[data-testid="msg-bot"]');
    await expect(botMessages).toHaveCount(1);
    await expect(botMessages.first()).toContainText(/chatbot/i);
  });

  test("responds to a greeting and asks for the user's name", async ({ page }) => {
    await sendMessage(page, "hello");
    const lastBotMsg = page.locator('[data-testid="msg-bot"]').last();
    await expect(lastBotMsg).toContainText(/name/i);
  });

  test("remembers the user's name across the conversation", async ({ page }) => {
    await sendMessage(page, "hi");
    await sendMessage(page, "My name is Ada");
    let lastBotMsg = page.locator('[data-testid="msg-bot"]').last();
    await expect(lastBotMsg).toContainText(/Ada/);

    await sendMessage(page, "hello again");
    lastBotMsg = page.locator('[data-testid="msg-bot"]').last();
    await expect(lastBotMsg).toContainText(/Ada/);
  });

  test("answers simple arithmetic", async ({ page }) => {
    await sendMessage(page, "what is 2 + 2");
    const lastBotMsg = page.locator('[data-testid="msg-bot"]').last();
    await expect(lastBotMsg).toContainText("2 + 2 = 4");
  });

  test("tells a joke on request", async ({ page }) => {
    await sendMessage(page, "tell me a joke");
    const lastBotMsg = page.locator('[data-testid="msg-bot"]').last();
    await expect(lastBotMsg).not.toHaveText("");
  });

  test("shows help text listing capabilities", async ({ page }) => {
    await sendMessage(page, "help");
    const lastBotMsg = page.locator('[data-testid="msg-bot"]').last();
    await expect(lastBotMsg).toContainText(/joke/i);
    await expect(lastBotMsg).toContainText(/time/i);
  });

  test("falls back gracefully on nonsense input", async ({ page }) => {
    await sendMessage(page, "asdkjalksdjas nonsense gibberish 12903");
    const lastBotMsg = page.locator('[data-testid="msg-bot"]').last();
    await expect(lastBotMsg).toContainText(/not sure|rephrase|don't have/i);
  });

  test("user messages are rendered on the right and persist in the DOM", async ({ page }) => {
    await sendMessage(page, "hello");
    const userMessages = page.locator('[data-testid="msg-user"]');
    await expect(userMessages).toHaveCount(1);
    await expect(userMessages.first()).toHaveText("hello");
  });
});

test.describe("Knowledge base", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("answers a Playwright setup question", async ({ page }) => {
    await sendMessage(page, "how do I set up playwright");
    const lastBotMsg = page.locator('[data-testid="msg-bot"]').last();
    await expect(lastBotMsg).toContainText(/npx playwright install/i);
  });

  test("answers a Playwright locators question", async ({ page }) => {
    await sendMessage(page, "what locator should I use, getByTestId?");
    const lastBotMsg = page.locator('[data-testid="msg-bot"]').last();
    await expect(lastBotMsg).toContainText(/getByRole|getByTestId/i);
  });

  test("answers a gaming-domain genres question", async ({ page }) => {
    await sendMessage(page, "what genres of games are there");
    const lastBotMsg = page.locator('[data-testid="msg-bot"]').last();
    await expect(lastBotMsg).toContainText(/FPS|MOBA|RPG/i);
  });

  test("answers a gaming-domain esports question", async ({ page }) => {
    await sendMessage(page, "tell me about esports");
    const lastBotMsg = page.locator('[data-testid="msg-bot"]').last();
    await expect(lastBotMsg).toContainText(/competitive/i);
  });

  test("small-talk rules still take priority over knowledge base", async ({ page }) => {
    // "hi" should trigger the greeting rule, not any knowledge entry
    await sendMessage(page, "hi");
    const lastBotMsg = page.locator('[data-testid="msg-bot"]').last();
    await expect(lastBotMsg).toContainText(/name/i);
  });
});

test.describe("Chat API", () => {
  test("POST /api/chat returns a reply for a valid request", async ({ request }) => {
    const res = await request.post("/api/chat", {
      data: { message: "hello", sessionId: "api-test-session" },
    });
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(typeof body.reply).toBe("string");
    expect(body.reply.length).toBeGreaterThan(0);
  });

  test("POST /api/chat validates input", async ({ request }) => {
    const res = await request.post("/api/chat", {
      data: { message: 123 },
    });
    expect(res.status()).toBe(400);
  });

  test("GET /api/health reports ok", async ({ request }) => {
    const res = await request.get("/api/health");
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.status).toBe("ok");
  });
});
