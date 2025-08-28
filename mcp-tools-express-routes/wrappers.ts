import { z } from "zod";

export function createMcpTool<TInput>(
  schema: z.ZodType<TInput>,
  handler: (input: TInput) => Promise<any>
): (input: TInput) => Promise<{ content: { type: "text"; text: string }[] }> {
  return async (input: TInput) => {
    const parseResult = schema.safeParse(input);
    if (!parseResult.success) {
      return {
        content: [{ type: "text", text: `Validation failed: ${JSON.stringify(parseResult.error.errors)}` }]
      };
    }
    try {
      const result = await handler(parseResult.data);
      return {
        content: [{ type: "text", text: JSON.stringify(result) }]
      };
    } catch (err: any) {
      return {
        content: [{ type: "text", text: `Error: ${err.message}` }]
      };
    }
  };
}

export function createExpressHandler<TInput>(
  schema: z.ZodType<TInput>,
  handler: (input: TInput) => Promise<any>
) {
  return async (req, res) => {
    const parseResult = schema.safeParse(req.body || req.params);
    if (!parseResult.success) {
      return res.status(400).json({ error: parseResult.error.errors });
    }
    try {
      const result = await handler(parseResult.data);
      res.json(result);
    } catch (err: any) {
      const isNotFound = err.message.includes("not found");
      res.status(isNotFound ? 404 : 500).json({ error: err.message });
    }
  };
}