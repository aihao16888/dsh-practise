// Observe only this SDK child. Hooks transform verified release modules in memory.
// Never copy prompts, headers, response bodies, credentials or full URLs into the event stream.
import { AsyncLocalStorage } from "node:async_hooks";
import { createHash } from "node:crypto";
import { appendFileSync } from "node:fs";
import { registerHooks } from "node:module";

const output = process.env.DSH_LAB_TRACE;
if (!output) throw Error("Missing DSH_LAB_TRACE");
delete process.env.DSH_LAB_TRACE;
const active = new AsyncLocalStorage();
let sequence = 0;
function record(kind, data = {}) {
  const row = { seq: ++sequence, kind, ...active.getStore(), ...data };
  appendFileSync(output, JSON.stringify(row) + "\n", { mode: 0o600 });
}
globalThis.__dshLab = {
  record,
  invoke(exec, run) {
    return active.run({ id: exec.callId }, () => {
      record("invoke", { tool: exec.name });
      return run();
    });
  },
  request(step, messages) {
    const results = messages.filter(m => m.role === "tool").map(m => m.toolCallId);
    record("assemble", { step, messages: messages.length, results });
  },
  reply(step, message, calls) {
    record("decision", { step, text: message.content.some(b => b.type === "text"),
                         ids: calls.map(c => c.id) });
  }
};

const edits = new Map();
function watch(file, digest, changes) {
  edits.set(file, {digest, changes});
}
// Each selector must match exactly once. Fail before running a changed package.
const r = "globalThis.__dshLab.record";
watch("agent-loop/lib/index.js", "0fd3fdba8bc06c1b88e364495b93ee19809f6ea55eb9d00ab52268b2dc3c14d0", [
  ["const boundaryMessages = session.deriveMessages();", "$& globalThis.__dshLab.request(position.step, boundaryMessages);"],
  ["const stream = preparedCall?.stream(request)", r+'("model", {step}); $&'],
  ["if (toolCalls.length === 0) return", "globalThis.__dshLab.reply(step, message, toolCalls); $&"],
  ["const result = await this.loopCtx.tools.execute({", r+'("dispatch", {step, count:toolCalls.length}); $&'],
  ["return result.concluded ?", r+'("settled", {step, concluded:!!result.concluded}); $&'],
  ["if (turnEnds && this.inbox.nextStep.length === 0) break;",
    r+'("loop", {step, end:turnEnds?.kind ?? null, pending:this.inbox.nextStep.length}); $&']
]);
watch("tools/lib/shared-DQyaYz78.js", "163e5775bcdec353b2a5065e8adcb2f2fdcc24cb9b1c65c852693f2c73fe77a8", [
  ["visible = this.lookup(call, () => this.source.get(name, agent, exec.toolStep));",
    '$& '+r+'("lookup", {id:callId, tool:name, found:!!visible});'],
  ["await tool.execute(exec.arguments, exec);", "await globalThis.__dshLab.invoke(exec, () => tool.execute(exec.arguments, exec));"],
  ["sourceEventSeqs: [callSeq]\n\t\t\t});",
    '$& '+r+'("append", {step, id:block.id, callSeq, error:!!result.isError});']
]);
watch("tool-web/lib/index.js", "61dea0de88107ed3cd077fd6a8dea1c0dd5f760e492f966e99c6321ce1078127", [
  ["ctx.tools.include(registry);", '$& '+r+'("register", {tool:tool.name});'],
  ["const queries = parseSearchArgs(args, maxQueries);", '$& '+r+'("search", {count:queries.length});'],
  ["const input = parseFetchArgs(args);", '$& '+r+'("fetch");']
]);
watch("web/lib/index.js", "3baf15a50bb0af333b2868ff7207ac9b271efaa42ed8f6ec9a2bbdf87d574200", [
  ["return provider;", 'if (globalThis.__dshLab.active()) '+r+'("provider", {provider:provider.id}); $&']
]);
globalThis.__dshLab.active = () => active.getStore() !== undefined;
watch("web-deepseek-api/lib/index.js", "fd5de14860fb9e17808f64d9a7de32e966df29b8ae4881d30355f93a3ceab53b", [
  ["response = await fetch(endpoint, {", r+'("http", {path:new URL(endpoint).pathname}); $&'],
  ["if (!response.ok) {", r+'("response", {status:response.status}); $&'],
  ["ctx.web.registerFetchProvider({", r+'("registerSearch", {provider:searchApi.id}); $&'],
  ["fetch: (request, signal) => fetchApi.fetch(request, signal)\n\t});", '$& '+r+'("registerFetch", {provider:fetchApi.id});']
]);

registerHooks({
  load(url, context, next) {
    const original = next(url, context);
    const file = url.split("/node_modules/@deepseek-ai/dsh-")[1];
    const edit = edits.get(file);
    if (!edit) return original;
    let source = Buffer.from(original.source).toString("utf8");
    if (createHash("sha256").update(source).digest("hex") !== edit.digest) throw Error("Unexpected release module: " + file);
    for (const [needle, replacement] of edit.changes) {
      if (source.split(needle).length !== 2) throw Error("Probe position changed: " + file);
      source = source.replace(needle, replacement);
    }
    return {...original, source};
  }
});
