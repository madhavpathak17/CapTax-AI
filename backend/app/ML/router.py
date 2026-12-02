
from pathlib import Path
from datetime import date
import re

import pandas as pd
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException

from app.ML.stock_prediction import train_and_predict
from app.dependencies.auth import get_current_user


router = APIRouter(prefix="/ml", tags=["Machine Learning"])

# backend/Data/Stocks
STOCKS_DIR = Path(__file__).resolve().parents[2] / "Data" / "Stocks"

REQUIRED_COLUMNS = [
    "Date",
    "Open",
    "High",
    "Low",
    "Close",
    "Volume",
]

MAX_FILE_SIZE = 20 * 1024 * 1024


def prepare_stock_data(df: pd.DataFrame) -> pd.DataFrame:
    """Clean the NSE CSV and retain columns required by the ML model."""

    df.columns = df.columns.astype(str).str.strip()

    missing = [col for col in REQUIRED_COLUMNS if col not in df.columns]

    if missing:
        raise ValueError(
            f"Missing required columns: {', '.join(missing)}"
        )

    df = df[REQUIRED_COLUMNS].copy()

    df["Date"] = pd.to_datetime(df["Date"], errors="coerce")

    numeric_columns = [
        "Open",
        "High",
        "Low",
        "Close",
        "Volume",
    ]

    for column in numeric_columns:
        df[column] = pd.to_numeric(df[column], errors="coerce")

    df = df.dropna(subset=REQUIRED_COLUMNS)

    df = df.sort_values("Date")
    df = df.drop_duplicates(subset=["Date"], keep="last")

    df = df.reset_index(drop=True)

    if len(df) < 60:
        raise ValueError(
            f"Only {len(df)} valid records found. At least 60 are required."
        )

    return df


def load_stock_file(symbol: str) -> pd.DataFrame:
    """Load a stock CSV using its NSE symbol."""

    if not re.fullmatch(r"[A-Za-z0-9_-]+", symbol):
        raise HTTPException(status_code=400, detail="Invalid stock symbol.")

    filename = f"{symbol.upper()}.csv"
    file_path = STOCKS_DIR / filename

    if not file_path.is_file():
        raise HTTPException(
            status_code=404,
            detail=f"Dataset for {symbol.upper()} was not found."
        )

    try:
        df = pd.read_csv(file_path)
        return prepare_stock_data(df)

    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Unable to read the selected stock dataset."
        ) from exc


@router.get("/stocks")
def get_available_stocks():
    """Return all available stock datasets."""

    if not STOCKS_DIR.is_dir():
        raise HTTPException(
            status_code=500,
            detail="Stock dataset folder was not found."
        )

    files = sorted(
        file for file in STOCKS_DIR.glob("*.csv")
        if file.name.lower() != "stock_metadata.csv"
    )

    stocks = [
        {
            "symbol": file.stem.upper(),
            "name": file.stem.upper()
        }
        for file in files
    ]

    return {
        "total_stocks": len(stocks),
        "stocks": stocks
    }


@router.post("/predict/{symbol}")
def predict_selected_stock(
    symbol: str,
    current_user: dict = Depends(get_current_user),
):
    """Train the model and predict using a stored stock dataset."""

    df = load_stock_file(symbol)

    try:
        result = train_and_predict(df)

        latest_date = df["Date"].iloc[-1].date()
        days_old = (date.today() - latest_date).days

        result.update({
            "symbol": symbol.upper(),
            "dataset_latest_date": latest_date.isoformat(),
            "dataset_age_days": days_old,
            "data_status": (
                "outdated" if days_old > 30 else "recent"
            ),
            "historical_chart": [
                {
                    "date": row["Date"].strftime("%Y-%m-%d"),
                    "close": round(float(row["Close"]), 2)
                }
                for _, row in df.tail(90).iterrows()
            ]
        })

        return result

    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    except HTTPException:
        raise

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Stock prediction failed. Please try again later."
        ) from exc


@router.post("/predict")
async def predict_uploaded_stock(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):
    """Keep the existing manual CSV upload feature."""

    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a valid CSV file."
        )

    content = await file.read(MAX_FILE_SIZE + 1)

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Maximum file size is 20 MB."
        )

    try:
        from io import BytesIO

        df = pd.read_csv(BytesIO(content))
        df = prepare_stock_data(df)

        return train_and_predict(df)

    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Stock prediction failed. Please try again later."
        ) from exc

    finally:
        await file.close()
