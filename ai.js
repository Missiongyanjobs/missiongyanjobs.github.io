/* ==========================================
   MISSION GYAN AI - frontend
   Website: Mission Gyan Jobs
   API key yahan NAHI hai. Request Cloudflare Worker ke through jaati hai,
   aur key sirf Worker ke secret me rehti hai.
   ========================================== */

// 1. Apne Cloudflare Worker ka URL yahan daalo (Deploy ke baad milega)
const MISSION_GYAN_AI_URL = "https://mission-gyan-ai.YOUR-SUBDOMAIN.workers.dev";

// 2. Conversation history (page reload par reset)
let missionGyanHistory = [];
const MAX_HISTORY_MESSAGES = 12;

// 3. Main function
async function askMissionGyan(question) {
  if (typeof question !== "string" || !question.trim()) {
    throw new Error("Please enter your question.");
  }

  const userQuestion = question.trim();
  if (userQuestion.length > 2000) {
    throw new Error("Sawal bahut lamba hai. 2000 characters se kam rakho.");
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);

  try {
    const response = await fetch(MISSION_GYAN_AI_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [
          ...missionGyanHistory,
          { role: "user", content: userQuestion }
        ]
      }),
      signal: controller.signal
    });

    const responseText = await response.text();
    let data;
    try {
      data = JSON.parse(responseText);
    } catch {
      throw new Error("AI server ne galat response diya. Dobara try karo.");
    }

    if (!response.ok) {
      const apiMessage = data?.error?.message || data?.message || "";
      console.error("Mission Gyan AI error:", response.status, apiMessage);
      if (response.status === 429) {
        throw new Error("Abhi bahut log AI use kar rahe hain. Thodi der baad try karo.");
      }
      throw new Error(apiMessage || `AI error (${response.status}).`);
    }

    const answer = data?.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim()) {
      throw new Error("AI ne khaali jawab diya. Dobara try karo.");
    }

    missionGyanHistory.push(
      { role: "user", content: userQuestion },
      { role: "assistant", content: answer.trim() }
    );
    if (missionGyanHistory.length > MAX_HISTORY_MESSAGES) {
      missionGyanHistory = missionGyanHistory.slice(-MAX_HISTORY_MESSAGES);
    }

    return answer.trim();
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("AI request time out ho gayi. Internet check karke dobara try karo.");
    }
    if (error instanceof TypeError) {
      throw new Error("Network error. Internet check karke dobara try karo.");
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

function resetMissionGyanChat() {
  missionGyanHistory = [];
}

window.askMissionGyan = askMissionGyan;
window.resetMissionGyanChat = resetMissionGyanChat;
