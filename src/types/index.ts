export interface TargetConfig {
  targetId: string;
  url: string;
  gitCommit?: string;
  mcpCommand?: string;
  mcpArgs?: string[];
}

export interface VisualAuditMetrics {
  viewportScores: {
    mobile390: number; // 0 - 100
    tablet768: number; // 0 - 100
    desktop1440: number; // 0 - 100
  };
  hasHorizontalOverflow: boolean;
  minContrastRatio: number;
  lowContrastElementsCount: number;
  missingLandmarks: string[];
  visualScore: number; // Composite 0 - 100
}

export interface RealDriverMetrics {
  totalButtonsScanned: number;
  deadButtonsDetected: number;
  testedFlows: Array<{
    name: string;
    passed: boolean;
    durationMs: number;
    error?: string;
  }>;
  driverScore: number; // 0 - 100
}

export interface MCPValidatorMetrics {
  serverConnected: boolean;
  totalToolsDiscovered: number;
  toolsValidated: number;
  schemaViolations: number;
  averageLatencyMs: number;
  mcpScore: number; // 0 - 100
}

export interface CouncilAuditReport {
  targetId: string;
  targetUrl: string;
  timestamp: string;
  gitCommit: string;
  visual: VisualAuditMetrics;
  driver: RealDriverMetrics;
  mcp: MCPValidatorMetrics;
  overallScore: number;
  isProductionGrade: boolean;
  ipfsReportCid?: string;
  sorobanTxHash?: string;
  contractAttestationId?: string;
}
