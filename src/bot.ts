/**
 * A small rule-based chatbot "brain".
 * Each rule has a matcher (regex) and either a fixed reply or a function
 * that generates a reply (optionally using regex capture groups).
 */

import { findKnowledgeAnswer } from "./knowledge";

export interface ChatContext {
  userName?: string;
  waitingForName?: boolean;
  history: { role: "user" | "bot"; text: string }[];
}

interface Rule {
  pattern: RegExp;
  reply: (match: RegExpMatchArray, ctx: ChatContext) => string;
}

const rules: Rule[] = [
  {
    pattern: /^(hi|hello|hey|yo)$/i,
    reply: (_m, ctx) => {
      if (ctx.userName) {
        return `Hello again, ${ctx.userName}! 👋 How can I help you today?`;
      }

      ctx.waitingForName = true;
      return "Hello! 👋 What's your name?";
    },
  },

  {
    pattern: /\bhelp\b/i,
    reply: () =>
`🎮 Welcome to the Gaming QA Knowledge Assistant!

I can help QA Engineers, Senior QA, Test Leads, and QA Managers understand the Gaming domain.

━━━━━━━━━━━━━━━━━━━━━━━

🎮 Gaming Basics
• Gaming Domain Overview
• Game Development Lifecycle
• Gaming Terminologies
• Game Engines
• Game Architecture

━━━━━━━━━━━━━━━━━━━━━━━

✅ QA Testing
• Gameplay Testing
• Functional Testing
• Multiplayer Testing
• Performance Testing
• Graphics Testing
• Audio Testing
• Compatibility Testing
• Regression Testing

━━━━━━━━━━━━━━━━━━━━━━━

🌐 Advanced Topics
• Matchmaking
• Network Testing
• Latency
• LiveOps
• Security Testing
• Cheat Prevention
• Analytics Validation

━━━━━━━━━━━━━━━━━━━━━━━

💳 Business Features
• Payment Testing
• Store Testing
• In-App Purchases
• Rewards
• Leaderboards
• Game Economy

━━━━━━━━━━━━━━━━━━━━━━━

👨‍💼 QA Lead Topics
• Test Strategy
• Test Planning
• Production Smoke Testing
• Defect Management
• High Risk Scenarios
• Interview Questions
• Best Practices

━━━━━━━━━━━━━━━━━━━━━━━

Example Questions

• What is Gaming Testing?
• Explain Multiplayer Testing.
• Explain Matchmaking.
• What testing is required in Gaming?
• What are production defects in Gaming?
• How do you test Leaderboards?
• What is LiveOps?
• Explain Game Economy.
• Responsibilities of a Gaming Test Lead.

Simply ask your question naturally and I'll provide a QA-focused answer.`,
  },

  {
    pattern: /\bjoke\b/i,
    reply: () => {
      const jokes = [
        "Why do programmers prefer dark mode? Because light attracts bugs.",
        "There are 10 types of people: those who understand binary and those who don't.",
        "I would tell you a UDP joke, but you might not get it."
      ];

      return jokes[Math.floor(Math.random() * jokes.length)];
    },
  },

  {
    pattern: /\btime\b/i,
    reply: () => `Current server time is ${new Date().toLocaleTimeString()}.`,
  },

  {
    pattern: /(-?\d+(\.\d+)?)\s*([+\-*/])\s*(-?\d+(\.\d+)?)/,
    reply: (m) => {
      const a = Number(m[1]);
      const b = Number(m[4]);

      switch (m[3]) {
        case "+": return `${a} + ${b} = ${a + b}`;
        case "-": return `${a} - ${b} = ${a - b}`;
        case "*": return `${a} * ${b} = ${a * b}`;
        case "/": return b === 0 ? "Division by zero is not allowed." : `${a} / ${b} = ${a / b}`;
        default: return "Unable to calculate.";
      }
    },
  },

  {
    pattern: /\b(bye|goodbye|exit|quit)\b/i,
    reply: (_m, ctx) =>
      ctx.userName
        ? `Goodbye ${ctx.userName}! Have a great day. 👋`
        : "Goodbye! 👋",
  },
];

const fallbacks = [
  "I'm not sure I understand. Try saying \"help\" to see what I can do.",
  "Could you rephrase that? Type \"help\" for suggestions.",
  "Hmm, I don't have a response for that yet.",
];

export function getBotReply(userMessage: string, ctx: ChatContext): string {
  const trimmed = userMessage.trim();

  if (!trimmed) {
    return "Say something and I'll respond!";
  }

  // If bot is waiting for user's name
  if (ctx.waitingForName) {
    if (/^[A-Za-z]{2,20}$/.test(trimmed)) {
      ctx.userName = trimmed;
      ctx.waitingForName = false;

      return `Nice to meet you, ${ctx.userName}! Type "help" to explore everything I can help you with.`;
    }

    if (/^(my name is|i am|i'm)\s+([A-Za-z ]+)$/i.test(trimmed)) {
      const match = trimmed.match(/^(my name is|i am|i'm)\s+([A-Za-z ]+)$/i)!;

      ctx.userName = match[2].trim();
      ctx.waitingForName = false;

      return `Nice to meet you, ${ctx.userName}! Type "help" to explore everything I can help you with.`;
    }

    return "Please enter only your first name (Example: Alex).";
  }

  // Small talk rules
  for (const rule of rules) {
    const match = trimmed.match(rule.pattern);
    if (match) {
      return rule.reply(match, ctx);
    }
  }

  // Knowledge Base
  const answer = findKnowledgeAnswer(trimmed);

  if (answer) {
    return answer;
  }

  return fallbacks[Math.floor(Math.random() * fallbacks.length)];
}
