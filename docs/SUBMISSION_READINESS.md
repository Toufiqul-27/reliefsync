# Hackathon submission readiness

ReliefSync's judging message is SDG 17.17 partnership effectiveness: NGOs and transport partners contribute resources, local needs expose gaps, and a transparent planner explains coordination decisions.

Stable demo path: use the bundled fallback without registration, follow the README scenario, and reset the browser demo between runs. Do not depend on live Supabase or external weather/FFWC services during judging.

Evidence: 59 JavaScript tests pass locally, ESLint passes, the production build passes, and the allocation engine preserves resource categories and transport reservation rules.

## Version and access checks

- Use the full deployed Git SHA in the portal. Compare it with the production deployment after the last commit.
- Open https://reliefsync-taupe.vercel.app/ and https://reliefsync-taupe.vercel.app/docs/ while signed out. No credentials are required.
- Confirm the public video shows this build, labels simulated data and actions, and runs at most three minutes including credits.

## Manual release checklist

- Run `npm ci`, `npm test`, `npm run lint`, and `npm run build` on the submission machine.
- Run without `.env.local` and confirm the bundled fallback loads.
- Complete the Food optimization scenario and reset it.
- Check mobile navigation, map tile fallback, report printing and partnership request feedback.
- Confirm no raw datasets, `.venv`, secrets or large generated GIS artifacts are staged.
- Confirm the official portal is open and permits updating before uploading anything.
- Review AI disclosure and contributor attribution before committing.
