from app.agents.base import BaseAgent
from app.services.groq_client import call_groq_api, parse_json_response
from typing import Dict, Any


class SchedulerAgent(BaseAgent):
    def __init__(self):
        super().__init__("Scheduler Agent")

    def process(self, content: str) -> Dict[str, Any]:
        prompt = f"""Extract tasks, deadlines, and scheduling information from this content:

{content}

Provide scheduling data as valid JSON:
{{
    "tasks": [
        {{"title": "task name", "priority": "high/medium/low", "due_date": "if mentioned"}}
    ],
    "deadlines": ["deadline1", "deadline2"],
    "meetings": [
        {{"title": "meeting", "date": "if mentioned", "participants": []}}
    ],
    "reminders": ["reminder1", "reminder2"],
    "action_items": ["action1", "action2"],
    "critical_dates": {{"date": "reason"}},
    "next_steps": ["step1", "step2"],
    "time_sensitive": true/false
}}

Return ONLY valid JSON, no additional text."""

        response = None
        try:
            response = call_groq_api(prompt, max_tokens=1000)
            result = parse_json_response(response)
            return self.to_json(result)
        except Exception as e:
            return self.to_json({"error": str(e), "raw_response": response})
