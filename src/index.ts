// src/index.ts

import express from 'express';
import dotenv from 'dotenv';
// Import Apollo Server related components
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4'; // Integration for Express v4
import cors from 'cors';       // For Cross-Origin Resource Sharing
// import { json } from 'body-parser'; // To parse JSON bodies for GraphQL requests

// Import your schema and resolvers
import { typeDefs } from './schema';    // Your GraphQL schema definition
import { resolvers } from './resolver'; // Your GraphQL resolvers

dotenv.config(); // Load environment variables from .env

const PORT = process.env.PORT || 3001;

// Define an asynchronous function to start your Apollo Server and Express app
async function startApolloServer() {
  const app = express(); // Initialize Express app
  app.use(express.json()); // This must come BEFORE any routes/middleware that need req.body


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
    //json(),           // Parse JSON request bodies (required by Apollo Server)
    expressMiddleware(server, { // Connect Apollo Server to Express
      // Optional: Define a context function to pass shared objects to all resolvers
      // e.g., databases, authentication tokens, user info.
      context: async ({ req }) => ({ token: req.headers.authorization }), // Example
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
