// tradr-edge-service/src/resolver.ts

import axios from 'axios';
import { GraphQLError } from 'graphql';

const SPRING_BOOT_BACKEND_BASE_URL = process.env.SPRING_BOOT_BACKEND_URL || 'http://localhost:8080/api/stock';


// Defining a new interface for HistoricalPrice to match the Java DTO
interface HistoricalPrice {
  date: string; // LocalDate in Java is serialized as a String
  close: number;
}

// Defining an interface for the expected JSON response from your Spring Boot backend
// This should now match the StockAnalysisResponse.java class
interface BackendAnalysisResponse {
  message: string;
  receivedTicker: string;
  receivedDurationValue: number;
  receivedDurationUnit: string;
  isStatisticallySignificant: boolean | null; // Use null for optional boolean
  pValue: number | null; // Use null for optional number
  error: string | null; // Use null for optional string

  // --- NEW FIELDS FOR TECHNICAL INDICATORS AND SCORING (matching Java BackendAnalysisResponse) ---
  latestPrice: number | null;
  indicatorValues: { [key: string]: number } | null; // Map<String, Double> in Java
  rsiSignal: string | null;
  macdSignal: string | null;
  bollingerBandSignal: string | null;
  signalScore: number | null;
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

      // --- ENHANCED LOGGING START ---
      try {
        console.log(`[GraphQL Resolver] Received request for:`);
        console.log(`  Ticker: '${ticker}' (Type: ${typeof ticker})`);
        console.log(`  Duration: ${duration} (Type: ${typeof duration})`);
        console.log(`  Unit: '${unit}' (Type: ${typeof unit})`);
        console.log(`[GraphQL Resolver] Attempting to call Spring Boot backend at: ${SPRING_BOOT_BACKEND_BASE_URL}/analyze`);
      } catch (logError) {
        console.error(`[GraphQL Resolver] Error during pre-Axios logging:`, logError);
      }
      // --- ENHANCED LOGGING END ---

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
          indicatorValues,
          rsiSignal,
          macdSignal,
          bollingerBandSignal,
          signalScore,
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
          error, // Pass backend error if present
          latestPrice,
          indicatorValues,
          rsiSignal,
          macdSignal,
          bollingerBandSignal,
          signalScore,
          scoreInterpretation,
          historicalPrices
        };

      } catch (error: any) {
        console.error(`[GraphQL Resolver] Error calling Spring Boot backend for ${ticker}:`, error.message);
        // Log the full backend error response for debugging if available
        if (error.response?.data) {
          console.error('[GraphQL Resolver] Backend Error Response Data:', error.response.data);
        }

        if (axios.isAxiosError(error) && error.response) {
            // Attempt to parse the backend's error response as BackendAnalysisResponse
            const backendErrorData = error.response.data as BackendAnalysisResponse;
            // Use backend's message if available, otherwise fallback to generic error
            const errorMessage = backendErrorData?.message || error.message;

            // Return a StockAnalysisResult with the error message and other fields as null/default
            // This ensures the GraphQL response structure is consistent even on error
            return {
                message: `Backend processing error: ${errorMessage}`,
                receivedTicker: ticker, // Still return the ticker for context
                receivedDurationValue: duration,
                receivedDurationUnit: unit,
                isStatisticallySignificant: null,
                pValue: null,
                error: errorMessage, // Set the error field
                latestPrice: null,
                indicatorValues: null,
                rsiSignal: null,
                macdSignal: null,
                bollingerBandSignal: null,
                signalScore: null,
                scoreInterpretation: null,
                historicalPrices: null
            };
        } else if (axios.isAxiosError(error) && error.request) {
            // Backend service is unreachable or did not respond
            return {
                message: 'Backend service is unreachable or did not respond.',
                receivedTicker: ticker,
                receivedDurationValue: duration,
                receivedDurationUnit: unit,
                isStatisticallySignificant: null,
                pValue: null,
                error: 'Service Unavailable',
                latestPrice: null,
                indicatorValues: null,
                rsiSignal: null,
                macdSignal: null,
                bollingerBandSignal: null,
                signalScore: null,
                scoreInterpretation: null,
                historicalPrices: null
            };
        } else {
            // Any other unexpected error in the edge service itself
            return {
                message: `Internal edge service error: ${error.message}`,
                receivedTicker: ticker,
                receivedDurationValue: duration,
                receivedDurationUnit: unit,
                isStatisticallySignificant: null,
                pValue: null,
                error: 'Internal Server Error',
                latestPrice: null,
                indicatorValues: null,
                rsiSignal: null,
                macdSignal: null,
                bollingerBandSignal: null,
                signalScore: null,
                scoreInterpretation: null,
                historicalPrices: null
            };
        }
      }
    },
  },
};