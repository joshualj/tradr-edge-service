// tradr-edge-service/src/resolver.ts

import axios from 'axios';
import { GraphQLError } from 'graphql';

const SPRING_BOOT_BACKEND_BASE_URL = process.env.SPRING_BOOT_BACKEND_URL || 'http://localhost:8080/api/stock';

// Defining a new interface for HistoricalPrice to match the Java DTO
interface HistoricalPrice {
  date: string; // LocalDate in Java is serialized as a String
  close: number;
}

// --- NEW INTERFACE: TechnicalIndicators ---
interface TechnicalIndicators {
  // Indicator Values
  sma50: number | null;
  ema20: number | null; // BigDecimal
  rsi: number | null;
  macdLine: number | null;
  macdSignal: number | null;
  macdHistogram: number | null;
  bbMiddle: number | null;
  bbUpper: number | null;
  bbLower: number | null;
  percentageChangeFromMean: number | null;
  atr: number | null;

  // Signals derived from indicators
  rsiSignal: string | null;
  macdSignalInterpretation: string | null; // Note the rename from Java
  bollingerBandSignal: string | null;

  latestVolume: number | null;
  volume20DayAvg: (number | null)[] | null; // List<BigDecimal>
  marketCap: number | null;
  volatility: number | null;
  sentiment: number | null;
  probability: number | null;
  latestClosePrice: number | null;
  latestNetIncome: number | null; // BigDecimal
  peRatioTtm: number | null;
  sharesOutstanding: number | null;
  sp500PeProxy: number | null;
}

// Defining an interface for the expected JSON response from your Spring Boot backend
interface BackendAnalysisResponse {
  message: string;
  receivedTicker: string;
  receivedDurationValue: number;
  receivedDurationUnit: string;
  isStatisticallySignificant: boolean | null;
  pValue: number | null;
  error: string | null;

  // --- UPDATED FIELDS ---
  latestPrice: number | null;
  indicators: TechnicalIndicators | null; // <-- Now an object, not a flat list of indicator fields
  signalScore: number | null;
  probability: number | null; // New field
  scoreInterpretation: string | null;
  historicalPrices: HistoricalPrice[] | null;
}

export const resolvers = {
  Query: {
    analyzeStock: async (
      parent: any,
      args: { ticker: string; duration: number; unit: string },
      context: any,
      info: any
    ) => {
      const { ticker, duration, unit } = args;

      // ... (Logging remains the same)

      try {
        const backendEndpoint = `${SPRING_BOOT_BACKEND_BASE_URL}/analyze`;

        const backendResponse = await axios.get<BackendAnalysisResponse>(backendEndpoint, {
          params: {
            ticker: ticker,
            duration: duration,
            unit: unit,
          },
        });

        // Destructure all fields directly from backendResponse.data
        const {
          message,
          receivedTicker,
          receivedDurationValue,
          receivedDurationUnit,
          isStatisticallySignificant,
          pValue,
          error,
          latestPrice,
          indicators, // <-- Destructure the new nested object
          signalScore,
          probability, // New field
          scoreInterpretation,
          historicalPrices
        } = backendResponse.data;

        // Return the data formatted according to the StockAnalysisResult GraphQL type
        return {
          message,
          receivedTicker,
          receivedDurationValue,
          receivedDurationUnit,
          isStatisticallySignificant,
          pValue,
          error,
          latestPrice,
          indicators, // <-- Pass the nested object directly
          signalScore,
          probability,
          scoreInterpretation,
          historicalPrices
        };

      } catch (error: any) {
        console.error(`[GraphQL Resolver] Error calling Spring Boot backend for ${ticker}:`, error.message);
        // ... (Error handling logic remains the same, but must return the new structure)

        const errorReturnBase = {
            receivedTicker: ticker,
            receivedDurationValue: duration,
            receivedDurationUnit: unit,
            isStatisticallySignificant: null,
            pValue: null,
            latestPrice: null,
            indicators: null, // Set the nested field to null
            signalScore: null,
            probability: null, // Set new field to null
            scoreInterpretation: null,
            historicalPrices: null
        };

        if (axios.isAxiosError(error) && error.response) {
            const backendErrorData = error.response.data as BackendAnalysisResponse;
            const errorMessage = backendErrorData?.message || error.message;

            return {
                ...errorReturnBase,
                message: `Backend processing error: ${errorMessage}`,
                error: errorMessage,
            };
        } else if (axios.isAxiosError(error) && error.request) {
            return {
                ...errorReturnBase,
                message: 'Backend service is unreachable or did not respond.',
                error: 'Service Unavailable',
            };
        } else {
            return {
                ...errorReturnBase,
                message: `Internal edge service error: ${error.message}`,
                error: 'Internal Server Error',
            };
        }
      }
    },
  },
};