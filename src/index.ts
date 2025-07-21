// src/index.ts

import express from 'express';
import dotenv from 'dotenv';
// Import Apollo Server related components
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4'; // Integration for Express v4
import cors from 'cors';       // For Cross-Origin Resource Sharing
import { json } from 'body-parser'; // To parse JSON bodies for GraphQL requests

// Import your schema and resolvers
import { typeDefs } from './schema';    // Your GraphQL schema definition
import { resolvers } from './resolver'; // Corrected: Import from './resolver' (singular file name)

dotenv.config(); // Load environment variables from .env

const PORT = process.env.PORT || 3001;

// Define an asynchronous function to start your Apollo Server and Express app
async function startApolloServer() {
  const app = express(); // Initialize Express app

  // --- NEW: Apply body-parser.json() globally and log after parsing ---
  app.use(json()); // Use body-parser's json() middleware for all incoming JSON requests
  app.use((req, res, next) => {
    console.log(`[Express] Incoming request: ${req.method} ${req.url}`);
    // Log req.body AFTER body-parser has had a chance to parse it
    if (req.body && Object.keys(req.body).length > 0) {
      console.log('[Express] Request Body (after parsing):', JSON.stringify(req.body, null, 2));
    } else {
      console.log('[Express] Request Body: (empty or not parsed yet)');
    }
    next(); // Pass control to the next middleware
  });
  // --- END NEW ---

  // Create an instance of ApolloServer
  const server = new ApolloServer({
    typeDefs,      // Pass your schema definitions
    resolvers,     // Pass your resolver functions
    // Enable introspection and Apollo Sandbox in development environments
    introspection: process.env.NODE_ENV !== 'production',
  });

  // Start the Apollo Server instance. This prepares it to handle requests.
  await server.start();

  // Apply Apollo GraphQL middleware to the Express app.
  // This will make your GraphQL endpoint available at 'http://localhost:3001/graphql'.
  app.use(
    '/graphql',       // The path where your GraphQL API will be served
    cors<cors.CorsRequest>(), // Enable CORS for GraphQL endpoint
    // json(), // Moved this middleware to app.use() above for global application
    expressMiddleware(server, { // Connect Apollo Server to Express
      // Optional: Define a context function to pass shared objects to all resolvers
      // e.g., databases, authentication tokens, user info.
      context: async ({ req }) => {
        // This context function will only be reached if Apollo Server successfully parses the GraphQL request.
        // The body logging is now handled earlier by the global middleware.
        return { token: req.headers.authorization }; // Example
      },
    }),
  );

  // Keep your existing basic health check endpoint
  app.get('/health', (req, res) => {
    res.status(200).json({ status: 'Edge service is healthy!', timestamp: new Date() });
  });

  // IMPORTANT: Remove the old REST /api/analyze-stock endpoint as GraphQL now replaces its functionality.
  // If you wish to keep both, you'll need to rename the old analyzeStockHandler and
  // ensure there are no conflicts. For this exercise, we're replacing it.
  // app.get('/api/analyze-stock', analyzeStockHandler); // <--- COMMENT OUT or REMOVE THIS LINE

  // Start the Express server and listen on the specified port
  app.listen(PORT, () => {
    console.log(`Edge Service listening on port ${PORT}`);
    console.log(`GraphQL endpoint ready at http://localhost:${PORT}/graphql`);
    console.log(`Configured to call Spring Boot backend at: ${process.env.SPRING_BOOT_BACKEND_URL || 'http://localhost:8080/api/stock'}`);
  });
}

// Call the asynchronous function to start the server
startApolloServer();