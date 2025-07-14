// src/schema.ts

import { gql } from 'graphql-tag'; // For tagging template literals as GraphQL schema

// Define your GraphQL schema using GraphQL Schema Definition Language (SDL)
export const typeDefs = gql`
  # Define the structure of a StockAnalysisResult
  type StockAnalysisResult {
    message: String!
    receivedTicker: String
    receivedDurationValue: Int
    receivedDurationUnit: String
    isStatisticallySignificant: Boolean
    pValue: Float
    error: String # Good to have for backend-specific error messages
  }

  type Query {
    analyzeStock(ticker: String!, duration: Int!, unit: String!): StockAnalysisResult!
  }
`;