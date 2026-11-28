#!/usr/bin/env node

import { AgentLensCouncil } from '../engine/council.js';

async function main() {
  const args = process.argv.slice(2);
  const command = args[0] || 'audit';
  const targetUrl = args[1] || 'https://sorobanagents.github.io/agentrail/';
  const targetId = args[2] || 'sorobanagents/agentrail';

  if (command === '--help' || command === '-h') {
    console.log(`
AgentLens CLI - Autonomous Sensory & Real-Execution Council on Soroban

Usage:
  agentlens audit <target-url> [target-id]
  agentlens verify <target-id>

Options:
  --help, -h    Show this help message
  --version, -v Show version
    `);
    process.exit(0);
  }

  const council = new AgentLensCouncil();
  try {
    const report = await council.conductSensoryAudit({
      targetId,
      url: targetUrl,
      gitCommit: 'main',
    });

    console.log(JSON.stringify(report, null, 2));
    process.exit(report.isProductionGrade ? 0 : 1);
  } catch (err) {
    console.error('Fatal audit failure:', err);
    process.exit(1);
  }
}

main();
