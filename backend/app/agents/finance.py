from app.agents.base import BaseAgent
from app.services.groq_client import call_groq_api, parse_json_response
from typing import Dict, Any


class FinanceAgent(BaseAgent):
    def __init__(self):
        super().__init__("Finance Agent")

    def process(self, content: str) -> Dict[str, Any]:
        prompt = f"""Extract financial information from this invoice or financial document:

{content}

Please provide the response as valid JSON with these exact fields:
{{
    "vendor": "company name",
    "amount": "numeric amount",
    "currency": "USD/EUR/etc",
    "date": "date if found",
    "tax": "tax amount if found or null",
    "total": "total amount",
    "invoice_number": "if found",
    "payment_terms": "if found",
    "line_items": ["item1", "item2"],
    "summary": "brief summary"
}}

Return ONLY valid JSON, no additional text."""

        response = None
        try:
            response = call_groq_api(prompt, max_tokens=1000)
            result = parse_json_response(response)
            return self.to_json(result)
        except Exception as e:
            return self.to_json({"error": str(e), "raw_response": response})
