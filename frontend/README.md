# Yummyz — updated authentication starter

## What's included
- Responsive Yummy homepage with shared Header and Footer.
- Role-based Customer / Delivery Partner login and registration UI.
- Email verification using a 6-digit one-time code.
- Registration switches to email verification; successful verification switches to the sign-in form.
- Successful sign-in stores the JWT and user profile, closes the modal, and returns to the homepage.
- Signed-in header shows a profile icon instead of Sign In / Register.
- `/profile` displays a basic customer or delivery partner profile.
- Express + MongoDB backend with password hashing, verification-code hashing, expiry, attempt limit, resend cooldown, JWT login, and `GET /api/auth/me`.

## 1. Start the frontend
From the project root:
```bash
npm install
cp .env.example .env
npm run dev
```
On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp` if needed. Open the Vite URL, usually http://localhost:5173.

## 2. MongoDB Atlas setup
1. Sign in to MongoDB Atlas and create a free cluster.
2. Under **Database Access**, create a database username and password.
3. Under **Network Access**, allow your current development IP. Avoid `0.0.0.0/0` for production.
4. Click **Connect → Drivers → Node.js**, copy the connection string.
5. Replace username/password and set the database name to `yummy` in `server/.env`.
6. Mongoose creates the `users` collection when the first user registers. The user document stores name, email, phone, role, passwordHash, emailVerified and verification-code metadata. The raw password and raw verification code are never stored.

## 3. Email verification (Gmail SMTP example)
1. Use a dedicated Yummy project email address if possible.
2. Enable 2-Step Verification for that Google account.
3. Create a Google **App Password**. Use this 16-character app password, not your normal Gmail password.
4. Copy `server/.env.example` to `server/.env` and fill in `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `MONGODB_URI`, and a long random `JWT_SECRET`.
5. Keep `server/.env` private and never commit it to GitHub. `.env` is not included in this ZIP.

If you use another email provider, replace SMTP host, port, secure mode and credentials with that provider's SMTP settings.

## 4. Start the backend
Open a second terminal:
```bash
cd server
npm install
```
Create `server/.env` from `server/.env.example`, fill all values, then run:
```bash
npm run dev
```
The API should be available at http://localhost:5000. Test `GET http://localhost:5000/api/health` in a browser. Restart Vite after editing the root `.env`.

## 5. API routes used by the frontend
| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Creates pending customer/delivery account and emails code |
| POST | `/api/auth/verify-email` | Verifies code and activates account |
| POST | `/api/auth/resend-code` | Resends code subject to 60-second cooldown |
| POST | `/api/auth/login` | Checks password, verified status and selected role; returns JWT |
| GET | `/api/auth/me` | Returns current profile when `Authorization: Bearer <token>` is supplied |
| GET | `/api/health` | API health check |

## 6. Registration and sign-in behavior
- Customer and Delivery Partner can register.
- Admin cannot self-register from the public modal. Create admin users through a private, controlled process before enabling the Kitchen/Admin portal.
- A 6-digit code expires after 10 minutes. Five wrong code attempts lock verification until a new code is requested. Resend has a 60-second cooldown.
- After successful email verification, the UI switches to Login and asks the user to sign in. It does not silently sign them in.
- After successful login, the token and basic user profile are stored in localStorage, the modal closes, and the user lands on `/`.
- The profile page is a starter screen; add order history, addresses, delivery earnings and settings later.

## 7. Existing React project integration
If you already have a Vite React project, copy the updated `src/components`, `src/pages`, `src/App.jsx` and `src/styles.css` into it. Keep your own `src/main.jsx` if it already imports CSS and wraps App in `BrowserRouter`. Merge dependencies instead of replacing your package.json. Add Axios if not already installed.

## Security before deployment
This is a learning project starter. Before production, add API rate limiting, strict input validation, secure cookie-based sessions or carefully managed token storage, HTTPS, CSRF protection where applicable, role-based authorization middleware on every protected route, and email abuse controls. Do not trust a role from the browser for privileged access. Do not expose SMTP credentials or JWT secrets in frontend environment variables. Do not put secrets in a VITE_ variable.
