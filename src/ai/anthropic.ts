import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { AiProvider } from "./provider";

export function anthropicProvider(apiKey: string, model: string): AiProvider {
  const client = new Anthropic({ apiKey, timeout: 20_000, maxRetries: 1 });
  return {
    name: `Claude (${model})`,
    async json({ system, user, schema }) {
      const format = zodOutputFormat(schema);
      const r = await client.beta.messages.create({
        model, max_tokens: 8000, system,
        output_config: { effort: "low", format: { type: "json_schema", schema: format.schema } },
        // Nếu bộ lọc an toàn từ chối nhầm thì dịch vụ tự chuyển sang mô hình dự phòng.
        ...(/opus|sonnet|fable/.test(model) ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
        messages: [{ role: "user", content: user }],
      });
      if (r.stop_reason !== "end_turn") throw new Error(`AI dừng giữa chừng: ${r.stop_reason}`);
      const text = r.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
      return schema.parse(JSON.parse(text));
    },
  };
}
