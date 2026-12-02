from typing import Literal

from pydantic import BaseModel, Field, model_validator


MAX_USER_MESSAGE_CHARACTERS = 2000
MAX_ASSISTANT_MESSAGE_CHARACTERS = 12000
MAX_CHAT_MESSAGES = 8
MAX_CHAT_CONTENT_BYTES = 32000


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=MAX_ASSISTANT_MESSAGE_CHARACTERS)

    @model_validator(mode="after")
    def validate_role_content_length(self):
        maximum = (
            MAX_USER_MESSAGE_CHARACTERS
            if self.role == "user"
            else MAX_ASSISTANT_MESSAGE_CHARACTERS
        )
        if len(self.content) > maximum:
            raise ValueError(
                f"{self.role.capitalize()} messages must not exceed "
                f"{maximum} characters."
            )
        return self


class ChatRequest(BaseModel):
    messages: list[ChatMessage] = Field(min_length=1, max_length=MAX_CHAT_MESSAGES)
    include_portfolio_context: bool = False

    @model_validator(mode="after")
    def validate_total_content_size(self):
        total_bytes = sum(
            len(message.content.encode("utf-8")) for message in self.messages
        )
        if total_bytes > MAX_CHAT_CONTENT_BYTES:
            raise ValueError(
                "Conversation content must not exceed "
                f"{MAX_CHAT_CONTENT_BYTES} UTF-8 bytes."
            )
        return self


class ChatResponse(BaseModel):
    reply: str = Field(
        min_length=1,
        max_length=MAX_ASSISTANT_MESSAGE_CHARACTERS,
    )
