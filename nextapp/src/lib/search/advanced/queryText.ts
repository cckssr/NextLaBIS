/**
 * The tree of an advanced search as text for the address, and back:
 * `type is QD and (p.SIZE between 2 and 6 or p.NOTES is empty)`.
 */
import {
  EMPTY_GROUP,
  QUERY_RELATIONS,
  MAX_CONDITIONS,
  MAX_DEPTH,
  MAX_VALUES,
  conditionsOf,
  type Condition,
  type Operator,
  type QueryGroup,
  type QueryNode,
  type QueryRelation,
} from "./queryTree";

/** Longer than any search with `MAX_CONDITIONS`; servers cut addresses at 8 KB. */
export const MAX_QUERY_LENGTH = 4000;

const isRelation = (text: string): text is QueryRelation =>
  (QUERY_RELATIONS as readonly string[]).includes(text);

/** Operators that are written as they are, with a single value. */
const SIMPLE_OPERATORS: readonly Operator[] = [
  "contains",
  "starts",
  "ends",
  "word",
  "like",
  "<",
  "<=",
  ">",
  ">=",
  "this",
];

const KEYWORDS = ["and", "or", "not", "off", "in", "is", "between", "empty"];

/** Without quotes, a value is one word and no part of the language. */
const isPlain = (value: string) =>
  /^[^\s()",<>=]+$/.test(value) && !KEYWORDS.includes(value.toLowerCase());

const quote = (value: string) =>
  isPlain(value) ? value : `"${value.replace(/["\\]/g, "\\$&")}"`;

function formatCondition({ field, operator, isNot, values }: Condition) {
  const not = isNot ? "not " : "";
  const quoted = values.map(quote);
  switch (operator) {
    case "empty":
      return `${field} is ${not}empty`;
    case "is":
      return quoted.length === 1
        ? `${field} is ${not}${quoted[0]}`
        : `${field} ${not}in (${quoted.join(", ")})`;
    case "between":
      return `${field} ${not}between ${quoted.join(" and ")}`;
    default:
      return `${field} ${not}${[operator, ...quoted].join(" ")}`;
  }
}

function formatNode({ isOff, ...node }: QueryNode): string {
  if (isOff) return `off (${formatNode(node)})`;
  if (node.type === "condition") return formatCondition(node);
  const items = formatItems(node);
  // The items of `parent` have no brackets of their own, so "none" gets some.
  if (node.relation)
    return `${node.relation} (${node.combine === "none" ? `not (${items})` : items})`;
  return `${node.combine === "none" ? "not " : ""}(${items})`;
}

const formatItems = ({ combine, items }: QueryGroup) =>
  items.map(formatNode).join(combine === "all" ? " and " : " or ");

/** The tree as text; empty for an empty one. */
export const formatQuery = (query: QueryGroup): string =>
  query.items.length > 0 && query.combine === "none"
    ? `not (${formatItems(query)})`
    : formatItems(query);

interface Token {
  text: string;
  /** In quotes, so it is no keyword. */
  isQuoted: boolean;
}

const TOKEN = /\s*(?:"((?:[^"\\]|\\.)*)"|([(),]|[<>]=?)|([^\s()",<>=]+))/y;

class QueryError extends Error {}

function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  const end = text.trimEnd().length;
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < end) {
    const start = TOKEN.lastIndex;
    const match = TOKEN.exec(text);
    if (!match)
      throw new QueryError(
        `“${text.slice(start, start + 20).trim()}” makes no sense.`,
      );
    const [, quoted, sign, word] = match;
    tokens.push(
      quoted === undefined
        ? { text: sign ?? word, isQuoted: false }
        : { text: quoted.replace(/\\(.)/g, "$1"), isQuoted: true },
    );
  }
  return tokens;
}

/** The brackets of a group with something in front of them are its own. */
const toGroup = (node: QueryNode): QueryGroup =>
  node.type === "group" && !node.relation && !node.isOff
    ? node
    : { ...EMPTY_GROUP, items: [node] };

/** Reads one token after the other. */
class Parser {
  private position = 0;
  constructor(private readonly tokens: readonly Token[]) {}

  /** Everything has to belong to one search. */
  parse(): QueryGroup {
    if (this.tokens.length === 0) return EMPTY_GROUP;
    const node = this.any(1);
    if (this.position < this.tokens.length) this.fail("and, or");
    return toGroup(node);
  }

  /** Takes the next token if it is this part of the language. */
  private take(text: string): boolean {
    const token = this.tokens[this.position];
    if (!token || token.isQuoted || token.text.toLowerCase() !== text)
      return false;
    this.position += 1;
    return true;
  }

  private expect(text: string) {
    if (!this.take(text)) this.fail(text);
  }

  private fail(expected: string): never {
    const token = this.tokens[this.position];
    throw new QueryError(
      `Expected ${expected}${token ? ` instead of “${token.text}”` : " at the end"}.`,
    );
  }

  private value(expected = "a value"): string {
    const token = this.tokens[this.position];
    if (!token || (!token.isQuoted && !isPlain(token.text)))
      this.fail(expected);
    this.position += 1;
    return token.text;
  }

  /** `a or b`; as usual, "and" belongs closer together. */
  private any(depth: number): QueryNode {
    return this.list("any", "or", depth, () =>
      this.list("all", "and", depth, () => this.item(depth)),
    );
  }

  private list(
    combine: "all" | "any",
    separator: string,
    depth: number,
    next: () => QueryNode,
  ): QueryNode {
    if (depth > MAX_DEPTH)
      throw new QueryError(`More than ${MAX_DEPTH} groups in each other.`);
    const items = [next()];
    while (this.take(separator)) items.push(next());
    return items.length === 1 ? items[0] : { type: "group", combine, items };
  }

  private item(depth: number): QueryNode {
    if (this.take("not")) {
      this.expect("(");
      const node = this.brackets(depth);
      const group = toGroup(node);
      return group.combine === "any"
        ? { ...group, combine: "none" }
        : { type: "group", combine: "none", items: [node] };
    }
    if (this.take("off")) {
      this.expect("(");
      const node = this.any(depth);
      this.expect(")");
      return { ...node, isOff: true };
    }
    if (this.take("(")) {
      const node = this.brackets(depth);
      // Also a group of only one condition is kept.
      return node.type === "group"
        ? node
        : { type: "group", combine: "all", items: [node] };
    }
    const field = this.value("a field");
    if (isRelation(field) && this.take("(")) {
      // Whether there is one at all.
      if (this.take(")")) return { ...EMPTY_GROUP, relation: field };
      const node = this.brackets(depth);
      return { ...toGroup(node), relation: field };
    }
    return { type: "condition", field, ...this.comparison() };
  }

  private brackets(depth: number): QueryNode {
    const node = this.any(depth + 1);
    this.expect(")");
    return node;
  }

  private comparison(): Pick<Condition, "operator" | "isNot" | "values"> {
    if (this.take("is")) {
      const isNot = this.take("not");
      return this.take("empty")
        ? { operator: "empty", isNot, values: [] }
        : { operator: "is", isNot, values: [this.value()] };
    }
    const isNot = this.take("not");
    if (this.take("in")) {
      this.expect("(");
      if (this.take(")")) return { operator: "is", isNot, values: [] };
      const values = [this.value()];
      while (this.take(",")) values.push(this.value());
      this.expect(")");
      return { operator: "is", isNot, values };
    }
    if (this.take("between")) {
      const from = this.value();
      this.expect("and");
      return { operator: "between", isNot, values: [from, this.value()] };
    }
    if (this.take("last"))
      return {
        operator: "last",
        isNot,
        values: [this.value(), this.value("a unit of time")],
      };
    const operator = SIMPLE_OPERATORS.find((name) => this.take(name));
    if (!operator) this.fail("a comparison");
    return { operator, isNot, values: [this.value()] };
  }
}

/** The tree of a text, or what is wrong with it. */
export function parseQuery(
  text: string,
): { query: QueryGroup; error?: undefined } | { query: null; error: string } {
  try {
    if (text.length > MAX_QUERY_LENGTH) throw new QueryError("It is too long.");
    const query = new Parser(tokenize(text)).parse();
    if (conditionsOf(query).length > MAX_CONDITIONS)
      throw new QueryError(`It has more than ${MAX_CONDITIONS} conditions.`);
    if (conditionsOf(query).flatMap(({ values }) => values).length > MAX_VALUES)
      throw new QueryError(`It has more than ${MAX_VALUES} values.`);
    return { query };
  } catch (error) {
    if (!(error instanceof QueryError)) throw error;
    return { query: null, error: error.message };
  }
}
