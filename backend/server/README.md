# Yummyz backend

Express + MongoDB API for customer orders, kitchen operations, and rider delivery.

## Setup
1. Open a terminal in `backend/server`.
2. Run `npm install`.
3. Configure `.env` with `MONGODB_URI`, `JWT_SECRET`, and the rider settings below.
4. Run `npm run dev` for development or `npm start` for production.

The server seeds its sample menu only when the foods collection is empty; it preserves existing menu data on restarts.

## Rider registration
Set `DELIVERY_SIGNUP_PIN` in the backend `.env` to the private PIN issued by the head office. This PIN is checked only on the server and must never be added to frontend environment variables or shared source control. Rider signup requires this PIN and a delivery vehicle selection.

Riders earn a fixed Tk 60 for each completed delivery. Earnings are recorded only when an order reaches `delivered`.

Riders can update their name, phone, vehicle, and password in their profile after confirming their current password. Email changes require a current-password check and a verification code sent to the new address.

## Order and delivery flow
Admins confirm customer orders and set the preparation estimate. Kitchen staff advance orders through preparing and ready for pickup. Admins can offer a readying order to a verified rider; unassigned confirmed orders are also available for riders to claim. Riders can accept or refuse offers, confirm pickup, start delivery, and mark the order delivered. Customers can follow order progress, and rider earnings are recorded on delivery completion.
