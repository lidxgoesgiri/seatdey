# Requirements live in versioned JSON in the repo, with no database

SeatDey only reads curated **Requirements**; nothing is written at runtime except the **Candidate's** own history, which stays in their browser. Keeping the dataset as JSON in the repo costs nothing, has no cold start, lets anyone audit every rule and its **Source** through git history, and lets the engine run client-side.

## Considered Options

- Supabase or Postgres: rejected, because it adds an account and a sleeping free tier, and SeatDey has no data to write.
- Scraping IBASS at request time: rejected, because the page has no API, can change without notice, and would make every **Check** depend on a third-party site staying up.
