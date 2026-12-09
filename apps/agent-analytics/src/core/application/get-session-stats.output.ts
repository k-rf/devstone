interface SessionStatsCountItem {
  readonly name: string;
  readonly count: number;
}

/**
 * セッション統計取得 Workflow の出力データ。
 */
export interface GetSessionStatsOutput {
  readonly skills: readonly SessionStatsCountItem[];
  readonly tools: readonly SessionStatsCountItem[];
}
