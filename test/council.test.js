const test = require('node:test');
const assert = require('node:assert/strict');
const {
  AgentLensCouncil,
  SOROBAN_TESTNET_DEPLOYMENT,
  SorobanModuleClient,
  VisualEyeAuditor,
  RealDriverAuditor,
  MCPSwarmAuditor,
  SorobanAttestor,
} = require('../dist/index.js');

test('exports AgentLensCouncil and auditor classes from dist/index.js', () => {
  assert.equal(typeof AgentLensCouncil, 'function');
  assert.equal(typeof VisualEyeAuditor, 'function');
  assert.equal(typeof RealDriverAuditor, 'function');
  assert.equal(typeof MCPSwarmAuditor, 'function');
  assert.equal(typeof SorobanAttestor, 'function');
  const council = new AgentLensCouncil();
  assert.equal(typeof council.conductSensoryAudit, 'function');
});

test('exports valid SOROBAN_TESTNET_DEPLOYMENT metadata', () => {
  assert.equal(SOROBAN_TESTNET_DEPLOYMENT.repo, 'agentlens');
  assert.equal(SOROBAN_TESTNET_DEPLOYMENT.network, 'Stellar Testnet');
  assert.match(SOROBAN_TESTNET_DEPLOYMENT.contractId, /^C[A-Z2-7]{55}$/);
  assert.match(SOROBAN_TESTNET_DEPLOYMENT.tokenAddress, /^C[A-Z2-7]{55}$/);
  assert.ok(SOROBAN_TESTNET_DEPLOYMENT.rpcUrl.startsWith('https://'));
  assert.ok(SOROBAN_TESTNET_DEPLOYMENT.verifiedTxs.initTx);
});

test('SorobanModuleClient initializes with default testnet deployment', () => {
  const client = new SorobanModuleClient();
  assert.equal(client.contract.contractId(), SOROBAN_TESTNET_DEPLOYMENT.contractId);
  assert.equal(client.networkPassphrase, SOROBAN_TESTNET_DEPLOYMENT.networkPassphrase);
  assert.equal(typeof client.buildCallOperation, 'function');
});
