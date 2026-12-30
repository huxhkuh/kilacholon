// Each illustration pairs with the article's original worked example.
export type Operation = "sum" | "minus" | "times" | "divide" | "percent" | "share" | "pairs" | "change" | "grow";
export type Calculation = [question: string, operation: Operation, labels: string, a: number, b: number, units?: string];
export type Diagram = [question: string, kind: "flow" | "facts" | "bars", labels: string, values: string, unit?: string];
export type OrderIllustration = [question: string, kind: "order", initialType: "MKT" | "LMT", quantity: number];
export type Illustration = Calculation | Diagram | OrderIllustration;
export type Illustrations = Record<string, Illustration>;
