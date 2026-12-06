# GraphQL Playground spec

## What it is

A public GraphQL API over a small game review database, plus a playground page to try it.
Anyone can open graphql.shyammakwana.com, click an example, run it, and read the schema docs
without signing up. It started as a student project: an Apollo server over games, authors and
reviews with a Monaco editor. This version keeps that domain and makes it a real, safe, live API
that also teaches GraphQL step by step.

## Data model (D1)

| Table | Columns |
|---|---|
| studios | id, name, country, founded |
| games | id, title, studio_id, genre, release_year, platforms (JSON array), summary |
| authors | id, name, handle, verified, joined_at |
| reviews | id, game_id, author_id, rating (1 to 10), content, created_at |
| usage_daily | day, kind, operation, count (anonymous counts, kept across resets) |

Seeded with 20 studios, 24 games, 10 authors and 64 reviews. Review text is short and original.

## API

Endpoint: `POST /api/graphql` (GET works for queries). graphql yoga on a Worker, Hono for routing.
Also `GET /api/schema.graphql` (SDL download) and `GET /api/meta` (counts for the page, not counted as usage).

Schema features, so every core GraphQL idea has something to try:
- Object types with relationships: Studio, Game, Author, Review
- Enums (`Platform`, `GameOrder`, `ReviewOrder`), input types, a custom `DateTime` scalar
- A union (`SearchResult = Game | Studio | Author`) behind `search(term)`
- Relay style cursor pagination: `reviewsConnection(first, after)`
- A deprecated field (`Game.platform`) shown in the docs
- `stats` and `usage(days)` with live, anonymous request counts by top level field

Queries: `games(filter, orderBy, limit, offset)`, `game`, `studios`, `studio`, `authors(verified)`, `author`,
`reviews(gameId, authorId, minRating, orderBy, limit, offset)`, `review`, `reviewsConnection`, `search`,
`genres`, `platforms`, `stats`, `usage`.

Mutations: `addReview`, `updateReview`, `deleteReview`, `addGame`, `addAuthor`.

Nested lookups are batched per request so one query makes a handful of D1 calls, not one per row.

## Safety on a public site

- Rate limits (Workers rate limiting binding, keyed by IP): 10 mutations and 90 requests per minute.
  Over the limit returns HTTP 429 with a GraphQL error and code `RATE_LIMITED`.
- Query depth limit 8 (introspection allowed up to 15), at most 20 aliases, 80 KB body, list `limit` capped at 50.
- Input validation with clear codes: `BAD_USER_INPUT`, `NOT_FOUND`, `CONFLICT`, `LIMIT_REACHED`, `QUERY_TOO_COMPLEX`.
- Table caps: at most 400 reviews, 60 games, 40 authors.
- Seed data is reset every night at 00:00 UTC by a cron trigger. The schema and page say when.
- Usage counts only store top level schema field names, never user text, so nothing offensive can show up.
- Unexpected errors are masked; no stack traces leak.

## Playground page

- Query editor (CodeMirror 6 + cm6 graphql): highlighting, autocomplete and lint from the live schema,
  Ctrl or Cmd + Enter to run, prettify, Ctrl or Cmd + click a field to open its docs.
- Live query shape: operation type, depth and field count as you type.
- Variables and headers editors (JSON).
- Results: JSON or table view, status, time and size, error list with codes.
- Schema map: the four types as a chain with live counts; click to open docs.
- Docs explorer: browse and search types and fields, arguments, defaults, enum values, union members, deprecations; SDL download.
- Examples arranged as a short course: basics, variables, aliases, fragments, directives, unions, pagination,
  introspection, live usage, mutations and error cases.
- History of the last 30 runs in localStorage; the current draft is kept between visits.
- Share link with the query, variables and headers compressed into the URL hash.
- Copy as curl, JavaScript or Python.
- Today's request count in the header.
- Light and dark themes; on phones, Query and Result tabs with Examples in a drawer.

## Out of scope

Subscriptions, file uploads, accounts.
