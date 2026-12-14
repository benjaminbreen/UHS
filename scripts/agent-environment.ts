import { routes } from "../server/node-handler";
import { BudgetExceededError, type SpendBudget } from "../src/agents/budget";

export function gameServices(env: NodeJS.ProcessEnv, budget: SpendBudget, send = fetch): typeof fetch {
  const budgeted = budget.wrap(send);
  return async (url, init) => {
    const path = String(url);
    if (path !== "/api/dialogue" && path !== "/api/narrator" && path !== "/api/jev" && path !== "/api/craft")
      return Response.json({ error: "Service unavailable in this harness." }, { status: 503 });
    const headers = new Headers(init?.headers);
    if (env.UHS_NARRATOR_ACCESS_CODE) headers.set("X-Narrator-Code", env.UHS_NARRATOR_ACCESS_CODE);
    let refused = false;
    const upstream: typeof fetch = async (input, options) => {
      try {
        return await budgeted(input, options);
      } catch (error) {
        if (error instanceof BudgetExceededError) refused = true;
        throw error;
      }
    };
    const response = await routes[path][0](new Request(`http://localhost${path}`, { ...init, headers }), env, upstream);
    return refused ? Response.json({ error: "API spend cap reached." }, { status: 402 }) : response;
  };
}
