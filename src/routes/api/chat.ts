import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const partSchema = z.union([
  z.object({ type: z.literal("text"), text: z.string() }),
  z.object({ type: z.literal("image_url"), image_url: z.object({ url: z.string() }) }),
]);

const bodySchema = z.object({
  model: z.string().min(1).max(100),
  messages: z
    .array(
      z.object({
        role: z.enum(["system", "user", "assistant"]),
        content: z.union([z.string(), z.array(partSchema)]),
      }),
    )
    .min(1)
    .max(200),
});

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const key = process.env["COMETAPI_API_KEY"];
        if (!key) return new Response("API key is not configured", { status: 500 });
        const parsed = bodySchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return new Response("Invalid request", { status: 400 });

        const upstream = await fetch("https://api.cometapi.com/v1/chat/completions", {
          method: "POST",
          headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
          body: JSON.stringify({ ...parsed.data, stream: true }),
        });
        if (!upstream.ok || !upstream.body) {
          console.error("CometAPI error", upstream.status, await upstream.text().catch(() => ""));
          return new Response("The model service returned an error. Try another model.", {
            status: 502,
          });
        }
        return new Response(upstream.body, {
          headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-store" },
        });
      },
    },
  },
});
