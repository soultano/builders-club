# How we work

**Everything lives in this repository: https://github.com/soultano/builders-club**

It is the single source of truth. There are no other copies or forks.

## Rules

1. **Every change is a commit in this repo.** That covers code, docs, config and migrations. Nothing changes on the site unless it is committed here first.
2. **`main` is always deployable.** Production is built from `main`.
3. **Pull before you start, push when you finish.**
   ```bash
   git pull --rebase origin main
   # ...work...
   npm run lint && npm run typecheck && npm test
   git add -A && git commit -m "what and why"
   git push origin main
   ```
4. **Larger or risky changes go on a branch and a pull request.** The other founder reviews the PR, then it is merged into `main`:
   ```bash
   git switch -c feature/short-name
   git push -u origin feature/short-name
   gh pr create --fill
   ```
5. **Write clear commit messages.** Say what changed and why. Write in English or Russian.
6. **Never commit secrets.** `.env*` is gitignored. Real keys live only in Vercel environment variables.
7. **Database changes go through Prisma migrations** (`npm run db:migrate`). Commit the migration folder. The production build applies it automatically.

## Deploying

The Vercel project (team `kebl`) is not connected to GitHub, so a push does not deploy by itself. Here is why:

- the team is on the Hobby plan;
- Hobby only builds commits authored by the team owner.

After a change is merged into `main`, run `npm run deploy` (see `scripts/deploy-prod.sh`). It deploys the current working tree to production. Before you run it, make sure your local `main` is up to date:

```bash
git pull origin main
npm run deploy
```

Moving to Vercel Pro would let us reconnect `soultano/builders-club` and turn on automatic deploys on push.

Production: https://claudebro.uz (fallback: https://builders-club-lime.vercel.app)
