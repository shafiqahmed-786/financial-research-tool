export interface Metadata {
  currency: string;
  unit: string;
  statement_type: string;
}

export interface StatementRow {
  line_item: string;
  [period: string]: string | number | null;
}

export type MetricSeries = Record<string, number | null>;

export interface Metrics {
  ebitda_margin?: MetricSeries;
  pat_margin?: MetricSeries;
  revenue_growth?: MetricSeries;
  pat_growth?: MetricSeries;
  revenue_cagr?: MetricSeries;
  pat_cagr?: MetricSeries;
  [key: string]: MetricSeries | undefined;
}

export interface AnalysisResult {
  file_id: string;
  metadata: Metadata;
  periods: string[];
  income_statement: StatementRow[];
  metrics: Metrics;
  warnings: string[];
}

export interface HistoryEntry {
  id: string;
  name: string;
  sample: boolean;
  createdAt: string;
  result: AnalysisResult;
}
