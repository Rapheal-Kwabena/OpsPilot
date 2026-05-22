import json
from groq import Groq
from app.config import settings


client = Groq(api_key=settings.groq_api_key)


def call_groq_api(prompt: str, max_tokens: int = 1000) -> str:
    try:
        message = client.chat.completions.create(
            messages=[{"role": "user", "content": prompt}],
            model="llama-3.1-8b-instant",
            max_tokens=max_tokens,
            temperature=0.3,
        )
        return message.choices[0].message.content
    except Exception as e:
        raise Exception(f"Groq API error: {str(e)}")


def parse_json_response(response: str) -> dict:
    try:
        # Try to extract JSON from the response
        if "```json" in response:
            json_str = response.split("```json")[1].split("```")[0].strip()
        elif "```" in response:
            json_str = response.split("```")[1].split("```")[0].strip()
        else:
            json_str = response

        return json.loads(json_str)
    except Exception:
        return {"raw_response": response}
