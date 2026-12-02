import os
import unittest
from datetime import datetime, timezone
from types import SimpleNamespace
from unittest.mock import Mock
from unittest.mock import patch

from pydantic import ValidationError

from app.schemas.chatbot import (
    MAX_ASSISTANT_MESSAGE_CHARACTERS,
    MAX_CHAT_CONTENT_BYTES,
    ChatMessage,
    ChatRequest,
)
from app.services.chatbot_service import (
    ChatbotConfigurationError,
    ChatbotProviderError,
    generate_chat_reply,
)


class ChatbotServiceTests(unittest.TestCase):
    def setUp(self):
        self.client = Mock()
        self.client.chat.completions.create.return_value = SimpleNamespace(
            choices=[
                SimpleNamespace(
                    message=SimpleNamespace(content="FIFO uses the oldest lot.")
                )
            ]
        )

    def test_requires_api_key_instead_of_returning_a_fallback_answer(self):
        with patch.dict(os.environ, {}, clear=True):
            with self.assertRaises(ChatbotConfigurationError):
                generate_chat_reply([], "user-1")

    def test_general_chat_does_not_load_or_send_transaction_context(self):
        with (
            patch.dict(os.environ, {"GROQ_API_KEY": "test-key"}, clear=True),
            patch(
                "app.services.chatbot_service.get_user_transactions"
            ) as get_transactions,
            patch(
                "app.services.chatbot_service.Groq",
                return_value=self.client,
            ) as groq,
        ):
            reply = generate_chat_reply(
                [ChatMessage(role="user", content="Explain FIFO.")],
                "user-1",
            )

        self.assertEqual(reply, "FIFO uses the oldest lot.")
        get_transactions.assert_not_called()
        groq.assert_called_once_with(
            api_key="test-key",
            timeout=30.0,
            max_retries=1,
        )
        request = self.client.chat.completions.create.call_args.kwargs
        self.assertIn("Indian tax concepts", request["messages"][0]["content"])
        self.assertIn("US IRS", request["messages"][0]["content"])

    def test_personalized_chat_sends_only_allowlisted_transaction_fields(self):
        self.client.chat.completions.create.return_value.choices[
            0
        ].message.content = "You recorded 2 TEST buys."
        transactions = [
            {
                "id": "private-id",
                "date": datetime(2025, 1, 2, tzinfo=timezone.utc),
                "symbol": "TEST",
                "transaction_type": "BUY",
                "quantity": 2,
                "price": 10,
                "currency": "USD",
                "total_value": 20,
                "broker": "private broker",
            }
        ]
        with (
            patch.dict(os.environ, {"GROQ_API_KEY": "test-key"}, clear=True),
            patch(
                "app.services.chatbot_service.get_user_transactions",
                return_value=transactions,
            ),
            patch(
                "app.services.chatbot_service.Groq",
                return_value=self.client,
            ),
        ):
            reply = generate_chat_reply(
                [
                    ChatMessage(
                        role="user",
                        content="Summarize my activity.",
                    )
                ],
                "user-1",
                include_portfolio_context=True,
            )

        self.assertEqual(reply, "You recorded 2 TEST buys.")
        request = self.client.chat.completions.create.call_args.kwargs
        system_text = request["messages"][0]["content"]
        self.assertIn('"symbol": "TEST"', system_text)
        self.assertIn('"total_value": 20', system_text)
        self.assertNotIn("private-id", system_text)
        self.assertNotIn("private broker", system_text)

    def test_selected_non_indian_jurisdiction_is_used_in_system_instruction(self):
        with (
            patch.dict(os.environ, {"GROQ_API_KEY": "test-key"}, clear=True),
            patch("app.services.chatbot_service.Groq", return_value=self.client),
        ):
            generate_chat_reply(
                [ChatMessage(role="user", content="Explain capital gains.")],
                "user-1",
                tax_jurisdiction="US",
            )

        system_text = self.client.chat.completions.create.call_args.kwargs[
            "messages"
        ][0]["content"]
        self.assertIn("selected tax jurisdiction is US", system_text)
        self.assertNotIn("Do not present US IRS", system_text)

    def test_empty_provider_reply_is_reported_as_provider_error(self):
        self.client.chat.completions.create.return_value.choices[0].message.content = " "
        with (
            patch.dict(os.environ, {"GROQ_API_KEY": "test-key"}, clear=True),
            patch("app.services.chatbot_service.Groq", return_value=self.client),
        ):
            with self.assertRaises(ChatbotProviderError):
                generate_chat_reply(
                    [ChatMessage(role="user", content="Explain FIFO.")],
                    "user-1",
                )

    def test_oversized_provider_reply_is_reported_as_provider_error(self):
        self.client.chat.completions.create.return_value.choices[
            0
        ].message.content = "x" * (MAX_ASSISTANT_MESSAGE_CHARACTERS + 1)
        with (
            patch.dict(os.environ, {"GROQ_API_KEY": "test-key"}, clear=True),
            patch("app.services.chatbot_service.Groq", return_value=self.client),
        ):
            with self.assertRaisesRegex(
                ChatbotProviderError,
                "exceeded the message size limit",
            ):
                generate_chat_reply(
                    [ChatMessage(role="user", content="Explain FIFO.")],
                    "user-1",
                )

    def test_provider_failure_does_not_return_internal_error_text(self):
        self.client.chat.completions.create.side_effect = RuntimeError(
            "sensitive provider details"
        )
        with (
            patch.dict(os.environ, {"GROQ_API_KEY": "test-key"}, clear=True),
            patch("app.services.chatbot_service.Groq", return_value=self.client),
        ):
            with self.assertRaises(ChatbotProviderError) as raised:
                generate_chat_reply(
                    [ChatMessage(role="user", content="Explain FIFO.")],
                    "user-1",
                )

        self.assertNotIn("sensitive provider details", str(raised.exception))

    def test_five_consecutive_requests_accept_long_assistant_history(self):
        self.client.chat.completions.create.side_effect = [
            SimpleNamespace(
                choices=[
                    SimpleNamespace(
                        message=SimpleNamespace(
                            content=(
                                "A detailed explanation. "
                                + ("FIFO details. " * 700)
                            )
                        )
                    )
                ]
            )
            if turn == 2
            else SimpleNamespace(
                choices=[
                    SimpleNamespace(
                        message=SimpleNamespace(content=f"Reply {turn + 1}.")
                    )
                ]
            )
            for turn in range(5)
        ]
        history = []

        with (
            patch.dict(os.environ, {"GROQ_API_KEY": "test-key"}, clear=True),
            patch("app.services.chatbot_service.Groq", return_value=self.client),
        ):
            for turn in range(5):
                request_messages = [
                    *history[-6:],
                    ChatMessage(
                        role="user",
                        content=f"Question {turn + 1}?",
                    ),
                ]
                ChatRequest(messages=request_messages)
                reply = generate_chat_reply(request_messages, "user-1")
                history.extend(request_messages[-1:])
                history.append(ChatMessage(role="assistant", content=reply))

        self.assertEqual(self.client.chat.completions.create.call_count, 5)
        fifth_request = self.client.chat.completions.create.call_args_list[4]
        self.assertTrue(
            any(
                message["role"] == "assistant"
                and len(message["content"]) > 2000
                for message in fifth_request.kwargs["messages"]
            )
        )

    def test_chat_message_limits_are_role_specific(self):
        with self.assertRaises(ValidationError):
            ChatMessage(role="user", content="x" * 2001)

        self.assertEqual(
            len(
                ChatMessage(
                    role="assistant",
                    content="x" * MAX_ASSISTANT_MESSAGE_CHARACTERS,
                ).content
            ),
            MAX_ASSISTANT_MESSAGE_CHARACTERS,
        )

        with self.assertRaises(ValidationError):
            ChatMessage(
                role="assistant",
                content="x" * (MAX_ASSISTANT_MESSAGE_CHARACTERS + 1),
            )

    def test_chat_request_rejects_excessive_total_utf8_content(self):
        with self.assertRaises(ValidationError):
            ChatRequest(
                messages=[
                    ChatMessage(role="user", content="\U0001f4b0" * 2000)
                    for _ in range(5)
                ]
            )


if __name__ == "__main__":
    unittest.main()
