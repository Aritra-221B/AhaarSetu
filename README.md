# AhaarSetu

**AhaarSetu: Digital Farm Management & Medicine Passport**

AhaarSetu is a comprehensive farm management platform aimed at ensuring livestock products are safe, residue-free, and traceable. It leverages an innovative QR-based digital medicine passport and real-time monitoring to bridge the gap between safe agricultural practices and consumer trust.

## 🚀 Features

- **Digital Medicine Passport:** Every animal gets a QR code that opens a public page with its treatments and whether its meat, milk or eggs are safe today. Buyers can download it as a PDF. It never shows phone numbers, costs or notes.
- **Scan QR:** Open a passport with the camera or by typing the 12-character code.
- **Farmer dashboard:** Animals, treatments, withdrawal reminders, farm profile and messages to a vet.
- **Veterinarian dashboard:** Connected farmers and their animals, treatment records and replies to farmers' messages.
- **Authority dashboard:** All farms, inspections and medicine usage charts.
- **MRL Checker:** Check whether the withdrawal period after a medicine has passed, without an account.
- **Training Hub and Incentives:** Courses and information on safe farming practices.

## 🛠️ Tech Stack

- **Framework:** [Next.js 15](https://nextjs.org/) (App Router, Turbopack)
- **Library:** [React 19](https://react.dev/)
- **Styling:** [Tailwind CSS](https://tailwindcss.com/)
- **Language:** [TypeScript](https://www.typescriptlang.org/)
- **Animations:** [Framer Motion](https://www.framer.com/motion/), Lottie React
- **Icons:** Lucide React, Heroicons, React Icons
- **Data Visualization:** Recharts
- **PDF Generation:** jsPDF, html2canvas
- **Backend:** Next.js Route Handlers and Server Actions
- **Database:** PostgreSQL with [Prisma](https://www.prisma.io/)
- **Auth:** [Auth.js](https://authjs.dev/) (credentials, JWT sessions, role-based access)

## ⚙️ Getting Started

Requirements: Node.js 20.12+. PostgreSQL 16 comes with the development dependencies; Docker or [Neon](https://neon.tech) also work.

1. Install dependencies (this also generates the Prisma client):

   ```bash
   npm install
   ```

2. Start a local database and leave it running in its own terminal (data is kept in `.local-db/`):

   ```bash
   npm run db:local
   ```

   Or use a Neon connection string, or Docker:

   ```bash
   docker run -d --name ahaarsetu-pg -p 127.0.0.1:5432:5432 \
     -e POSTGRES_USER=ahaar -e POSTGRES_PASSWORD=ahaar -e POSTGRES_DB=ahaarsetu postgres:16
   ```

3. Configure the environment and apply migrations:

   ```bash
   cp .env.example .env        # then set AUTH_SECRET (npx auth secret)
   npm run db:migrate
   ```

4. Optionally add demo accounts and records. This works only on a local database; running it again resets them:

   ```bash
   npm run db:seed-demo
   ```

   | Role | Mobile number | Password |
   | --- | --- | --- |
   | Farmer | 9000000001 | `demo-password` |
   | Veterinarian | 9000000002 | `demo-password` |
   | Authority | 9000000003 | `demo-password` |

5. Run the development server and open [http://localhost:3000](http://localhost:3000):

   ```bash
   npm run dev
   ```

### Accounts and roles

- Farmers and veterinarians sign up at `/startup` with a mobile number and password, and confirm the number with an SMS code.
- Forgotten passwords are reset with an SMS code. A reset signs the user out on every device.
- Authority accounts cannot self-register. Create or reset one with:

  ```bash
  AUTHORITY_NAME="District Officer" AUTHORITY_PHONE=9876543210 AUTHORITY_PASSWORD='choose-a-strong-one' \
    npm run create-authority
  ```

- Farmers connect a vet by mobile number under Farm Profile. The vet can then see that farmer's animals and record treatments.
- Veterinarian registrations are not checked against any licence register.
- `/dashboard` requires a session and shows the dashboard for the signed-in user's role.
- After 5 failed logins for a number from one IP address, that address must wait 15 minutes. Other devices can still log in.

### Product safety

Safety is worked out from the recorded treatments and the withdrawal periods in `data/withdrawal_rules.ts`. If the
medicine label gives a longer period, the longer one applies. A medicine with no known period is shown as a warning,
never as safe. Treatments cannot be edited or deleted, only voided with a reason by the person who recorded them.

**Check the withdrawal periods against an official source before relying on them.** They are guidance, not a residue test.

### SMS codes (Twilio Verify)

1. In the [Twilio console](https://console.twilio.com), create a Verify service with the SMS channel and 6-digit codes.
2. Set `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` and `TWILIO_VERIFY_SERVICE_SID` (starts with `VA`).

Without these variables, `npm run dev` sends no SMS and accepts the code `000000`. Production builds never accept that
code; sign-up and password reset show an error until Twilio is configured.

### Deploying (Vercel + Neon)

Set `DATABASE_URL` (Neon pooled URL), `DIRECT_URL` (Neon direct URL), `AUTH_SECRET` and the three `TWILIO_*` variables
in the Vercel project. Set `NEXT_PUBLIC_APP_URL` to the public address of the site: printed QR codes point to it.
The `vercel-build` script runs `prisma migrate deploy` before `next build`.

Rate limits use the client IP from `X-Forwarded-For`, which Vercel sets itself. On another host, make sure the proxy
overwrites that header instead of passing through the client's value.

### Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / server |
| `npm test` | Tests (needs the local database) |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript checks |
| `npm run db:local` | Local PostgreSQL on port 5432, no installation needed |
| `npm run db:seed-demo` | Create or reset the demo accounts (local database only) |
| `npm run db:migrate` | Create and apply a migration in development |
| `npm run db:deploy` | Apply migrations in production |
| `npm run create-authority` | Create or reset an authority account |

## 📁 Project Structure

- `app/`: Next.js App Router pages and layouts.
- `components/`: Reusable React components organized by feature (Home, Dashboard, Passport, MRLChecker, TrainingHub, Startup, Incentives).
- `constant/`: Application constants and static data (e.g., Navigation Links).
- `public/`: Static assets like images and icons.
- `data/`: Withdrawal periods by medicine and species.
- `lib/`: Shared helpers (Prisma client, dashboard queries, safety rules, dates, roles, validation schemas).
- `scripts/`: Local database, demo data and authority accounts.
- `tests/`: Vitest tests.
- `prisma/`: Database schema and migrations.
- `auth.ts`, `middleware.ts`: Authentication and route protection.
