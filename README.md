# GraphQL Playground

A live GraphQL API over games, studios, authors and reviews, with a playground to try it in the browser.

**Live:** https://graphql.shyammakwana.com

This started as a student project where I learned GraphQL with an Apollo server and a Monaco editor. Now it is a public API anyone can query, plus a playground with the tools I always wanted while learning.

## What you can do

* Write queries with syntax highlighting, autocomplete and error hints from the live schema
* Pass variables and headers, then see the response with status, time and size
* Switch the response to a table when it is a list
* Browse and search the schema docs, or click a type on the schema map
* Learn step by step with examples: variables, aliases, fragments, directives, unions, cursor pagination and introspection
* Add, update and delete reviews with real mutations
* Keep a history of your runs (saved only in your browser)
* Share a query with a link, or copy it as curl, JavaScript or Python
* See how much the API is used today, straight from the `usage` query

## Keeping a public API safe

* Mutations are limited to 10 a minute and all requests to 90 a minute per visitor
* Queries can nest 8 levels deep and use 20 aliases at most, and lists return 50 items at most
* Inputs are validated and each table has a size cap
* The sample data resets every night at 00:00 UTC with a cron trigger

## How it is built

* Cloudflare Workers with Hono and graphql yoga
* Cloudflare D1 (SQLite) for the data
* React and Vite for the page, CodeMirror 6 with cm6 graphql for the editors

## Run it locally

```bash
npm install
npm run db:migrate
npm run dev
```

Then open http://localhost:5173. With the dev server running, `npm test` runs the API tests.

The full plan is in [docs/spec.md](docs/spec.md).
