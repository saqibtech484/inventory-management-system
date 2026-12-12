# StockFlow — Live-ready Inventory Management Starter

React + Vite + Tailwind CSS frontend, Express API, MongoDB database, JWT authentication using httpOnly cookies.

## Included
- One-time first Admin setup (the first admin account is created through the setup screen)
- Public signup is disabled after the first Admin exists
- Admin can create Staff accounts
- Login and logout
- Password hashing with bcrypt
- JWT stored in an httpOnly cookie
- Protected API routes and per-owner inventory data isolation
- Product CRUD, categories through product data, stock purchases/sales/adjustments, low-stock alerts and dashboard
- PKR currency formatting

## Requirements
Node.js 18+ and MongoDB local or Atlas.

## Local setup
1. Extract the ZIP and open this folder in VS Code.
2. Run `npm install`.
3. Copy `.env.example` to `.env`.
4. Set `MONGO_URI` and create a long random `JWT_SECRET` (at least 32 characters).
5. Run `npm run dev`.
6. Open http://localhost:5173.

## Deploy
### MongoDB Atlas
Create a database and database user. Add the deployment platform's outbound network access according to your Atlas network access policy. Copy the Atlas connection string into Render's `MONGO_URI` environment variable.

### Backend on Render
- Create a Web Service from the GitHub repository.
- Build command: `npm install`
- Start command: `npm start`
- Add environment variables:
  - `NODE_ENV=production`
  - `MONGO_URI` = Atlas connection string
  - `JWT_SECRET` = long random secret (32+ characters)
  - `CLIENT_URL` = exact Vercel frontend origin, e.g. `https://your-app.vercel.app`
  - `PORT` is provided by Render automatically; it can be omitted.
- Deploy and check `https://your-api.onrender.com/api/health`.

### Frontend on Vercel
- Import the same GitHub repository as a Vite project.
- Framework preset: Vite
- Build command: `npm run build`
- Output directory: `dist`
- Add environment variable:
  - `VITE_API_URL` = backend origin only, e.g. `https://your-api.onrender.com`
- Deploy.
- Update Render `CLIENT_URL` to the exact Vercel origin and redeploy the backend.

## First live admin setup
1. Open the deployed Vercel URL.
2. If no Admin exists, the one-time Admin setup form appears.
3. Create the Admin account.
4. After an Admin exists, the public setup endpoint refuses any further Admin creation; the login screen appears.
5. Admin logs in and creates staff accounts from the Staff page.
6. Share staff credentials securely and ask staff to change their password out-of-band before use (a password-change screen is not included in this starter).

## Important security notes before public production use
- This is a learning/deployment starter, not a completed audited commercial system.
- Configure exact CORS origin(s); do not use wildcard origins with credentials.
- Use HTTPS in production.
- The first-admin bootstrap route is intended for an empty database. For a high-risk public deployment, restrict setup further (e.g. one-time deployment secret or temporarily disable the route after initial setup).
- Cookie authentication uses `SameSite=None; Secure` in production so Vercel and Render can communicate cross-site. Keep the API limited to your trusted frontend origin.
- Add CSRF protection, rate limiting, password reset/change, audit logs, backups and stronger staff permissions before handling sensitive business data.
- Staff and Admin currently share product and stock-management permissions; only Admin can manage staff accounts.
