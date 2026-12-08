#!/usr/bin/env node

import { AgentLensCouncil } from '../engine/council.js';
import {
  OnChainAttestation,
  SOROBAN_TESTNET_DEPLOYMENT,
  SorobanModuleClient,
  computeFileSha256,
  verifyReportHashAgainstAttestation,
} from '../soroban-adapter.js';

export const DEFAULT_CALLER = 'GBHM5SCH2R5W5S63HVMQCXOFGCEXPSE2KL4GYRJY7GRTL4MYDB6M2CKY';

export interface CliClientLike {
  contractId: string;
  rpcUrl: string;
  buildCallOperation: SorobanModuleClient['buildCallOperation'];
  getAttestation: (caller: string, targetId: string) => Promise<OnChainAttestation | null>;
  isVerified: (caller: string, targetId: string) => Promise<boolean>;
  getTotalAudits: (caller: string) => Promise<number>;
}

export interface CliDeps {
  createClient?: (contractId: string, rpcUrl: string) => CliClientLike;
  log?: (msg: string) => void;
  error?: (msg: string) => void;
}

function getFlag(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  return idx !== -1 && idx + 1 < args.length ? args[idx + 1] : undefined;
}

export async function runCli(args: string[], deps: CliDeps = {}): Promise<number> {
  const log = deps.log ?? ((m: string) => console.log(m));
  const error = deps.error ?? ((m: string) => console.error(m));
  const command = args[0] || 'audit';

  if (command === '--help' || command === '-h') {
    log(`
AgentLens CLI - Autonomous Sensory & Real-Execution Council on Soroban

Usage:
  agentlens audit <target-url> [target-id]
  agentlens verify <target-id> <report-file> [--dry-run] [--caller <G...>] [--contract <C...>] [--rpc <url>]
  agentlens bond <target-id> [--dry-run] [--caller <G...>] [--contract <C...>] [--rpc <url>]

Options:
  --help, -h    Show this help message
  --version, -v Show version
    `);
    return 0;
  }

  if (command === '--version' || command === '-v') {
    log('1.0.0');
    return 0;
  }

  const contractId = getFlag(args, '--contract') || SOROBAN_TESTNET_DEPLOYMENT.contractId;
  const rpcUrl = getFlag(args, '--rpc') || SOROBAN_TESTNET_DEPLOYMENT.rpcUrl;
  const caller = getFlag(args, '--caller') || DEFAULT_CALLER;
  const dryRun = args.includes('--dry-run');
  const createClient = deps.createClient ?? ((cid, url) => new SorobanModuleClient(cid, url));

  if (command === 'verify') {
    const targetId = args[1];
    const reportFile = args[2];
    if (!targetId || targetId.startsWith('--') || !reportFile || reportFile.startsWith('--')) {
      error('Usage: agentlens verify <targetId> <reportFile> [--dry-run] [--caller <G...>] [--contract <C...>] [--rpc <url>]');
      return 2;
    }

    let localSha256: string;
    try {
      localSha256 = computeFileSha256(reportFile);
    } catch (err) {
      error(err instanceof Error ? err.message : String(err));
      return 2;
    }

    const client = createClient(contractId, rpcUrl);
    if (dryRun) {
      const op = client.buildCallOperation('get_attestation', SorobanModuleClient.string(targetId));
      log(JSON.stringify({
        mode: 'dry-run',
        contractId: client.contractId,
        rpcUrl: client.rpcUrl,
        targetId,
        reportFile,
        localSha256,
        operationXdr: op.toXDR('base64'),
      }, null, 2));
      return 0;
    }

    const attestation = await client.getAttestation(caller, targetId);
    if (!attestation) {
      error(`No on-chain attestation found for targetId: ${targetId}`);
      return 1;
    }
    const check = verifyReportHashAgainstAttestation(localSha256, attestation);
    log(JSON.stringify({
      targetId,
      reportFile,
      localSha256,
      onChainHash: check.expectedHash,
      matched: check.matched,
      reason: check.reason ?? null,
      auditor: attestation.auditor ?? null,
      overallScore: attestation.overall_score ?? null,
      revoked: Boolean(attestation.revoked),
    }, null, 2));
    return check.matched ? 0 : 1;
  }

  if (command === 'bond') {
    const targetId = args[1];
    if (!targetId || targetId.startsWith('--')) {
      error('Usage: agentlens bond <targetId> [--dry-run] [--caller <G...>] [--contract <C...>] [--rpc <url>]');
      return 2;
    }
    const client = createClient(contractId, rpcUrl);
    if (dryRun) {
      const op = client.buildCallOperation('is_verified', SorobanModuleClient.string(targetId));
      log(JSON.stringify({
        mode: 'dry-run',
        contractId: client.contractId,
        rpcUrl: client.rpcUrl,
        targetId,
        operationXdr: op.toXDR('base64'),
      }, null, 2));
      return 0;
    }
    const [attestation, verified, totalAudits] = await Promise.all([
      client.getAttestation(caller, targetId),
      client.isVerified(caller, targetId),
      client.getTotalAudits(caller),
    ]);
    log(JSON.stringify({
      contractId: client.contractId,
      targetId,
      verified,
      totalAudits,
      auditor: attestation?.auditor ?? null,
      revoked: Boolean(attestation?.revoked),
      bondStatus: !attestation ? 'unattested' : attestation.revoked ? 'slashed' : 'active',
    }, null, 2));
    return verified ? 0 : 1;
  }

  const targetUrl = args[1] || 'https://sorobanagents.github.io/agentrail/';
  const targetId = args[2] || 'sorobanagents/agentrail';
  const council = new AgentLensCouncil();
  try {
    const report = await council.conductSensoryAudit({
      targetId,
      url: targetUrl,
      gitCommit: 'main',
    });

    log(JSON.stringify(report, null, 2));
    return report.isProductionGrade ? 0 : 1;
  } catch (err) {
    error(`Fatal audit failure: ${err}`);
    return 1;
  }
}

if (require.main === module) {
  runCli(process.argv.slice(2))
    .then((code) => process.exit(code))
    .catch((err) => {
      console.error('Fatal CLI failure:', err);
      process.exit(1);
    });
}
