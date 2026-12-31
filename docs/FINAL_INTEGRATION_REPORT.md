# ReliefSync integration report

The preliminary build integrates the React workspace, Supabase demo reader, local distribution planner, pilot map and staff previews. [Run the walkthrough](../README.md).

## Verified on the application build

- The full recursive Node suite ran 59 tests. ESLint and the Vite production build passed.
- The hosted Overview loaded the Supabase demo and the two WorldPop 2020 district estimates.
- The synthetic food example covered 100 of 170 kits initially and projected coverage of 170 after planning.
- Searching সুনামগঞ্জ returned a mapped place. The pilot closure changed the route from 1.54 km to 1.61 km.
- Both public staff panels rendered with demo data. Their controls provide no server-side authorization.

## Scope

The test count excludes optional live and browser scripts. Full mobile interaction and print layout checks remain separate. The national index covers place search. The road graph covers a Sunamganj pilot. Environmental services and age-sex summaries are experimental. No field validation or verified flood warning is claimed.

See the [integration contract](FINAL_INTEGRATION_GUIDE.md) and [data inventory](DATA_UTILIZATION_REPORT.md).
