from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from app.dependencies.auth import get_current_user
from app.database.connection import get_database

router = APIRouter(prefix="/preferences", tags=["User Preferences"])
SUPPORTED_CURRENCIES = {"INR", "USD", "EUR", "GBP", "JPY", "AUD", "CAD", "CHF", "SGD"}
SUPPORTED_JURISDICTIONS = {"IN", "US", "GB", "CA", "AU", "SG", "CH", "DE", "FR", "JP"}

class PreferenceUpdate(BaseModel):
    display_currency: str = Field(default="INR", min_length=3, max_length=3)
    tax_jurisdiction: str = Field(default="IN", min_length=2, max_length=2)

@router.get("")
def get_preferences(current_user: dict = Depends(get_current_user)):
    return {"display_currency": current_user.get("display_currency", "INR"), "tax_jurisdiction": current_user.get("tax_jurisdiction", "IN")}

@router.put("")
def update_preferences(payload: PreferenceUpdate, current_user: dict = Depends(get_current_user)):
    currency = payload.display_currency.upper()
    jurisdiction = payload.tax_jurisdiction.upper()
    if currency not in SUPPORTED_CURRENCIES:
        raise HTTPException(status_code=422, detail="Unsupported display currency.")
    if jurisdiction not in SUPPORTED_JURISDICTIONS:
        raise HTTPException(status_code=422, detail="Unsupported tax jurisdiction.")
    db = get_database()
    db["users"].update_one({"_id": current_user["_id"]}, {"$set": {"display_currency": currency, "tax_jurisdiction": jurisdiction}})
    return {"display_currency": currency, "tax_jurisdiction": jurisdiction}
