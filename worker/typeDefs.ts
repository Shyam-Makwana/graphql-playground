export const typeDefs = /* GraphQL */ `
"""
A date and time in ISO 8601 format, in UTC. Example: 2025-03-01T10:00:00.000Z
"""
scalar DateTime

"Where a game can be played."
enum Platform {
  SWITCH
  PS5
  XBOX
  PC
  MOBILE
}

"How to sort a list of games."
enum GameOrder {
  TITLE
  NEWEST
  OLDEST
  TOP_RATED
  MOST_REVIEWED
}

"How to sort a list of reviews."
enum ReviewOrder {
  NEWEST
  OLDEST
  HIGHEST
  LOWEST
}

"A company that makes games."
type Studio {
  id: ID!
  name: String!
  country: String!
  "Year the studio was founded."
  founded: Int!
  games: [Game!]!
  gameCount: Int!
}

"A video game with its reviews."
type Game {
  id: ID!
  title: String!
  "One sentence about the game."
  summary: String!
  genre: String!
  releaseYear: Int!
  platforms: [Platform!]!
  platform: [String!]! @deprecated(reason: "Use platforms, which returns a Platform enum.")
  studio: Studio!
  "Average review score from 1 to 10, or null with no reviews."
  averageRating: Float
  reviewCount: Int!
  reviews(limit: Int = 10, orderBy: ReviewOrder = NEWEST): [Review!]!
}

"Someone who writes reviews."
type Author {
  id: ID!
  name: String!
  handle: String!
  "Verified authors have a badge on their reviews."
  verified: Boolean!
  joinedAt: DateTime!
  reviewCount: Int!
  averageRating: Float
  reviews(limit: Int = 10, orderBy: ReviewOrder = NEWEST): [Review!]!
}

"One author's opinion of one game."
type Review {
  id: ID!
  "Score from 1 to 10."
  rating: Int!
  content: String!
  createdAt: DateTime!
  game: Game!
  author: Author!
}

"Anything the search field can find."
union SearchResult = Game | Studio | Author

type PageInfo {
  hasNextPage: Boolean!
  "Pass this as after to get the next page."
  endCursor: String
}

type ReviewEdge {
  cursor: String!
  node: Review!
}

"A page of reviews, newest first, for cursor based pagination."
type ReviewConnection {
  totalCount: Int!
  edges: [ReviewEdge!]!
  pageInfo: PageInfo!
}

type Stats {
  games: Int!
  studios: Int!
  authors: Int!
  reviews: Int!
  averageRating: Float
  "When the sample data is next restored. Changes you make are wiped then."
  nextResetAt: DateTime!
}

type FieldCount {
  field: String!
  count: Int!
}

"Anonymous counts of requests to this API for one UTC day."
type DailyUsage {
  day: String!
  queries: Int!
  mutations: Int!
  "Most used top level fields that day."
  topFields: [FieldCount!]!
}

input GameFilter {
  "Matches part of the title, ignoring case."
  search: String
  genre: String
  platform: Platform
  studioId: ID
  releasedAfter: Int
}

input AddReviewInput {
  gameId: ID!
  authorId: ID!
  "Score from 1 to 10."
  rating: Int!
  "Between 3 and 500 characters."
  content: String!
}

input UpdateReviewInput {
  rating: Int
  content: String
}

input AddGameInput {
  title: String!
  studioId: ID!
  genre: String!
  releaseYear: Int!
  platforms: [Platform!]!
  summary: String
}

input AddAuthorInput {
  name: String!
  "Letters, numbers and underscores, 2 to 20 characters. Must be unique."
  handle: String!
}

type Query {
  "Games, with optional filters and sorting. At most 50 per page."
  games(filter: GameFilter, orderBy: GameOrder = TITLE, limit: Int = 20, offset: Int = 0): [Game!]!
  game(id: ID!): Game
  studios: [Studio!]!
  studio(id: ID!): Studio
  authors(verified: Boolean): [Author!]!
  author(id: ID!): Author
  reviews(gameId: ID, authorId: ID, minRating: Int, orderBy: ReviewOrder = NEWEST, limit: Int = 20, offset: Int = 0): [Review!]!
  review(id: ID!): Review
  "Reviews with cursor pagination. Pass pageInfo.endCursor as after to continue."
  reviewsConnection(first: Int = 10, after: String, gameId: ID): ReviewConnection!
  "Search games, studios and authors by name."
  search(term: String!): [SearchResult!]!
  genres: [String!]!
  platforms: [Platform!]!
  stats: Stats!
  "Request counts for the last few days, newest first. At most 30 days."
  usage(days: Int = 7): [DailyUsage!]!
}

type Mutation {
  addReview(input: AddReviewInput!): Review!
  updateReview(id: ID!, input: UpdateReviewInput!): Review!
  "Returns the id of the deleted review."
  deleteReview(id: ID!): ID!
  addGame(input: AddGameInput!): Game!
  addAuthor(input: AddAuthorInput!): Author!
}
`;
