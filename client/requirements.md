## Packages
(none needed)

## Notes
App uses existing shadcn/ui components under client/src/components/ui
All money inputs are in dollars in the UI and converted to integer cents for API (amountCents)
All fetches must include credentials: "include"
Routes MUST use api.*.path from @shared/routes and buildUrl for :id params
Add data-testid to interactive elements and key text displays
