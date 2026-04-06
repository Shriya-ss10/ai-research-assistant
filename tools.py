# tools.py

import requests
from ddgs import DDGS
from datetime import datetime

class ResearchTools:

    @staticmethod
    def web_search(query: str, max_results: int = 5) -> list:

        try:
            with DDGS() as ddgs:

                results = []

                for r in ddgs.text(query, max_results=max_results):

                    results.append({
                        "title": r.get("title", ""),
                        "snippet": r.get("body", ""),
                        "url": r.get("href", "")
                    })

                return results

        except Exception as e:
            return [{"error": str(e)}]

    @staticmethod
    def extract_url_content(url: str) -> str:

        try:
            response = requests.get(url, timeout=10)
            return response.text[:2000]

        except:
            return "Extraction failed"

    @staticmethod
    def get_current_date() -> str:
        return datetime.now().strftime("%Y-%m-%d")