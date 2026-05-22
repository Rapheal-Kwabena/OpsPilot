from app.agents.base import BaseAgent
from app.services.groq_client import call_groq_api, parse_json_response
from typing import Dict, Any


class SupportAgent(BaseAgent):
    def __init__(self):
        super().__init__("Support Agent")

    def process(self, content: str) -> Dict[str, Any]:
        prompt = f"""You are a professional customer support specialist. Analyze this customer message and generate a professional support response:

Customer Message:
{content}

Provide the response as valid JSON:
{{
    "original_message": "brief summary of customer issue",
    "sentiment": "positive/negative/neutral",
    "urgency": "low/medium/high",
    "issue_category": "billing/technical/general/other",
    "suggested_reply": "professional, empathetic response to customer",
    "action_items": ["action1", "action2"],
    "follow_up_required": true/false
}}

Return ONLY valid JSON, no additional text."""

        response = None
        try:
            response = call_groq_api(prompt, max_tokens=1000)
            result = parse_json_response(response)
            return self.to_json(result)
        except Exception as e:
            return self.to_json({"error": str(e), "raw_response": response})
