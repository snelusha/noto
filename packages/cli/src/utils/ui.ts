import { stripVTControlCharacters } from "node:util";

import color from "picocolors";

import { Input, matchesShortcut, runApp, Textarea, text as draw } from "tui";
import * as lines from "tui/prompt";

import type { Frame, Key, StyleInput } from "tui";

const unicode = isUnicodeSupported();
const unicodeOr = (glyph: string, fallback: string) => (unicode ? glyph : fallback);

const S_STEP_ACTIVE = unicodeOr("◆", "*");
const S_STEP_CANCEL = unicodeOr("■", "x");
const S_STEP_SUBMIT = unicodeOr("◇", "o");
const S_BAR_START = unicodeOr("┌", "T");
const S_BAR = unicodeOr("│", "|");
const S_BAR_END = unicodeOr("└", "—");
const S_RADIO_ACTIVE = unicodeOr("●", ">");
const S_RADIO_INACTIVE = unicodeOr("○", " ");
const S_INFO = unicodeOr("●", "•");
const S_SUCCESS = unicodeOr("◆", "*");
const S_WARN = unicodeOr("▲", "!");
const S_ERROR = unicodeOr("■", "x");
const S_SPINNER = unicode ? ["◒", "◐", "◓", "◑"] : ["•", "o", "O", "0"];
const SPINNER_DELAY = unicode ? 80 : 120;

const GRAY: StyleInput = { fg: 8 };
const CYAN: StyleInput = { fg: 6 };
const GREEN: StyleInput = { fg: 2 };
const MAGENTA: StyleInput = { fg: 5 };
const DIM: StyleInput = { dim: true };

export const CANCEL_SYMBOL: unique symbol = Symbol("noto:cancel");
export type Cancel = typeof CANCEL_SYMBOL;

export function isCancel(value: unknown): value is Cancel {
  return value === CANCEL_SYMBOL;
}

const write = (value: string) => process.stdout.write(value);

const plain = (value: string) => stripVTControlCharacters(value).replace(/\s*\n\s*/g, " ");

const interactive = () => process.stdin.isTTY === true && process.stdout.isTTY === true;

const cancels = (key: Key) => matchesShortcut(key, "ctrl+c") || key.name === "escape";

export function intro(title = "") {
  write(`${color.gray(S_BAR_START)}  ${title}\n`);
}

function message(value: string | string[] = [], symbol = color.gray(S_BAR)) {
  const out = [color.gray(S_BAR)];
  const [first = "", ...rest] = Array.isArray(value) ? value : value.split("\n");
  out.push(first ? `${symbol}  ${first}` : symbol);
  for (const line of rest) out.push(line ? `${color.gray(S_BAR)}  ${line}` : color.gray(S_BAR));
  write(`${out.join("\n")}\n`);
}

export const log = {
  message,
  info: (value: string) => message(value, color.blue(S_INFO)),
  success: (value: string) => message(value, color.green(S_SUCCESS)),
  step: (value: string) => message(value, color.green(S_STEP_SUBMIT)),
  warn: (value: string) => message(value, color.yellow(S_WARN)),
  error: (value: string) => message(value, color.red(S_ERROR)),
};

function guided(value: string, style: (line: string) => string) {
  return value
    .split("\n")
    .map((line) => (line ? `${color.gray(S_BAR)}  ${style(line)}` : color.gray(S_BAR)))
    .join("\n");
}

const struck = (value: string) => color.strikethrough(color.dim(value));

function heading(state: "submit" | "cancel", question: string) {
  const mark = state === "submit" ? color.green(S_STEP_SUBMIT) : color.red(S_STEP_CANCEL);
  return `${color.gray(S_BAR)}\n${mark}  ${question}\n`;
}

function drawHeading(frame: Frame, question: string) {
  draw(frame, 0, 0, S_BAR, GRAY);
  const x = draw(frame, 0, 1, S_STEP_ACTIVE, CYAN);
  draw(frame, x + 2, 1, plain(question));
  return 2;
}

interface Asked<T> {
  view: (frame: Frame) => void;
  keys?: (key: Key) => boolean;
  summary: (value: T | Cancel) => string;
}

function ask<T>(rows: number, build: (finish: (value: T | Cancel) => void) => Asked<T>) {
  return new Promise<T | Cancel>((resolve) => {
    let finished = false;
    let app: ReturnType<typeof runApp> | null = null;
    const finish = (value: T | Cancel) => {
      if (finished) return;
      finished = true;
      app?.stop();
      write(asked.summary(value));
      resolve(value);
    };
    const asked = build(finish);
    app = runApp({
      rows,
      view: (frame) => {
        if (!finished) asked.view(frame);
      },
      keys: (key) => {
        if (finished) return true;
        if (cancels(key)) {
          finish(CANCEL_SYMBOL);
          return true;
        }
        return asked.keys?.(key) ?? false;
      },
    });
  });
}

async function asLines<T>(value: Promise<T | null>): Promise<T | Cancel> {
  const answer = await value;
  return answer === null ? CANCEL_SYMBOL : answer;
}

interface TextOptions {
  message: string;
  placeholder?: string;
  defaultValue?: string;
  initialValue?: string;
}

export function text(options: TextOptions): Promise<string | Cancel> {
  if (!interactive()) {
    return asLines(
      lines.text({
        message: options.message,
        placeholder: options.placeholder,
        defaultValue: options.defaultValue ?? options.initialValue,
      }),
    );
  }

  let value = options.initialValue ?? "";
  return ask<string>(4, (finish) => ({
    view: (frame) => {
      const y = drawHeading(frame, options.message);
      draw(frame, 0, y, S_BAR, CYAN);
      draw(frame, 0, y + 1, S_BAR_END, CYAN);
      Input.Root(
        frame,
        {
          id: "answer",
          label: options.message,
          value,
          placeholder: options.placeholder,
          onValueChange: (next) => {
            value = next;
          },
          onSubmit: (next) => finish(next || (options.defaultValue ?? "")),
        },
        (root) =>
          Input.Field(root, { x: 3, y, columns: Math.max(1, frame.rect.columns - 3), rows: 1 }),
      );
    },
    summary: (answer) => {
      if (isCancel(answer)) {
        return value.trim()
          ? `${heading("cancel", options.message)}${color.gray(S_BAR)}  ${struck(value)}\n${color.gray(S_BAR)}\n`
          : `${heading("cancel", options.message)}${color.gray(S_BAR)}\n`;
      }
      return `${heading("submit", options.message)}${color.gray(S_BAR)}${answer ? `  ${color.dim(answer)}` : ""}\n`;
    },
  }));
}

interface MultilineOptions extends TextOptions {}

const MULTILINE_ROWS = 10;

export function multiline(options: MultilineOptions): Promise<string | Cancel> {
  if (!interactive()) {
    return asLines(
      lines.text({
        message: options.message,
        placeholder: options.placeholder,
        defaultValue: options.defaultValue ?? options.initialValue,
      }),
    );
  }

  let value = options.initialValue ?? "";
  return ask<string>(2 + MULTILINE_ROWS + 1, (finish) => ({
    view: (frame) => {
      const y = drawHeading(frame, options.message);
      const columns = Math.max(1, frame.rect.columns - 3);
      Textarea.Root(
        frame,
        {
          id: "answer",
          label: options.message,
          value,
          placeholder: options.placeholder,
          onValueChange: (next) => {
            value = next;
          },
          onSubmit: (next) => finish(next || (options.defaultValue ?? "")),
        },
        (root) => {
          const rows = Math.max(1, Math.min(MULTILINE_ROWS, root.api.rows(columns)));
          for (let row = 0; row < rows; row++) draw(frame, 0, y + row, S_BAR, CYAN);
          draw(frame, 0, y + rows, S_BAR_END, CYAN);
          Textarea.Field(root, { x: 3, y, columns, rows });
        },
      );
    },
    summary: (answer) => {
      if (isCancel(answer))
        return `${heading("cancel", options.message)}${guided(value, struck)}\n`;
      return `${heading("submit", options.message)}${guided(answer, color.dim)}\n`;
    },
  }));
}

interface ConfirmOptions {
  message: string;
  active?: string;
  inactive?: string;
  initialValue?: boolean;
}

export function confirm(options: ConfirmOptions): Promise<boolean | Cancel> {
  const active = options.active ?? "Yes";
  const inactive = options.inactive ?? "No";

  if (!interactive()) {
    return asLines(
      lines.confirm({ message: options.message, defaultValue: options.initialValue ?? true }),
    );
  }

  let value = options.initialValue ?? true;
  return ask<boolean>(4, (finish) => ({
    view: (frame) => {
      const y = drawHeading(frame, options.message);
      let x = draw(frame, 0, y, S_BAR, CYAN) + 2;
      const option = (label: string, on: boolean) => {
        x = draw(frame, x, y, on ? S_RADIO_ACTIVE : S_RADIO_INACTIVE, on ? GREEN : DIM) + 1;
        x = draw(frame, x, y, label, on ? undefined : DIM);
      };
      option(active, value);
      x = draw(frame, x + 1, y, "/", DIM) + 1;
      option(inactive, !value);
      draw(frame, 0, y + 1, S_BAR_END, CYAN);
    },
    keys: (key) => {
      if (["left", "right", "up", "down", "tab"].includes(key.name)) {
        value = !value;
        return true;
      }
      const letter = key.name === "char" && !key.ctrl && !key.alt ? key.text.toLowerCase() : "";
      if (letter === "h" || letter === "k" || letter === "j" || letter === "l") {
        value = !value;
        return true;
      }
      if (letter === "q") {
        finish(CANCEL_SYMBOL);
        return true;
      }
      if (letter === "y" || letter === "n") {
        value = letter === "y";
        finish(value);
        return true;
      }
      if (key.name === "enter") {
        finish(value);
        return true;
      }
      return false;
    },
    summary: (answer) => {
      const label = value ? active : inactive;
      if (isCancel(answer)) {
        return `${heading("cancel", options.message)}${color.gray(S_BAR)}  ${struck(label)}\n${color.gray(S_BAR)}\n`;
      }
      return `${heading("submit", options.message)}${color.gray(S_BAR)}  ${color.dim(label)}\n`;
    },
  }));
}

interface SelectOption<T> {
  value: T;
  label?: string;
  hint?: string;
}

interface SelectOptions<T> {
  message: string;
  options: SelectOption<T>[];
  initialValue?: T;
  maxItems?: number;
}

export function select<T extends string>(options: SelectOptions<T>): Promise<T | Cancel> {
  const items = options.options;
  const labelOf = (item: SelectOption<T>) => item.label ?? String(item.value);

  if (!interactive()) {
    return asLines(
      lines.select({
        message: options.message,
        items: items.map((item) => ({ value: item.value, label: labelOf(item) })),
        defaultValue: options.initialValue,
      }) as Promise<T | null>,
    );
  }

  const fits = Math.max(5, (process.stdout.rows || 24) - 7);
  const shown = Math.max(1, Math.min(items.length, options.maxItems ?? Infinity, fits));
  let cursor = Math.max(
    0,
    items.findIndex((item) => item.value === options.initialValue),
  );
  let offset = 0;

  return ask<T>(2 + shown + 3, (finish) => ({
    view: (frame) => {
      const y = drawHeading(frame, options.message);
      const margin = items.length > shown && shown >= 3 ? 1 : 0;
      if (cursor - offset < margin) offset = cursor - margin;
      if (cursor - offset > shown - 1 - margin) offset = cursor - shown + 1 + margin;
      offset = Math.max(0, Math.min(offset, items.length - shown));
      for (let row = 0; row < shown; row++) {
        const index = offset + row;
        const item = items[index];
        if (!item) break;
        draw(frame, 0, y + row, S_BAR, CYAN);
        const more =
          margin > 0 &&
          ((row === 0 && offset > 0) || (row === shown - 1 && index < items.length - 1));
        if (more) {
          draw(frame, 3, y + row, "...", DIM);
          continue;
        }
        const on = index === cursor;
        let x =
          draw(frame, 3, y + row, on ? S_RADIO_ACTIVE : S_RADIO_INACTIVE, on ? GREEN : DIM) + 1;
        x = draw(frame, x, y + row, labelOf(item), on ? undefined : DIM);
        if (on && item.hint) draw(frame, x + 1, y + row, `(${item.hint})`, DIM);
      }
      const footer = y + shown + 1;
      draw(frame, 0, y + shown, S_BAR, CYAN);
      let x = draw(frame, 0, footer, S_BAR, CYAN) + 2;
      x = draw(frame, x, footer, "↑/↓", DIM);
      x = draw(frame, x, footer, " to navigate • ");
      x = draw(frame, x, footer, "Enter:", DIM);
      x = draw(frame, x, footer, " confirm • ");
      x = draw(frame, x, footer, "q/Esc:", DIM);
      draw(frame, x, footer, " cancel");
      draw(frame, 0, footer + 1, S_BAR_END, CYAN);
    },
    keys: (key) => {
      const letter = key.name === "char" && !key.ctrl && !key.alt ? key.text : "";
      if (letter === "q" || letter === "Q") {
        finish(CANCEL_SYMBOL);
        return true;
      }
      if (key.name === "up" || key.name === "left" || letter === "k" || letter === "h") {
        cursor = (cursor - 1 + items.length) % items.length;
        return true;
      }
      if (key.name === "down" || key.name === "right" || letter === "j" || letter === "l") {
        cursor = (cursor + 1) % items.length;
        return true;
      }
      if (key.name === "enter") {
        const item = items[cursor];
        if (item) finish(item.value);
        return true;
      }
      return false;
    },
    summary: (answer) => {
      const item = items[cursor];
      const label = item ? labelOf(item) : "";
      if (isCancel(answer)) {
        return `${heading("cancel", options.message)}${guided(label, struck)}\n${color.gray(S_BAR)}\n`;
      }
      return `${heading("submit", options.message)}${guided(label, color.dim)}\n`;
    },
  }));
}

export function spinner(options: { onCancel?: () => void } = {}) {
  let label = "";
  let running = false;
  let app: ReturnType<typeof runApp> | null = null;

  const end = (symbol: string, ending: string) => {
    if (!running) return;
    running = false;
    app?.stop();
    app = null;
    write(`${symbol}  ${ending.replace(/\.+$/, "")}\n`);
  };

  return {
    start: (value = "") => {
      if (running) return;
      running = true;
      label = value.replace(/\.+$/, "");
      write(`${color.gray(S_BAR)}\n`);
      if (!process.stdout.isTTY) return;
      app = runApp({
        rows: 1,
        fps: 1000 / SPINNER_DELAY,
        view: (frame) => {
          if (!running) return;
          const step = Math.floor(frame.time / SPINNER_DELAY);
          const x = draw(frame, 0, 0, S_SPINNER[step % S_SPINNER.length] ?? "", MAGENTA);
          const dots = ".".repeat(Math.min(3, Math.floor((step % 40) / 8)));
          draw(frame, x + 2, 0, `${plain(label)}${dots}`);
        },
        keys: (key) => {
          if (!matchesShortcut(key, "ctrl+c")) return true;
          if (options.onCancel) {
            options.onCancel();
            return true;
          }
          end(color.red(S_STEP_CANCEL), "Canceled");
          process.exit(130);
          return true;
        },
      });
    },
    message: (value = "") => {
      label = value.replace(/\.+$/, "");
      app?.redraw();
    },
    stop: (ending = "") => end(color.green(S_STEP_SUBMIT), ending || label),
    error: (ending = "") => end(color.red(S_STEP_CANCEL), ending || label),
  };
}

function isUnicodeSupported() {
  const { env } = process;
  const { TERM, TERM_PROGRAM } = env;
  if (process.platform !== "win32") return TERM !== "linux";
  return (
    Boolean(env.WT_SESSION) ||
    Boolean(env.TERMINUS_SUBLIME) ||
    env.ConEmuTask === "{cmd::Cmder}" ||
    TERM_PROGRAM === "Terminus-Sublime" ||
    TERM_PROGRAM === "vscode" ||
    TERM === "xterm-256color" ||
    TERM === "alacritty" ||
    TERM === "rxvt-unicode" ||
    TERM === "rxvt-unicode-256color" ||
    env.TERMINAL_EMULATOR === "JetBrains-JediTerm"
  );
}
