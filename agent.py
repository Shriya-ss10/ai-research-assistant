# agent.py
import requests
import json
from typing import Dict, Any, List
from tools import ResearchTools

class ResearchAgent:

    def __init__(self, model="llama3.2:3b", base_url="http://localhost:11434"):
        self.model = model
        self.base_url = base_url
        self.tools = ResearchTools()
        self.memory: List[str] = []
        self.sources: List[str] = []
        self.max_iterations = 8

    def _call_llm(self, prompt: str) -> dict:
        response = requests.post(
            f"{self.base_url}/api/generate",
            json={
                "model": self.model,
                "prompt": prompt,
                "format": "json",
                "stream": False
            }
        )

        raw = response.json()["response"]

        try:
            return json.loads(raw)
        except:
            return {
                "thought": "LLM output parsing failed",
                "action": "COMPLETE",
                "parameters": {}
            }

    def think(self, topic: str) -> dict:
        memory_context = "\n".join(self.memory[-5:])

        prompt = f"""
You are an autonomous research agent.

Task:
Research the topic "{topic}"

Previous steps:
{memory_context}

Available tools:
1. SEARCH (query)
2. EXTRACT (url)
3. COMPLETE (finish research, maximum iterations: {self.max_iterations})

Respond ONLY in JSON:
{{
    "thought": "...",
    "action": "SEARCH or EXTRACT or COMPLETE",
    "parameters": {{}}
}}

Guidelines:
- Prefer SEARCH first
- Use EXTRACT only when a useful URL is found
- After gathering sufficient information, choose COMPLETE
- Avoid repeating the same searches
"""

        return self._call_llm(prompt)

    def execute(self, action: str, params: Dict) -> Any:

        if action == "SEARCH":
            return self.tools.web_search(params.get("query", ""))

        elif action == "EXTRACT":
            return self.tools.extract_url_content(params.get("url", ""))

        return {"error": "Unknown action"}

    def run(self, topic: str) -> Dict:

        self.memory = [f"Starting research on {topic}"]
        self.sources = []
        memory_context = ""
        search_count = 0

        for i in range(self.max_iterations):

            memory_context = "\n".join(self.memory[-5:])
            decision = self.think(topic)

            self.memory.append(f"Thought: {decision.get('thought')}")

            action = decision.get("action")

            if action == "SEARCH":
                search_count += 1
            else:
                search_count = 0

            if search_count >= 3:
                action = "COMPLETE"

            if action == "COMPLETE":

                final_prompt = f"""
As an advanced Research Agent, explain the topic below clearly and factually.

Research topic:
{topic}

Use insights gathered in previous steps:
{memory_context}

VERY STRICT OUTPUT FORMAT (plain text only, no markdowns like # or *), 300-700 words:

Overview:
(120–150 words)

Background:
(80–120 words)

How It Works:
1. (Detailed explanation 1)
2. (Detailed explanation 2)
3. (Detailed explanation 3)

Applications:
1. (Application 1 Explanation)
2. (Application 2 Explanation)
3. (Application 3 Explanation)

Pros:
1. (Pros 1 Explanation)
2. (Pros 2 Explanation)

Limitations:
1. (Limitation 1 Explanation)
2. (Limitation 2 Explanation)

Future Scope:
(80–120 words)

Key Takeaways:
1. (Key Takeaway 1)
2. (Key Takeaway 2)
3. (Key Takeaway 3)
"""

                final_response = requests.post(
                    f"{self.base_url}/api/generate",
                    json={
                        "model": self.model,
                        "prompt": final_prompt,
                        "num_predict": 1000,
                        "temperature": 0.3,
                        "stream": False
                    }
                )

                final_text = final_response.json().get("response", "").strip()

                return {
                    "result": {
                        "final_answer": final_text,
                        "sources": self.sources
                    },
                    "iterations": i + 1,
                    "agent_log": self.memory
                }

            result = self.execute(action, decision.get("parameters", {}))

            # Collect sources from SEARCH results
            if action == "SEARCH" and isinstance(result, list):
                for item in result:
                    url = item.get("url")
                    if url and url not in self.sources:
                        self.sources.append(url)

            self.memory.append(f"{action} result: {str(result)[:1000]}")

        return {
            "result": {"error": "Max iterations reached"},
            "iterations": self.max_iterations,
            "agent_log": self.memory
        }