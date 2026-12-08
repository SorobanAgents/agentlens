const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { runCli } = require('../dist/cli/agentlens-cli.js');
const { SorobanModuleClient, SOROBAN_TESTNET_DEPLOYMENT } = require('../dist/soroban-adapter.js');

function makeTempReport(content) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agentlens-test-'));
  const file = path.join(dir, 'report.json');
  fs.writeFileSync(file, content, 'utf8');
  return { dir, file, sha256: crypto.createHash('sha256').update(content).digest('hex') };
}

test('verify --dry-run computes local SHA-256 and builds Soroban XDR', async () => {
  const { file, sha256 } = makeTempReport('{"score":97}');
  const logs = [];
  const code = await runCli(['verify', 'demo/app', file, '--dry-run'], {
    log: (m) => logs.push(m),
  });
  assert.equal(code, 0);
  const out = JSON.parse(logs.join('\n'));
  assert.equal(out.mode, 'dry-run');
  assert.equal(out.localSha256, sha256);
  assert.equal(out.contractId, SOROBAN_TESTNET_DEPLOYMENT.contractId);
  assert.ok(out.operationXdr.length > 20);
});

test('verify succeeds when local SHA-256 matches on-chain attestation', async () => {
  const { file, sha256 } = makeTempReport('{"target":"demo","score":98}');
  const logs = [];
  const code = await runCli(['verify', 'demo/app', file], {
    log: (m) => logs.push(m),
    createClient: (cid, url) => {
      const real = new SorobanModuleClient(cid, url);
      return {
        contractId: cid,
        rpcUrl: url,
        buildCallOperation: (...a) => real.buildCallOperation(...a),
        getAttestation: async () => ({
          target_id: 'demo/app',
          auditor: 'GAUDITOR123',
          overall_score: 98,
          revoked: false,
          report_hash: sha256,
        }),
        isVerified: async () => true,
        getTotalAudits: async () => 5,
      };
    },
  });
  assert.equal(code, 0);
  const out = JSON.parse(logs.join('\n'));
  assert.equal(out.matched, true);
  assert.equal(out.onChainHash, sha256);
});

test('verify fails with exit code 1 on SHA-256 mismatch', async () => {
  const { file } = makeTempReport('{"tampered":true}');
  const logs = [];
  const code = await runCli(['verify', 'demo/app', file], {
    log: (m) => logs.push(m),
    createClient: (cid, url) => ({
      contractId: cid,
      rpcUrl: url,
      buildCallOperation: () => { throw new Error('unused'); },
      getAttestation: async () => ({
        target_id: 'demo/app',
        revoked: false,
        report_hash: '0'.repeat(64),
      }),
      isVerified: async () => true,
      getTotalAudits: async () => 1,
    }),
  });
  assert.equal(code, 1);
  const out = JSON.parse(logs.join('\n'));
  assert.equal(out.matched, false);
  assert.equal(out.reason, 'hash_mismatch');
});

test('verify rejects revoked attestation even if SHA-256 matches', async () => {
  const { file, sha256 } = makeTempReport('{"revoked":true}');
  const logs = [];
  const code = await runCli(['verify', 'demo/app', file], {
    log: (m) => logs.push(m),
    createClient: (cid, url) => ({
      contractId: cid,
      rpcUrl: url,
      buildCallOperation: () => { throw new Error('unused'); },
      getAttestation: async () => ({
        target_id: 'demo/app',
        revoked: true,
        report_hash: sha256,
      }),
      isVerified: async () => false,
      getTotalAudits: async () => 1,
    }),
  });
  assert.equal(code, 1);
  const out = JSON.parse(logs.join('\n'));
  assert.equal(out.matched, false);
  assert.equal(out.reason, 'attestation_revoked');
});

test('verify returns exit code 2 when report file does not exist', async () => {
  const errs = [];
  const code = await runCli(['verify', 'demo/app', '/nonexistent/report.json'], {
    error: (m) => errs.push(m),
  });
  assert.equal(code, 2);
  assert.match(errs.join('\n'), /Report file not found/);
});

test('bond subcommand reports active auditor bond status', async () => {
  const logs = [];
  const code = await runCli(['bond', 'demo/app'], {
    log: (m) => logs.push(m),
    createClient: (cid, url) => ({
      contractId: cid,
      rpcUrl: url,
      buildCallOperation: () => { throw new Error('unused'); },
      getAttestation: async () => ({ auditor: 'GAUDITOR123', revoked: false }),
      isVerified: async () => true,
      getTotalAudits: async () => 7,
    }),
  });
  assert.equal(code, 0);
  const out = JSON.parse(logs.join('\n'));
  assert.equal(out.verified, true);
  assert.equal(out.bondStatus, 'active');
  assert.equal(out.totalAudits, 7);
});
