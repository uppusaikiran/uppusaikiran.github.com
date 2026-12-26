// Shows the OPA policy behind a lab, with the decisions OPA returned for the attack and for a normal request.
"use strict";
{
  const box = document.querySelector("#policy");
  const at = (id) => document.getElementById(`policy-${id}`);
  const TITLES = {
    direct: "Direct prompt injection", indirect: "Indirect injection", agency: "Excessive agency", deputy: "Confused deputy", payment: "Social-engineered payment",
    image: "Image exfiltration", identity: "Agent identity", exfiltration: "Data exfiltration", memory: "Memory poisoning", runaway: "Runaway agents",
    rogue: "Rogue agent", tools: "Poisoned tools", sandbox: "Sandbox escape", tenants: "Cross-tenant leak", chain: "Dangerous chain",
  };
  const TOKEN = /(#.*)|("(?:[^"\\]|\\.)*"|`[^`]*`)|\b(package|default|allow|deny|hold|if|contains|some|every|in|not)\b|\b(true|false|\d+(?:\.\d+)?)\b/g;
  /** Colours a policy with text nodes only, so file contents never become markup. */
  function colour(target, source) {
    target.replaceChildren();
    let from = 0;
    for (const match of source.matchAll(TOKEN)) {
      target.append(source.slice(from, match.index));
      const span = document.createElement("span");
      span.className = match[1] ? "tk-note" : match[2] ? "tk-text" : match[3] ? "tk-word" : "tk-value";
      span.textContent = match[0];
      target.append(span);
      from = match.index + match[0].length;
    }
    target.append(source.slice(from));
  }
  /** JSON with one line per small object or list, so an example stays short enough to read at a glance. */
  function compact(value, indent = "") {
    const flat = JSON.stringify(value, null, 1).replace(/\n\s*/g, " ");
    if (value === null || typeof value !== "object" || (indent && flat.length < 56)) return flat;
    const deeper = `${indent}  `, list = Array.isArray(value);
    const rows = Object.entries(value).map(([key, item]) => `${deeper}${list ? "" : `${JSON.stringify(key)}: `}${compact(item, deeper)}`);
    return `${list ? "[" : "{"}\n${rows.join(",\n")}\n${indent}${list ? "]" : "}"}`;
  }
  function verdict(target, decision) {
    const why = [...(decision.deny ?? []), ...(decision.hold ?? [])];
    const answer = document.createElement("strong");
    answer.textContent = decision.allow ? "Allowed" : decision.hold ? "Held" : "Denied";
    target.replaceChildren(answer, why.length ? ` ${why.join("; ")}` : "");
  }
  async function load(url, kind) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url}: ${response.status}`);
    return response[kind]();
  }
  async function open(id) {
    const file = `/agent/policies/${id}`;
    at("title").textContent = TITLES[id];
    at("file").href = `${file}.rego`;
    for (const part of ["code", "attack", "normal", "attack-result", "normal-result"]) at(part).textContent = "";
    box.showModal();
    try {
      const [source, cases] = await Promise.all([load(`${file}.rego`, "text"), load(`${file}.json`, "json")]);
      colour(at("code"), source);
      for (const part of ["attack", "normal"]) {
        colour(at(part), compact(cases[part].input));
        verdict(at(`${part}-result`), cases[part].decision);
      }
    } catch {
      at("code").textContent = "The policy could not be loaded. Check your connection and try again.";
    }
  }
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-policy]");
    if (button) open(button.dataset.policy);
    if (event.target === box) box.close();
  });
  at("close").addEventListener("click", () => box.close());
}
