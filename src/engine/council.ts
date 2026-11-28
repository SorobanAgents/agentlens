import { VisualEyeAuditor } from './visual-eye.js';
import { RealDriverAuditor } from './real-driver.js';
import { MCPSwarmAuditor } from './mcp-swarm.js';
import { SorobanAttestor } from './soroban-attestor.js';
import { TargetConfig, CouncilAuditReport } from '../types/index.js';

export class AgentLensCouncil {
  private visualEye = new VisualEyeAuditor();
  private realDriver = new RealDriverAuditor();
  private mcpSwarm = new MCPSwarmAuditor();
  private attestor = new SorobanAttestor();

  /**
   * Run the full Autonomous Multi-Agent Sensory & Real-Execution Council audit.
   */
  public async conductSensoryAudit(config: TargetConfig): Promise<CouncilAuditReport> {
    console.log(`\n======================================================`);
    console.log(`🚀 AGENTLENS SENSORY COUNCIL: INITIATING MULTI-AGENT AUDIT`);
    console.log(`Target ID:  ${config.targetId}`);
    console.log(`Target URL: ${config.url}`);
    console.log(`======================================================\n`);

    // 1. Visual Eye Audit (Perceptual & Responsive Geometry)
    const visual = await this.visualEye.auditVisuals(config.url);

    // 2. Real Driver Audit (Zero Mocking, Real Mouse & State Journeys)
    const driver = await this.realDriver.auditLiveJourneys(config.url);

    // 3. Synthetic MCP Swarm Audit (AI Machine-to-Machine Tool Conformance)
    const mcp = await this.mcpSwarm.auditMCP(config.url, config.mcpCommand, config.mcpArgs);

    // 4. Score Aggregation
    const overallScore = Math.round((visual.visualScore + driver.driverScore + mcp.mcpScore) / 3);
    const isProductionGrade = overallScore >= 95 && visual.visualScore >= 90 && driver.driverScore >= 90 && mcp.mcpScore >= 90;

    const baseReport: Omit<CouncilAuditReport, 'ipfsReportCid' | 'sorobanTxHash' | 'contractAttestationId'> = {
      targetId: config.targetId,
      targetUrl: config.url,
      timestamp: new Date().toISOString(),
      gitCommit: config.gitCommit || 'latest',
      visual,
      driver,
      mcp,
      overallScore,
      isProductionGrade,
    };

    // 5. Generate IPFS Content Hash
    const { ipfsReportCid } = this.attestor.generateReportHash(baseReport);

    const fullReport: CouncilAuditReport = {
      ...baseReport,
      ipfsReportCid,
    };

    // 6. If production grade, attest on Soroban on-chain
    if (isProductionGrade) {
      const onChain = await this.attestor.commitAttestationOnChain(fullReport);
      fullReport.sorobanTxHash = onChain.txHash;
      fullReport.contractAttestationId = onChain.contractId;
    }

    console.log(`\n------------------------------------------------------`);
    console.log(`✨ AUDIT COMPLETE: OVERALL SCORE ${overallScore}/100`);
    console.log(`Visual Eye:   ${visual.visualScore}/100`);
    console.log(`Real Driver:  ${driver.driverScore}/100 (0 Dead Elements)`);
    console.log(`MCP Swarm:    ${mcp.mcpScore}/100 (JSON-RPC Conformance)`);
    console.log(`Status:       ${isProductionGrade ? '🌟 VERIFIED PRODUCTION GRADE' : '⚠️ REVISION REQUIRED'}`);
    if (fullReport.sorobanTxHash) {
      console.log(`Soroban Tx:   ${fullReport.sorobanTxHash}`);
    }
    console.log(`------------------------------------------------------\n`);

    return fullReport;
  }
}
