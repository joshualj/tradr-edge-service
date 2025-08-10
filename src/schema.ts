// tradr-edge-service/src/schema.ts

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

    # --- NEW FIELDS FOR TECHNICAL INDICATORS AND SCORING ---
    latestPrice: Float # Current price
    # Representing the Map<String, Double> from Java.
    # We define an explicit object type for the known indicator keys.
    indicatorValues: IndicatorValues 

    rsiSignal: String # e.g., "Oversold", "Neutral", "Overbought"
    macdSignal: String # e.g., "Bullish Crossover", "Bearish Trend"
    bollingerBandSignal: String # e.g., "Upper Band Breakout", "Within Bands"
    signalScore: Int # e.g., +30, -15
    scoreInterpretation: String # e.g., "Strong Buy", "Sell"
    historicalPrices: [HistoricalPrice]
  }

  # *** NEW TYPE: HistoricalPrice ***
  # Defines the structure of each historical price point from the backend
  type HistoricalPrice {
    date: String!
    close: Float!
  }

  # Define a type for indicator values, matching the Map<String, Double> from Java
  # This assumes a fixed set of keys for the indicatorValues map.
  type IndicatorValues {
    SMA50: Float
    RSI: Float
    MACD_Line: Float
    MACD_Signal: Float
    MACD_Histogram: Float
    BB_Middle: Float
    BB_Upper: Float
    BB_Lower: Float
    # Add other indicators here if your backend map can contain more keys
  }

  type Query {
    analyzeStock(ticker: String!, duration: Int!, unit: String!): StockAnalysisResult!
  }
`;