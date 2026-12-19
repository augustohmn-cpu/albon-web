# albon-web

Front end of **ALBON**, the production control system for shoe ateliers. Each atelier is a tenant
with its own database in the API. Used on office computers, on tablets in the factory and on phones.

React 19 · Vite 6 · TypeScript · Tailwind 4 · shadcn/ui on Base UI · TanStack Query · React Router 7.

The API is [albon-api](https://github.com/augustohmn-cpu/albon-api); its Swagger is at
`http://localhost:3000/api/docs`.

## Running locally

You need Node 22+ (we use 24) and the API running on port 3000.

```bash
npm install
cp .env.example .env
npm run dev               # http://localhost:5173
```

`VITE_API_URL` is the only variable. It must include `/api` at the end, and it is read at build time:
after changing it on a server, redeploy.

### First atelier

Ateliers are created by the platform admin (seeded by the API) while the admin app does not exist:

```bash
TOKEN=$(curl -s -H 'Content-Type: application/json' \
  -d '{"email":"admin@albon.local","password":"Admin1234!"}' \
  http://localhost:3000/api/auth/admin/token | node -pe 'JSON.parse(require("fs").readFileSync(0)).accessToken')

curl -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN" \
  -d '{"name":"Labella Atelier","slug":"labella"}' http://localhost:3000/api/tenants
```

Then sign in with atelier `labella`, `admin@labella.local` / `Admin1234!`. That admin registers the
other users in **Ajustes → Usuários**.

| Command           | What it does                    |
| ----------------- | ------------------------------- |
| `npm run dev`     | Development server              |
| `npm run build`   | Type check and production build |
| `npm run lint`    | ESLint                          |
| `npm run preview` | Serves the production build     |

There are no automated tests here yet.

## Code structure

| Path                  | Responsibility                                                          |
| --------------------- | ----------------------------------------------------------------------- |
| `src/App.tsx`         | All the routes and the roles each one accepts                           |
| `src/pages`           | One file per screen                                                     |
| `src/components`      | Shared components                                                       |
| `src/components/ui`   | shadcn/ui base components                                               |
| `src/auth`            | Session, login, `RequireAuth`                                           |
| `src/lib/api.ts`      | The only place that calls the API: token, tenant header, errors         |
| `src/lib/types.ts`    | API types, roles (`hasRole`) and the Portuguese labels of statuses      |
| `src/index.css`       | Theme colors, light and dark                                            |

### Where things happen

- **Production** is done on the shipment screen: "Enviar para produção" puts every lot on the line,
  and each lot has Concluir / Incompleto / Desfazer. There is no barcode scanning.
- **Loads** list the shipments with done lots that are not in a truck yet; pick single lots or
  "Todos os lotes" of a shipment.

### Rules to know before changing something

- **Every request carries the atelier.** The login screen asks for the atelier slug; `api.ts` sends it
  as the `X-Tenant` header and keeps it for the next login. Tokens last 1 hour, then the app goes back
  to the login screen.
- **`ADMIN` may do everything in its atelier**, like the API's `RolesGuard`. Check roles with
  `hasRole(user, [...])`, never with `roles.includes(user.role)`.
- **API types are written by hand** in `src/lib/types.ts`. When a response changes in the API, update
  them too.
- **The API is the source of truth.** Hiding a button or a route by role is only for the user's
  convenience. The shipment code rule in `src/lib/shipmentCode.ts` is a copy of the API's, for instant
  feedback; change both together.
- **Base UI, not Radix.** Many shadcn/ui examples online use Radix props such as `asChild`, which do
  not exist here.
- **Use the theme colors** (`bg-card`, `text-muted-foreground`, `bg-brand`) and check both themes.
- **Check small screens.** Much of the daily use is on tablets and phones.

### Waiting for API routes

| Missing in the API                         | What the front does meanwhile                                            |
| ------------------------------------------ | ------------------------------------------------------------------------ |
| List, edit and deactivate users            | Users page only registers new users                                      |
| Done lots waiting for a load               | The load screen reads each shipment in production to find its done lots |

### Photo of the sheet

"Ler da foto" (`SheetPhotoReader`) shrinks the image in the browser and sends it to the API, which
calls Claude to fill the new shipment form. No AI key ever goes into this repository.

## Conventions

Code, comments, routes and commits in English. Portuguese only in what the user reads. Commits follow
`feat: ...`, `fix: ...`, `chore: ...`.
