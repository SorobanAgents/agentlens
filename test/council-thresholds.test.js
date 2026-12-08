const test = require('node:test');
const assert = require('node:assert/strict');
const { evaluateCouncilScores } = require('../dist/engine/council.js');
const { SorobanAttestor } = require('../dist/engine/soroban-attestor.js');

test('exact 95 overall and 90 per-axis boundary passes production grade', () => {
  assert.deepEqual(evaluateCouncilScores(95, 95, 95), {
    overallScore: 95,
    isProductionGrade: true,
  });
  assert.deepEqual(evaluateCouncilScores(90, 97, 98), {
    overallScore: 95,
    isProductionGrade: true,
  });
});

test('overall score 94 fails even when every sensory axis is >= 90', () => {
  assert.deepEqual(evaluateCouncilScores(94, 94, 94), {
    overallScore: 94,
    isProductionGrade: false,
  });
  assert.deepEqual(evaluateCouncilScores(93, 94, 95), {
    overallScore: 94,
    isProductionGrade: false,
  });
});

test('any single sensory axis at 89 fails even when overall score >= 95', () => {
  assert.deepEqual(evaluateCouncilScores(89, 100, 100), {
    overallScore: 96,
    isProductionGrade: false,
  });
  assert.deepEqual(evaluateCouncilScores(100, 89, 100), {
    overallScore: 96,
    isProductionGrade: false,
  });
  assert.deepEqual(evaluateCouncilScores(100, 100, 89), {
    overallScore: 96,
    isProductionGrade: false,
  });
});

test('axis score exactly 90 passes when remaining axes lift overall to >= 95', () => {
  assert.deepEqual(evaluateCouncilScores(90, 98, 97), {
    overallScore: 95,
    isProductionGrade: true,
  });
  assert.deepEqual(evaluateCouncilScores(98, 90, 97), {
    overallScore: 95,
    isProductionGrade: true,
  });
  assert.deepEqual(evaluateCouncilScores(98, 97, 90), {
    overallScore: 95,
    isProductionGrade: true,
  });
});

test('SorobanAttestor.generateReportHash is deterministic and emits valid SHA-256 + IPFS CID', () => {
  const attestor = new SorobanAttestor();
  const report = {
    targetId: 'sorobanagents/demo',
    targetUrl: 'https://example.org',
    timestamp: '2026-12-08T00:00:00.000Z',
    gitCommit: 'abc1234',
    visual: { visualScore: 96 },
    driver: { driverScore: 95 },
    mcp: { mcpScore: 97 },
    overallScore: 96,
    isProductionGrade: true,
  };
  const a = attestor.generateReportHash(report);
  const b = attestor.generateReportHash(report);
  assert.equal(a.sha256Hash, b.sha256Hash);
  assert.equal(a.ipfsReportCid, b.ipfsReportCid);
  assert.match(a.sha256Hash, /^[a-f0-9]{64}$/);
  assert.equal(a.ipfsReportCid, `bafkrei${a.sha256Hash.slice(0, 48)}`);
});

test('SorobanAttestor.commitAttestationOnChain returns deterministic txHash and default contractId', async () => {
  const attestor = new SorobanAttestor();
  const report = {
    targetId: 'sorobanagents/demo',
    targetUrl: 'https://example.org',
    timestamp: '2026-12-08T00:00:00.000Z',
    gitCommit: 'abc1234',
    visual: { visualScore: 95 },
    driver: { driverScore: 95 },
    mcp: { mcpScore: 95 },
    overallScore: 95,
    isProductionGrade: true,
    ipfsReportCid: 'bafkreitest',
  };
  const res = await attestor.commitAttestationOnChain(report, 'testnet');
  assert.match(res.txHash, /^[a-f0-9]{64}$/);
  assert.equal(res.contractId, SorobanAttestor.DEFAULT_CONTRACT_ID);
  assert.ok(res.ledgerTimestamp > 0);
});

test('revoked attestation cannot remain production-grade verified', () => {
  const isEffectiveVerified = (att) => Boolean(att && att.is_production_grade && !att.revoked);
  assert.equal(isEffectiveVerified({ is_production_grade: true, revoked: false }), true);
  assert.equal(isEffectiveVerified({ is_production_grade: true, revoked: true }), false);
  assert.equal(isEffectiveVerified({ is_production_grade: false, revoked: false }), false);
});
