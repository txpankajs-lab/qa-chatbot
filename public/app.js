(function () {
  const messagesEl = document.getElementById("messages");
  const formEl = document.getElementById("chat-form");
  const inputEl = document.getElementById("chat-input");

  // Simple per-tab session id so the server can keep conversational context.
  const sessionId =
    sessionStorage.getItem("chat-session-id") ||
    (() => {
      const id = Math.random().toString(36).slice(2);
      sessionStorage.setItem("chat-session-id", id);
      return id;
    })();

  function appendMessage(text, role) {
    const div = document.createElement("div");
    div.className = `msg ${role}`;
    div.dataset.testid = `msg-${role}`;
    div.textContent = text;
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  // Greet the user on load.
  appendMessage("Hi! I'm a simple TypeScript-powered chatbot. Say hello!", "bot");

  formEl.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = inputEl.value.trim();
    if (!text) return;

    appendMessage(text, "user");
    inputEl.value = "";
    inputEl.focus();

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, sessionId }),
      });

      if (!res.ok) {
        appendMessage("Sorry, something went wrong on the server.", "bot");
        return;
      }

      const data = await res.json();
      appendMessage(data.reply, "bot");
    } catch (err) {
      appendMessage("Network error - is the server running?", "bot");
    }
  });
})();
