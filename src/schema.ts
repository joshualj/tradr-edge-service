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

    # The TechnicalIndicators DTO from the backend
    indicators: TechnicalIndicatorsResult

    signalScore: Int # e.g., +3, -2
    probability: Float # New field from backend
    scoreInterpretation: String # e.g., "Buy", "Strong Sell"

    historicalPrices: [HistoricalPrice]
  }

  # *** NEW TYPE: HistoricalPrice ***
  # Defines the structure of each historical price point from the backend
  type HistoricalPrice {
    date: String!
    close: Float!
  }

  # *** NEW TYPE: TechnicalIndicatorsResult ***
  # Defines the structure of the nested TechnicalIndicators DTO from Java
  type TechnicalIndicatorsResult {
    # Indicator Values
    sma50: Float
    ema20: Float # BigDecimal mapped to Float
    rsi: Float
    macdLine: Float
    macdSignal: Float
    macdHistogram: Float
    bbMiddle: Float
    bbUpper: Float
    bbLower: Float
    percentageChangeFromMean: Float
    atr: Float

    # Signals derived from indicators
    rsiSignal: String
    macdSignalInterpretation: String
    bollingerBandSignal: String

    latestVolume: Float
    volume20DayAvg: [Float] # List<BigDecimal> mapped to [Float]
    marketCap: Float
    volatility: Float
    sentiment: Float
    probability: Float
    latestClosePrice: Float
    latestNetIncome: Float # BigDecimal mapped to Float
    peRatioTtm: Float
    sharesOutstanding: Float
    sp500PeProxy: Float
  }

  type Query {
    analyzeStock(ticker: String!, duration: Int!, unit: String!): StockAnalysisResult!
  }
`;