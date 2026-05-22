from app.agents.base import BaseAgent
from app.services.groq_client import call_groq_api, parse_json_response
from typing import Dict, Any


class AnalyticsAgent(BaseAgent):
    def __init__(self):
        super().__init__("Analytics Agent")

    def process(self, content: str) -> Dict[str, Any]:
        prompt = f"""Analyze this document and extract key insights:

{content}

Provide analysis as valid JSON:
{{
    "summary": "2-3 sentence executive summary",
    "key_insights": ["insight1", "insight2", "insight3"],
    "entities": {{"people": [], "companies": [], "locations": []}},
    "sentiment": "positive/negative/neutral",
    "tone": "formal/informal/technical",
    "main_topics": ["topic1", "topic2"],
    "data_points": {{"metric": "value"}},
    "recommendations": ["recommendation1", "recommendation2"]
}}

Return ONLY valid JSON, no additional text."""

        response = None
        try:
            response = call_groq_api(prompt, max_tokens=1200)
            result = parse_json_response(response)
            return self.to_json(result)
        except Exception as e:
            return self.to_json({"error": str(e), "raw_response": response})
