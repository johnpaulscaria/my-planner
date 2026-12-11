# Kairos Finance integration (v0.1)

## What is connected
- Kairos Home includes a separate Finance Centre powered by the existing InvestIQ Supabase project (`nkkgzlxgtrnlgqmnvmjj`).
- InvestIQ account authentication is intentionally separate from the Kairos planner account. Sign in with the existing InvestIQ/Understand Money account.
- Read-only portfolio summary reads `portfolios` / `holdings`; bank transaction summary reads `money_transactions`; bank balances read `money_bank_accounts`.
- Manual transactions, budgets, savings goals and bills are stored in dedicated tables: `money_manual_transactions`, `money_budgets`, `money_goals`, `money_bills`.
- Kairos Core can answer basic money/portfolio summary questions after Finance sign-in. It does not transmit financial records to an AI provider.
- The InvestIQ historical market scanner is called only when the user presses the scan button. It depends on the server-side Groww token already configured in that separate project.

## Security boundaries
- Browser contains only the Supabase publishable key; never put service-role keys or provider tokens in client code.
- Finance queries use the signed-in InvestIQ user's session. New finance tables have RLS enabled and policies constrain all operations to `auth.uid() = user_id`.
- Finance auth uses a separate localStorage auth key and does not share or overwrite Kairos planner sessions.
- Heaven journal, Scripture notes and private spiritual data are not queried by the finance module.
- SMS is not read directly by a desktop browser. The dashboard displays only records already synced to `money_transactions` by the user's existing Android/SMS workflow.

## Data migration notes
- Existing SMS transactions and holdings stay in their current InvestIQ tables.
- The previous Understand Money manual transactions/budgets/goals were stored in browser localStorage on the old app origin. Browsers do not allow Kairos to read another origin's localStorage, so those old local-only entries are not silently copied. Export/import support is a separate migration step.
- No existing rows were overwritten or deleted.

## Known limitations
- Market prices are not assumed live. Groww scanning can fail if its API token is missing/expired; the UI reports that status.
- Kairos Core remains a local rule-based assistant. It can summarize the signed-in finance snapshot but is not yet a general generative AI agent.
- Google's Gemini API has a free tier, but Google states that free-tier content may be used to improve its products. Financial data is therefore deliberately not sent to that tier without a separate explicit privacy decision.
- No automatic background SMS reading, bank API sync, trade execution, or financial actions are enabled.
