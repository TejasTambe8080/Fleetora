import os
import json
import numpy as np
import pandas as pd
import joblib
from sklearn.ensemble import RandomForestRegressor, RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, r2_score, accuracy_score

os.makedirs("data", exist_ok=True)
os.makedirs("models", exist_ok=True)

np.random.seed(42)
N = 2000

# 1. Fuel Consumption & Trip Cost Regressor
distance_km = np.random.uniform(15, 650, N)
gross_weight_tons = np.random.uniform(4.5, 32.0, N)
vehicle_height_m = np.random.uniform(2.6, 4.2, N)
traffic_index = np.random.uniform(0.8, 1.8, N)

base_consumption = (distance_km / 4.8) * (1 + 0.032 * gross_weight_tons) * (1 + 0.06 * (vehicle_height_m - 2.5)) * traffic_index
fuel_liters = np.maximum(base_consumption + np.random.normal(0, 2.2, N), 2.0)

fuel_df = pd.DataFrame({
    "distance_km": distance_km,
    "gross_weight_tons": gross_weight_tons,
    "vehicle_height_m": vehicle_height_m,
    "traffic_index": traffic_index,
    "fuel_liters": fuel_liters
})
fuel_df.to_csv("data/fleetora_fuel_dataset.csv", index=False)

Xf_train, Xf_test, yf_train, yf_test = train_test_split(
    fuel_df[["distance_km", "gross_weight_tons", "vehicle_height_m", "traffic_index"]],
    fuel_df["fuel_liters"],
    test_size=0.2,
    random_state=42
)
fuel_model = RandomForestRegressor(n_estimators=120, random_state=42)
fuel_model.fit(Xf_train, yf_train)
yf_pred = fuel_model.predict(Xf_test)
fuel_r2 = round(float(r2_score(yf_test, yf_pred)), 4)
fuel_mae = round(float(mean_absolute_error(yf_test, yf_pred)), 2)
joblib.dump(fuel_model, "models/fuel_predictor.pkl")

# 2. Customer Payment Default Risk Classifier
avg_delay_days = np.random.exponential(scale=10, size=N)
invoice_amount = np.random.uniform(10000, 350000, N)
current_pending_balance = np.random.uniform(0, 500000, N)
order_count = np.random.randint(1, 45, N)

risk_score = (avg_delay_days * 1.8) + (current_pending_balance / 15000) + (invoice_amount / 25000) - (order_count * 0.4)
high_risk = (risk_score > 32).astype(int)

risk_df = pd.DataFrame({
    "avg_delay_days": avg_delay_days,
    "invoice_amount": invoice_amount,
    "current_pending_balance": current_pending_balance,
    "order_count": order_count,
    "high_risk": high_risk
})
risk_df.to_csv("data/fleetora_credit_risk_dataset.csv", index=False)

Xr_train, Xr_test, yr_train, yr_test = train_test_split(
    risk_df[["avg_delay_days", "invoice_amount", "current_pending_balance", "order_count"]],
    risk_df["high_risk"],
    test_size=0.2,
    random_state=42
)
risk_model = RandomForestClassifier(n_estimators=100, random_state=42)
risk_model.fit(Xr_train, yr_train)
risk_acc = round(float(accuracy_score(yr_test, risk_model.predict(Xr_test))) * 100, 2)
joblib.dump(risk_model, "models/payment_risk.pkl")

# 3. Predictive Vehicle Maintenance Classifier
odometer_km = np.random.uniform(5000, 180000, N)
avg_load_ratio = np.random.uniform(0.5, 1.35, N)
days_since_service = np.random.randint(5, 240, N)
service_needed = ((odometer_km % 15000 > 12500) | (days_since_service > 140) | (avg_load_ratio > 1.15)).astype(int)

maint_df = pd.DataFrame({
    "odometer_km": odometer_km,
    "avg_load_ratio": avg_load_ratio,
    "days_since_service": days_since_service,
    "service_needed": service_needed
})
maint_df.to_csv("data/fleetora_maintenance_dataset.csv", index=False)

Xm_train, Xm_test, ym_train, ym_test = train_test_split(
    maint_df[["odometer_km", "avg_load_ratio", "days_since_service"]],
    maint_df["service_needed"],
    test_size=0.2,
    random_state=42
)
maint_model = RandomForestClassifier(n_estimators=100, random_state=42)
maint_model.fit(Xm_train, ym_train)
maint_acc = round(float(accuracy_score(ym_test, maint_model.predict(Xm_test))) * 100, 2)
joblib.dump(maint_model, "models/maintenance_predictor.pkl")

tabular_metrics = {
    "fuel_regressor": {
        "r2_score": fuel_r2,
        "mae_liters": fuel_mae,
        "feature_importances": dict(zip(["Distance (km)", "Gross Weight (T)", "Height (m)", "Traffic Index"], [round(float(x), 3) for x in fuel_model.feature_importances_]))
    },
    "payment_risk_classifier": {
        "accuracy_percent": risk_acc,
        "feature_importances": dict(zip(["Avg Delay Days", "Invoice Amount", "Pending Balance", "Order Count"], [round(float(x), 3) for x in risk_model.feature_importances_]))
    },
    "maintenance_classifier": {
        "accuracy_percent": maint_acc
    }
}

with open("models/tabular_metrics.json", "w") as f:
    json.dump(tabular_metrics, f, indent=2)

print("[Fleetora ML] All 3 tabular models trained & saved:", tabular_metrics)
