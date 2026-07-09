import express, { Request, Response } from "express";
import path from "path";
import { getBotReply, ChatContext } from "./bot";

const app = express();
const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

// In-memory per-session context, keyed by a simple sessionId sent from the client.
// (Good enough for a demo chatbot; swap for a real store in production.)
const sessions = new Map<string, ChatContext>();

function getContext(sessionId: string): ChatContext {
  let ctx = sessions.get(sessionId);
  if (!ctx) {
    ctx = { history: [] };
    sessions.set(sessionId, ctx);
  }
  return ctx;
}

app.post("/api/chat", (req: Request, res: Response) => {
  const { message, sessionId } = req.body as { message?: string; sessionId?: string };

  if (typeof message !== "string" || typeof sessionId !== "string") {
    return res.status(400).json({ error: "message and sessionId (strings) are required" });
  }

  const ctx = getContext(sessionId);
  ctx.history.push({ role: "user", text: message });

  const reply = getBotReply(message, ctx);
  ctx.history.push({ role: "bot", text: reply });

  res.json({ reply });
});

app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ status: "ok" });
});

// Only start listening when run directly (not when imported by tests).
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Chatbot server running at http://localhost:${PORT}`);
  });
}

export default app;
