// tradr-edge-service/src/resolvers.ts

import axios from 'axios';
import { GraphQLError } from 'graphql';

const SPRING_BOOT_BACKEND_BASE_URL = process.env.SPRING_BOOT_BACKEND_URL || 'http://localhost:8080/api/stock';

// Defining an interface for the expected JSON response from your Spring Boot backend
interface BackendAnalysisResponse {
  message: string;
  isStatisticallySignificant: boolean;
  pValue?: number; // Optional, as it might be null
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

      console.log(`[GraphQL Resolver] Calling Spring Boot backend for: ${ticker}, ${duration} ${unit}`);

      try {
        const backendEndpoint = `${SPRING_BOOT_BACKEND_BASE_URL}/analyze`;

        // --- Expect BackendAnalysisResponse object ---
        const backendResponse = await axios.get<BackendAnalysisResponse>(backendEndpoint, {
          params: {
            ticker: ticker,
            duration: duration,
            unit: unit,
          },
        });

        // --- Destructure all fields directly from backendResponse.data ---
        const { message, isStatisticallySignificant, pValue } = backendResponse.data;
        // The old 'analysisResultString' variable and its '.includes()' logic are no longer needed.
        // The backend now provides 'isStatisticallySignificant' and 'pValue' directly.

        // Return the data formatted according to the StockAnalysisResult GraphQL type
        return {
            message: message, // Directly use the message from backend
            receivedTicker: ticker,
            receivedDurationValue: duration,
            receivedDurationUnit: unit,
            isStatisticallySignificant: isStatisticallySignificant, // Directly use the boolean from backend
            pValue: pValue, // Directly use the pValue from backend
            error: null
        };

      } catch (error: any) {
        console.error(`[GraphQL Resolver] Error calling Spring Boot backend for ${ticker}:`, error.message);

        if (axios.isAxiosError(error) && error.response) {
            // Attempt to parse the backend's error response as BackendAnalysisResponse
            const backendErrorData = error.response.data as BackendAnalysisResponse;
            // Use backend's message if available, otherwise fallback to generic error
            // Use optional chaining (?.) for safety as backendErrorData might be null/undefined
            const errorMessage = backendErrorData?.message || error.message;

            throw new GraphQLError(`Backend processing error: ${errorMessage}`, {
                extensions: {
                    code: 'BACKEND_SERVICE_ERROR',
                    http: { status: error.response.status },
                    backendDetails: backendErrorData // Pass the full backend response for debugging
                }
            });
        } else if (axios.isAxiosError(error) && error.request) {
            throw new GraphQLError('Backend service is unreachable or did not respond.', {
                extensions: {
                    code: 'SERVICE_UNAVAILABLE',
                    http: { status: 503 },
                    originalError: error.message
                }
            });
        } else {
            throw new GraphQLError(`Internal edge service error: ${error.message}`, {
                extensions: {
                    code: 'INTERNAL_SERVER_ERROR',
                    http: { status: 500 },
                    originalError: error.message
                }
            });
        }
      }
    },
  },
};