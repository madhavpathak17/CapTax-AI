
import pandas as pd
import numpy as np

from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error


REQUIRED_COLUMNS = [
    "Date", "Open", "High", "Low", "Close", "Volume"
]


def prepare_data(df):
    df.columns = df.columns.str.strip()

    missing = [
        col for col in REQUIRED_COLUMNS
        if col not in df.columns
    ]

    if missing:
        raise ValueError(
            f"Missing required columns: {missing}"
        )

    df = df[REQUIRED_COLUMNS].copy()

    df["Date"] = pd.to_datetime(
        df["Date"], errors="coerce"
    )

    numeric_columns = [
        "Open", "High", "Low", "Close", "Volume"
    ]

    for col in numeric_columns:
        df[col] = pd.to_numeric(
            df[col], errors="coerce"
        )

    df = df.dropna()
    df = df.sort_values("Date")
    df = df.drop_duplicates(subset=["Date"])

    if len(df) < 60:
        raise ValueError(
            "At least 60 valid trading-day records are required."
        )

    # Feature engineering
    df["Previous_Close"] = df["Close"].shift(1)
    df["Close_2_Days_Ago"] = df["Close"].shift(2)
    df["Close_3_Days_Ago"] = df["Close"].shift(3)
    df["Close_5_Days_Ago"] = df["Close"].shift(5)

    df["Return_1_Day"] = (
        df["Close"].shift(1) /
        df["Close"].shift(2) - 1
    )

    df["MA_5"] = (
        df["Close"].shift(1)
        .rolling(window=5).mean()
    )

    df["MA_20"] = (
        df["Close"].shift(1)
        .rolling(window=20).mean()
    )

    df["High_Low_Range"] = (
        df["High"] - df["Low"]
    )

    df["Target"] = df["Close"].shift(-1)

    df = df.dropna().reset_index(drop=True)

    return df


def train_and_predict(df):

    df = prepare_data(df)

    features = [
        "Open",
        "High",
        "Low",
        "Volume",
        "Previous_Close",
        "Close_2_Days_Ago",
        "Close_3_Days_Ago",
        "Close_5_Days_Ago",
        "Return_1_Day",
        "MA_5",
        "MA_20",
        "High_Low_Range"
    ]

    X = df[features]
    y = df["Target"]

    # Chronological split: no random shuffling
    split_index = int(len(df) * 0.8)

    if split_index < 20 or len(df) - split_index < 5:
        raise ValueError(
            "Not enough records for model evaluation."
        )

    X_train = X.iloc[:split_index]
    X_test = X.iloc[split_index:]

    y_train = y.iloc[:split_index]
    y_test = y.iloc[split_index:]

    model = RandomForestRegressor(
        n_estimators=150,
        max_depth=10,
        random_state=42,
        n_jobs=-1
    )

    model.fit(X_train, y_train)

    # Evaluate on unseen historical records
    test_predictions = model.predict(X_test)

    mae = mean_absolute_error(
        y_test, test_predictions
    )

    rmse = np.sqrt(
        mean_squared_error(y_test, test_predictions)
    )

    # Predict the next trading day's close
    latest_features = X.iloc[[-1]]
    predicted_price = model.predict(latest_features)[0]

    latest_close = float(df.iloc[-1]["Close"])

    change_percent = (
        (predicted_price - latest_close)
        / latest_close
    ) * 100

    return {
        "model": "Random Forest Regression",
        "latest_date": str(
            df.iloc[-1]["Date"].date()
        ),
        "latest_close": round(latest_close, 2),
        "predicted_next_close": round(
            float(predicted_price), 2
        ),
        "predicted_change_percent": round(
            float(change_percent), 2
        ),
        "mae": round(float(mae), 4),
        "rmse": round(float(rmse), 4),
        "training_records": len(X_train),
        "testing_records": len(X_test),
        "disclaimer": (
            "Experimental ML prediction, not financial advice."
        )
    }



if __name__ == "__main__":
    import numpy as np

    np.random.seed(42)

    dates = pd.date_range(
        start="2023-01-01",
        periods=200,
        freq="B"
    )

    prices = 100 + np.cumsum(
        np.random.normal(0.2, 1.5, 200)
    )

    sample_data = pd.DataFrame({
        "Date": dates,
        "Open": prices - np.random.uniform(0, 1, 200),
        "High": prices + np.random.uniform(0, 2, 200),
        "Low": prices - np.random.uniform(0, 2, 200),
        "Close": prices,
        "Volume": np.random.randint(10000, 100000, 200)
    })

    result = train_and_predict(sample_data)

    print("\n===== CAPTAX AI ML MODEL =====")
    for key, value in result.items():
        print(f"{key}: {value}")
