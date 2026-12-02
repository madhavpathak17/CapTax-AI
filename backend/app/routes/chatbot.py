from fastapi import APIRouter, Depends, HTTPException, status

from app.dependencies.auth import get_current_user
from app.schemas.chatbot import ChatRequest, ChatResponse
from app.services.chatbot_service import (
    ChatbotConfigurationError,
    ChatbotProviderError,
    ChatbotRateLimitError,
    ChatbotTimeoutError,
    generate_chat_reply,
)


router = APIRouter(prefix="/chat", tags=["AI Chat"])


@router.post("", response_model=ChatResponse)
def create_chat_reply(
    request: ChatRequest,
    current_user: dict = Depends(get_current_user),
):
    if request.messages[-1].role != "user":
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="The last chat message must be from the user.",
        )

    try:
        reply = generate_chat_reply(
            request.messages,
            current_user["_id"],
            request.include_portfolio_context,
            current_user.get("tax_jurisdiction", "IN"),
        )
    except ChatbotRateLimitError as error:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=str(error),
        ) from error
    except ChatbotTimeoutError as error:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail=str(error),
        ) from error
    except ChatbotConfigurationError as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(error),
        ) from error
    except ChatbotProviderError as error:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(error),
        ) from error

    return {"reply": reply}
