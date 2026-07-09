/**
 * A small rule-based chatbot "brain".
 * Each rule has a matcher (regex) and either a fixed reply or a function
 * that generates a reply (optionally using regex capture groups).
 */

import { findKnowledgeAnswer } from "./knowledge";

export interface ChatContext {
  userName?: string;
  history: { role: "user" | "bot"; text: string }[];
}

interface Rule {
  pattern: RegExp;
  reply: (match: RegExpMatchArray, ctx: ChatContext) => string;
}

const rules: Rule[] = [
  {
    pattern: /\b(hi|hello|hey|yo)\b/i,
    reply: (_m, ctx) =>
      ctx.userName
        ? `Hello again, ${ctx.userName}! How can I help you?`
        : "Hello! What's your name?",
  },
  {
    pattern: /my name is ([a-zA-Z' -]+)/i,
    reply: (m, ctx) => {
      ctx.userName = m[1].trim();
      console.log("After:", ctx);
      return `Nice to meet you, ${ctx.userName}! Ask me for "help" to see what I can do.`;
    },
  },
  {
    pattern: /\bhelp\b/i,
    reply: () =>
      'I can: greet you, tell you about gaming domain, ott domain,remember your name, tell the time, tell a joke, do simple math like "2 + 2", or just chat. Try "joke" or "time".',
  },
  {
    pattern: /\b(joke)\b/i,
    reply: () => {
      const jokes = [
        "Why do programmers prefer dark mode? Because light attracts bugs.",
        "There are 10 types of people: those who understand binary and those who don't.",
        "I would tell you a UDP joke, but you might not get it.",
      ];
      return jokes[Math.floor(Math.random() * jokes.length)];
    },
  },
  {
    pattern: /\btime\b/i,
    reply: () => `It is currently ${new Date().toLocaleTimeString()} (server time).`,
  },
  {
    pattern: /(-?\d+(\.\d+)?)\s*([+\-*/])\s*(-?\d+(\.\d+)?)/,
    reply: (m) => {
      const a = parseFloat(m[1]);
      const op = m[3];
      const b = parseFloat(m[4]);
      let result: number;
      switch (op) {
        case "+":
          result = a + b;
          break;
        case "-":
          result = a - b;
          break;
        case "*":
          result = a * b;
          break;
        case "/":
          result = b === 0 ? NaN : a / b;
          break;
        default:
          result = NaN;
      }
      return Number.isNaN(result)
        ? "I couldn't compute that (division by zero?)."
        : `${a} ${op} ${b} = ${result}`;
    },
  },
  {
    pattern: /\b(bye|goodbye|see ya|exit|quit)\b/i,
    reply: (_m, ctx) =>
      ctx.userName ? `Goodbye, ${ctx.userName}! Come back soon.` : "Goodbye! Come back soon.",
  },
];

const fallbacks = [
  "I'm not sure I understand. Try saying \"help\" to see what I can do.",
  "Could you rephrase that? Type \"help\" for suggestions.",
  "Hmm, I don't have a response for that yet.",
];

export function getBotReply(userMessage: string, ctx: ChatContext): string {
  const trimmed = userMessage.trim();
  if (trimmed.length === 0) {
    return "Say something and I'll respond!";
  }

  for (const rule of rules) {
    const match = trimmed.match(rule.pattern);
    if (match) {
      return rule.reply(match, ctx);
    }
  }

  // No small-talk rule matched — check the knowledge base (Playwright, gaming, etc.)
  // before giving up with a generic fallback.
  const knowledgeAnswer = findKnowledgeAnswer(trimmed);
  if (knowledgeAnswer) {
    return knowledgeAnswer;
  }

  return fallbacks[Math.floor(Math.random() * fallbacks.length)];
}
