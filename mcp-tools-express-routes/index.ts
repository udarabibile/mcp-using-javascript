import express from "express";
import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createExpressHandler, createMcpTool } from "./wrappers";
import { getBookById, createBook } from "./bookService";

const expressServer = express();
expressServer.use(express.json());

// Schema and Handler for Get Book by ID
const getBookByIdSchema = z.object({
  id: z.string().describe("Book ID"),
});
const getBookByIdFunc = async ({ id }) => {
  const book = await getBookById(id);
  if (!book) throw new Error(`Book with ID ${id} not found.`);
  return book;
}
// Schema and Handler for Create Book
const createBookSchema = z.object({
  title: z.string(),
  author: z.string(),
  year: z.number().min(0).optional(),
});
const createBookFunc = async ({ title, author, year }: { title: string; author: string; year?: number }) => {
  const book = await createBook({ title, author, year });
  if (!book) throw new Error("Failed to create book.");
  return book;
}

// Express Route
expressServer.get(
  "/books/:id",
  createExpressHandler(getBookByIdSchema, getBookByIdFunc)
);

expressServer.post(
  "/books",
  createExpressHandler(createBookSchema, createBookFunc)
);

// MCP Tool
const mcpServer = new McpServer({
  name: "Books CRUD MCP Server",
  version: "1.0.0",
  capabilities: { tools: {} }
});

mcpServer.tool(
  "get-book-by-id",
  "Get book by ID",
  getBookByIdSchema.shape,
  createMcpTool(getBookByIdSchema, getBookByIdFunc)
);

mcpServer.tool(
  "create-book",
  "Create a new book",
  createBookSchema.shape,
  createMcpTool(createBookSchema, createBookFunc)
);

const transport = new StreamableHTTPServerTransport({
  sessionIdGenerator: undefined,
});

expressServer.post('/mcp', async (req, res) => {
  await transport.handleRequest(req, res, req.body);
});

const PORT = 4100;
mcpServer.connect(transport)
  .then(() => {
    expressServer.listen(PORT, () => {
      console.log(`MCP HTTP mcpServer connected and running on port ${PORT}`);
    });
  })
  .catch(error => {
    console.error("Failed to connect MCP mcpServer to transport:", error);
    process.exit(1);
  });