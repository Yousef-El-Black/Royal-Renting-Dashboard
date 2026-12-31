# Royal Rent dashboard

The dashboard of the Royal Rent app: bookings, calendar, apartments, cars,
guests, payments, reports, everything the app shows, and the team.
React, TypeScript and Tailwind CSS, in Arabic and English, on desktop and phone.
It works with the [Royal Renting server](https://github.com/Yousef-El-Black/Royal-Renting-Server).

## Run it

Needs Node.js 22 or later, and the server running.

```sh
npm install
cp .env.example .env   # set VITE_API_URL to the server's address
npm run dev            # http://localhost:5173
```

The first account comes from the server: run
`npm run create-admin -- you@example.com "Your name"` there, then open
the link it prints. Everyone else is invited
from "Team and permissions".

Signing in asks for a code sent by email. Until the server has an SMTP account,
the code shows in the server's log (not in production).

| Command           | What it does                              |
| ----------------- | ----------------------------------------- |
| `npm run dev`     | Runs the dashboard and reloads on changes |
| `npm run build`   | Checks the types and builds into `dist`   |
| `npm run lint`    | Looks for mistakes                        |
| `npm run preview` | Opens the build                           |

## Deploy it

1. Set `VITE_API_URL` to the live server, such as `https://api.example.com/api`,
   before building. It becomes part of the build. Without it, signing in
   says that it is missing.
2. Build with `npm run build` and publish `dist`. Vercel does both by itself.
   On Hostinger and other Apache hosts, `public/.htaccess` sends every address
   that isn't a file to `index.html`. Elsewhere, set that up on the host.
3. On the server, set `STAFF_PASSWORD_URL` to
   `https://<dashboard address>/set-password`, so that invitation links open here.
4. Open `https://<server address>/api/health`. It says `connected` when the
   server reaches its database.

## Where things are

| Folder           | What is in it                                                |
| ---------------- | ------------------------------------------------------------ |
| `src/pages`      | One file for each page, in folders like the menu             |
| `src/layout`     | The menu, the page header and the phone's tab bar            |
| `src/components` | Shared parts: buttons, fields, tables, dialogs               |
| `src/lib`        | The server's address and types, sign-in, languages and dates |
| `src/index.css`  | Colours, sizes and fonts from the Figma design               |

- Texts are written where they show, as `t("English", "العربية")`.
- `useGet` reads from the server. `useSave` changes something, then reads what
  is on the screen again.
- `src/layout/navigation.ts` lists the pages and the permission each one needs.
  The server checks permissions too.
