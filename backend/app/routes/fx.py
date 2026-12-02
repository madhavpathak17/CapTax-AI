from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
)

from app.dependencies.auth import (
    get_current_user,
)

from app.schemas.fx import (
    FXConversionRequest,
    FXConversionResponse,
)

from app.services.fx_service import (
    convert_to_inr, get_historical_rate, SUPPORTED_CURRENCIES,
)
from datetime import date


router = APIRouter(
    prefix="/fx",
    tags=["Foreign Exchange"],
)


@router.post(
    "/convert-to-inr",
    response_model=FXConversionResponse,
)
def convert_currency_to_inr(
    request: FXConversionRequest,
    current_user: dict = Depends(
        get_current_user
    ),
):

    try:

        result = convert_to_inr(
            amount=request.amount,
            currency=request.currency,
            transaction_date=request.date,
        )

        return {
            "original_amount": float(
                result[
                    "original_amount"
                ]
            ),

            "original_currency":
                result[
                    "original_currency"
                ],

            "inr_amount": float(
                result[
                    "inr_amount"
                ]
            ),

            "rate": float(
                result["rate"]
            ),

            "rate_date":
                result["rate_date"],

            "source":
                result["source"],
        }

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error),
        )

    except Exception as error:

        raise HTTPException(
            status_code=502,
            detail="Unable to retrieve exchange rate. Please try again later.",
        ) from error

@router.get("/rate")
def get_exchange_rate(
    base: str, quote: str, target_date: str | None = None,
    current_user: dict = Depends(get_current_user),
):
    base = base.upper().strip()
    quote = quote.upper().strip()
    if base not in SUPPORTED_CURRENCIES or quote not in SUPPORTED_CURRENCIES:
        raise HTTPException(status_code=422, detail="Unsupported currency.")
    try:
        result = get_historical_rate(base, quote, target_date or date.today().isoformat())
        return {"base": result["base"], "quote": result["quote"], "rate": float(result["rate"]), "rate_date": result["date"], "source": result["source"]}
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
    except Exception:
        raise HTTPException(status_code=502, detail="Exchange-rate provider is unavailable. Please try again later.")
