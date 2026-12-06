export type Example = { id: string; title: string; note: string; query: string; variables?: string };
export type Lesson = { title: string; examples: Example[] };

const vars = (o: object) => JSON.stringify(o, null, 2);

export const LESSONS: Lesson[] = [
  {
    title: 'Start here',
    examples: [
      { id: 'games', title: 'List games', note: 'Ask for exactly the fields you want, nothing more.', query: `query ListGames {
  games(limit: 5) {
    title
    genre
    releaseYear
  }
}` },
      { id: 'nested', title: 'Follow relationships', note: 'One request walks from a game to its studio, reviews and their authors.', query: `query GameWithReviews {
  game(id: "3") {
    title
    studio {
      name
      country
    }
    averageRating
    reviews(limit: 3, orderBy: HIGHEST) {
      rating
      content
      author {
        name
        verified
      }
    }
  }
}` },
      { id: 'filter', title: 'Filter and sort', note: 'Arguments narrow a list. Enums like `PC` and `TOP_RATED` autocomplete.', query: `query TopOnPC {
  games(filter: { platform: PC, releasedAfter: 2017 }, orderBy: TOP_RATED, limit: 5) {
    title
    releaseYear
    averageRating
    reviewCount
  }
}` },
    ],
  },
  {
    title: 'Reusable queries',
    examples: [
      { id: 'variables', title: 'Variables', note: 'Keep the query fixed and pass values in the Variables tab.', query: `query GameById($id: ID!) {
  game(id: $id) {
    title
    summary
    platforms
  }
}`, variables: vars({ id: '10' }) },
      { id: 'aliases', title: 'Aliases', note: 'Ask for the same field twice under different names.', query: `query CompareGames {
  zelda: game(id: "1") {
    title
    averageRating
  }
  eldenRing: game(id: "3") {
    title
    averageRating
  }
}` },
      { id: 'fragments', title: 'Fragments', note: 'Name a set of fields once and reuse it.', query: `query Fragments {
  first: review(id: "1") {
    ...ReviewCard
  }
  latest: reviews(limit: 2) {
    ...ReviewCard
  }
}

fragment ReviewCard on Review {
  rating
  content
  author {
    handle
  }
}` },
      { id: 'directives', title: 'Directives', note: 'Turn parts of a query on or off with `@include` and `@skip`.', query: `query Studio($withGames: Boolean!) {
  studio(id: "1") {
    name
    founded
    games @include(if: $withGames) {
      title
    }
  }
}`, variables: vars({ withGames: true }) },
    ],
  },
  {
    title: 'Beyond lists',
    examples: [
      { id: 'search', title: 'Search across types', note: 'The `search` field returns a union, so ask for fields per type.', query: `query Search($term: String!) {
  search(term: $term) {
    __typename
    ... on Game {
      title
      releaseYear
    }
    ... on Studio {
      name
      country
    }
    ... on Author {
      name
      handle
    }
  }
}`, variables: vars({ term: 'ma' }) },
      { id: 'pagination', title: 'Cursor pagination', note: 'Run it, then pass `endCursor` as `after` to get the next page.', query: `query ReviewPage($after: String) {
  reviewsConnection(first: 5, after: $after) {
    totalCount
    pageInfo {
      hasNextPage
      endCursor
    }
    edges {
      node {
        rating
        game {
          title
        }
      }
    }
  }
}`, variables: vars({ after: null }) },
      { id: 'introspection', title: 'Ask the schema', note: 'GraphQL APIs describe themselves. This is how the docs panel works.', query: `query DescribeGame {
  __type(name: "Game") {
    description
    fields {
      name
      type {
        kind
        name
        ofType {
          name
        }
      }
    }
  }
}` },
      { id: 'usage', title: 'Live API usage', note: 'Anonymous request counts for this API over the last week.', query: `query Usage {
  stats {
    games
    reviews
    averageRating
    nextResetAt
  }
  usage(days: 7) {
    day
    queries
    mutations
    topFields {
      field
      count
    }
  }
}` },
    ],
  },
  {
    title: 'Change data',
    examples: [
      { id: 'add-review', title: 'Add a review', note: 'Mutations write data. Everything resets at 00:00 UTC.', query: `mutation AddReview($input: AddReviewInput!) {
  addReview(input: $input) {
    id
    rating
    content
    game {
      title
      averageRating
      reviewCount
    }
  }
}`, variables: vars({ input: { gameId: '6', authorId: '4', rating: 9, content: 'Tried it in the playground. Still great.' } }) },
      { id: 'update-review', title: 'Update a review', note: 'Change only the fields you pass.', query: `mutation UpdateReview($id: ID!) {
  updateReview(id: $id, input: { rating: 8 }) {
    id
    rating
    content
  }
}`, variables: vars({ id: '5' }) },
      { id: 'add-author', title: 'Add an author', note: 'Handles must be unique, so pick your own.', query: `mutation AddAuthor($input: AddAuthorInput!) {
  addAuthor(input: $input) {
    id
    name
    handle
    joinedAt
  }
}`, variables: vars({ input: { name: 'Your Name', handle: 'your_handle' } }) },
      { id: 'delete-review', title: 'Delete a review', note: 'Returns the id that was removed.', query: `mutation DeleteReview($id: ID!) {
  deleteReview(id: $id)
}`, variables: vars({ id: '2' }) },
    ],
  },
  {
    title: 'When things go wrong',
    examples: [
      { id: 'error-field', title: 'Unknown field', note: 'Validation catches mistakes before anything runs.', query: `query Typo {
  games(limit: 2) {
    title
    rating
  }
}` },
      { id: 'error-input', title: 'Bad input', note: 'Errors carry a code you can handle in your app.', query: `mutation BadReview {
  addReview(input: { gameId: "999", authorId: "1", rating: 11, content: "Too good" }) {
    id
  }
}` },
      { id: 'error-depth', title: 'Query too deep', note: 'Nesting is capped at 8 levels to keep the API fast for everyone.', query: `query TooDeep {
  game(id: "1") {
    reviews {
      author {
        reviews {
          game {
            reviews {
              author {
                reviews {
                  game {
                    title
                  }
                }
              }
            }
          }
        }
      }
    }
  }
}` },
    ],
  },
];

export const ALL_EXAMPLES = LESSONS.flatMap((l) => l.examples);
export const DEFAULT_EXAMPLE = ALL_EXAMPLES.find((e) => e.id === 'nested')!;
