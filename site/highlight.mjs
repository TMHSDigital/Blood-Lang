// A small highlighter for Blood. It only has to be good enough for these lessons.
export const escape = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const KEYWORDS = new Set(
  ("pub priv fn let const struct enum type where match if else for in while loop break continue return test assert " +
    "namespace service layer is all race fork scope true false self").split(" "),
);
// These match the colours of the signature on the home page.
const EFFECTS = new Set(["needs", "provide"]);
const FAILURES = new Set(["fails", "fail", "try", "catch"]);
const OWNERSHIP = new Set(["mut", "move"]);
for (const word of ["defer", "errdefer", "requires", "ensures"]) KEYWORDS.add(word);

const TOKEN =
  /(\/\/[^\n]*)|("(?:\\.|\$\{(?:[^{}"]|"[^"]*")*\}|[^"\\])*")|('(?:\\.|[^'\\])')|(@\w+)|\b\d[\d_]*\b|([A-Za-z_]\w*)|([\s\S])/g;

export function highlight(code) {
  let out = "";
  for (const [text, comment, string, char, attr, word] of code.matchAll(TOKEN)) {
    const html = escape(text);
    const kind = comment ? "c" : string || char ? "s" : attr ? "a"
      : word && EFFECTS.has(word) ? "e"
      : word && FAILURES.has(word) ? "f"
      : word && OWNERSHIP.has(word) ? "o"
      : word && KEYWORDS.has(word) ? "k"
      : "";
    out += kind ? `<span class="${kind}">${html}</span>` : html;
  }
  return out;
}
