from abc import ABC, abstractmethod
from typing import Dict, Any
import json


class BaseAgent(ABC):
    def __init__(self, name: str):
        self.name = name

    @abstractmethod
    def process(self, content: str) -> Dict[str, Any]:
        pass

    def to_json(self, data: Dict[str, Any]) -> Dict[str, Any]:
        return {
            "agent": self.name,
            "data": data
        }
