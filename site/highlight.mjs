// A small highlighter for Blood. It only has to be good enough for these lessons.
export const escape = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const KEYWORDS = new Set(
  ("pub priv fn let const struct enum type where match if else for in while loop break continue return test assert " +
    "namespace service layer mut move is all race fork scope true false self").split(" "),
);
const EFFECTS = new Set("needs fails fail provide try catch defer errdefer requires ensures".split(" "));

const TOKEN =
  /(\/\/[^\n]*)|("(?:\\.|\$\{(?:[^{}"]|"[^"]*")*\}|[^"\\])*")|('(?:\\.|[^'\\])')|(@\w+)|\b(\d[\d_]*)\b|([A-Za-z_]\w*)|([\s\S])/g;

export function highlight(code) {
  let out = "";
  for (const [text, comment, string, char, attr, number, word] of code.matchAll(TOKEN)) {
    const html = escape(text);
    const kind = comment ? "c" : string || char ? "s" : attr ? "a" : number ? "n"
      : word && EFFECTS.has(word) ? "e"
      : word && KEYWORDS.has(word) ? "k"
      : word && /^[A-Z]/.test(word) ? "t"
      : "";
    out += kind ? `<span class="${kind}">${html}</span>` : html;
  }
  return out;
}
