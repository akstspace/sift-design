import * as React from "react";
import {
  createCssVariablesTheme,
  createHighlighterCore,
  type GrammarState,
  type HighlighterCore,
  type ThemedToken,
} from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

// Add the languages you need. Each one loads the first time it is used.
const languages = {
  bash: () => import("shiki/langs/shellscript.mjs"),
  css: () => import("shiki/langs/css.mjs"),
  diff: () => import("shiki/langs/diff.mjs"),
  html: () => import("shiki/langs/html.mjs"),
  javascript: () => import("shiki/langs/javascript.mjs"),
  json: () => import("shiki/langs/json.mjs"),
  jsx: () => import("shiki/langs/jsx.mjs"),
  markdown: () => import("shiki/langs/markdown.mjs"),
  python: () => import("shiki/langs/python.mjs"),
  sql: () => import("shiki/langs/sql.mjs"),
  tsx: () => import("shiki/langs/tsx.mjs"),
  typescript: () => import("shiki/langs/typescript.mjs"),
  yaml: () => import("shiki/langs/yaml.mjs"),
};

const aliases: Record<string, keyof typeof languages> = {
  js: "javascript",
  md: "markdown",
  py: "python",
  sh: "bash",
  shell: "bash",
  shellscript: "bash",
  ts: "typescript",
  yml: "yaml",
  zsh: "bash",
};

// One theme for every language. Its colors are the `--code-*` variables that
// motion/code-block.css maps onto the kit tokens, so light and dark follow the
// page theme with no second pass.
const theme = createCssVariablesTheme({ name: "kit-code", variablePrefix: "--code-", fontStyle: true });

let highlighter: Promise<HighlighterCore> | undefined;

function getHighlighter() {
  highlighter ??= createHighlighterCore({
    themes: [theme],
    langs: [],
    engine: createJavaScriptRegexEngine({ forgiving: true }),
  });

  return highlighter;
}

type Language = keyof typeof languages | "ansi";

function getLanguage(language: string): Language | null {
  const name = language.toLowerCase();

  if (name === "ansi") {
    return name;
  }

  if (name in languages) {
    return name as keyof typeof languages;
  }

  return aliases[name] ?? null;
}

// Shiki font style bits.
const italic = 1;
const bold = 2;
const underline = 4;
const strikethrough = 8;

function tokenStyle(token: ThemedToken, foreground: string | undefined) {
  const style: React.CSSProperties = {};
  const fontStyle = token.fontStyle ?? 0;

  // The default color is left to the block, so a destructive block can tint it.
  if (token.color && token.color !== foreground) style.color = token.color;
  if (token.bgColor) style.backgroundColor = token.bgColor;
  if (fontStyle > 0 && fontStyle & italic) style.fontStyle = "italic";
  if (fontStyle > 0 && fontStyle & bold) style.fontWeight = 600;
  if (fontStyle > 0 && fontStyle & (underline | strikethrough)) {
    style.textDecorationLine = [fontStyle & underline && "underline", fontStyle & strikethrough && "line-through"]
      .filter(Boolean)
      .join(" ");
  }

  return Object.keys(style).length ? style : undefined;
}

function toLines(tokens: ThemedToken[][], foreground: string | undefined) {
  return tokens.map((line) =>
    line.map((token, index) =>
      React.createElement("span", { key: index, style: tokenStyle(token, foreground) }, token.content),
    ),
  );
}

export type Highlighter = {
  /** The language the highlighter was loaded for, after aliases. */
  language: Language;
  /**
   * Returns one React node per line, and the grammar state after the last
   * line. Pass that state back to continue where the code left off.
   */
  highlight(code: string, state?: GrammarState): { lines: React.ReactNode[]; state?: GrammarState };
};

const loading = new Map<Language, Promise<Highlighter>>();
const loaded = new Map<Language, Highlighter>();

/**
 * Returns the highlighter for a language that has already loaded, or
 * `undefined`. A new block uses it to paint highlighted code on its first
 * render instead of flashing plain text. Returns `null` for a language that is
 * not listed.
 */
export function getLoadedHighlighter(language: string) {
  const lang = getLanguage(language);

  return lang ? loaded.get(lang) : null;
}

// Loads a language and returns a highlighter for it, or null for a language
// that is not listed. Every caller of the same language gets the same object.
export async function loadHighlighter(language: string): Promise<Highlighter | null> {
  const lang = getLanguage(language);

  if (!lang) {
    return null;
  }

  let pending = loading.get(lang);

  if (!pending) {
    pending = (async () => {
      const shiki = await getHighlighter();

      if (lang !== "ansi" && !shiki.getLoadedLanguages().includes(lang)) {
        await shiki.loadLanguage(languages[lang]);
      }

      const tokenize = (text: string, state?: GrammarState) =>
        shiki.codeToTokens(text, { lang, theme: "kit-code", grammarState: state });

      const next: Highlighter = {
        language: lang,
        highlight(code, state) {
          // ANSI has no grammar state, so each line is tokenized on its own and
          // gets the same colors whether it arrives in one piece or streams.
          if (lang === "ansi") {
            const lines = code.split("\n").flatMap((line) => {
              const result = tokenize(line);
              return toLines(result.tokens, result.fg);
            });
            return { lines };
          }

          const result = tokenize(code, state);
          return { lines: toLines(result.tokens, result.fg), state: result.grammarState };
        },
      };

      loaded.set(lang, next);
      return next;
    })();
    // A failed load can be tried again.
    pending.catch(() => loading.delete(lang));
    loading.set(lang, pending);
  }

  return pending;
}

// Returns one React node per line, or null for a language that is not listed.
export async function highlightCode(code: string, language: string) {
  const highlighter = await loadHighlighter(language);

  return highlighter ? highlighter.highlight(code).lines : null;
}
