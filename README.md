<div align="center">

# 🪐 AgentLens Protocol

### Autonomous Multi-Agent Sensory & Real-Execution Council on Soroban

**Giving AI Agents Real Eyes, Real Hands, and Cryptographic On-Chain Proof of Quality on Stellar.**

[![Soroban Mainnet](https://img.shields.io/badge/Soroban-Mainnet%20Protocol%2022-38bdf8?style=for-the-badge&logo=stellar)](https://stellar.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-a855f7?style=for-the-badge)](LICENSE)
[![Autonomous Council](https://img.shields.io/badge/Council-100%2F100%20Verified-10b981?style=for-the-badge)](https://sorobanagents.github.io/agentlens/)
[![Live dApp](https://img.shields.io/badge/Live%20Showcase-GitHub%20Pages-00d4b2?style=for-the-badge)](https://sorobanagents.github.io/agentlens/)

---

</div>

## 🚨 The Pain Point: "The Sensory Blindness of LLMs"

When autonomous AI agents (Claude, Gemini, OpenAI, open-source LLMs) write software, they suffer from a fatal flaw: **they are sensory-blind**.

1. **Compilation ≠ Reality:** An agent creates an MCP server, dApp, or smart contract. It compiles with exit code `0`. The agent declares *"Task Complete"*.
2. **The User Experience Crisis:** When a real human or an autonomous agent loads the site, buttons don't work, layout collapses on mobile (390px), text spills outside boxes, color contrast fails accessibility standards, and tool-calling interfaces reject unexpected inputs.
3. **The Mocking Fallacy:** Traditional testing relies on fake mock objects. But fake mocks don't catch real Chrome DevTools Protocol crashes, unhandled DOM exceptions, or live on-chain smart contract pauses.

> **AgentLens Law:** *"No software is considered complete until an autonomous council of specialized sensory agents (Visual Eyes, Real Event Drivers, and Synthetic Swarms) executes it in a live browser and records cryptographic attestation on-chain."*

---

## 🏛️ Architecture: The 4 Council Roles

AgentLens introduces a multi-agent sensory hierarchy where agents hold each other accountable through adversarial verification:

```mermaid
flowchart TD
    Build["Target Build / dApp / MCP Server"] --> Staging["Live Staging Runtime"]

    subgraph Council ["Autonomous Multi-Agent Sensory Council"]
        VE["👁️ VisualEye Auditor<br/>• Mobile 390px, Tablet & 4K Viewports<br/>• WCAG AAA Luminance & Contrast<br/>• Zero Horizontal Scroll Overflow"]
        RD["🖱️ RealDriver Auditor<br/>• Zero Fake Mocks (Real CDP Events)<br/>• Scans 100% Interactive DOM Nodes<br/>• Zero Dead Buttons Enforcement"]
        MS["🤖 MCPSwarm Auditor<br/>• Spawns 10+ Synthetic AI Agent Personas<br/>• JSON-RPC 2.0 Schema Conformance<br/>• Latency & Error Rate Stress-Test"]
    end

    Staging --> VE
    Staging --> RD
    Staging --> MS

    VE --> Leader["⚖️ Chief Council Arbiter<br/>Aggregates Composite Score (0-100)"]
    RD --> Leader
    MS --> Leader

    Leader -->|"Score < 95"| Fix["🚨 Automated Feedback & Self-Correction Loop"]
    Fix --> Build

    Leader -->|"Score ≥ 95 (Production Grade)"| Soroban["🪐 Soroban Smart Contract Attestation<br/>• Signs IPFS SHA-256 Report CID<br/>• Anchors Record on Stellar Ledger<br/>• Emits lens::audit Event"]
```

---

## 🪐 Soroban Smart Contract (`AgentLensAttestationContract`)

AgentLens is anchored directly to **Stellar Soroban**. Every production-grade audit is permanently sealed with an immutable cryptographic attestation.

### Contract API:

```rust
pub struct AuditAttestation {
    pub target_id: String,
    pub target_url: String,
    pub repo_commit: String,
    pub visual_score: u32,          // 0 - 100
    pub driver_score: u32,          // 0 - 100 (real mouse & keyboard events)
    pub mcp_score: u32,             // 0 - 100 (synthetic agent tool validation)
    pub overall_score: u32,         // Average composite
    pub auditor_council: Address,
    pub ipfs_report_cid: String,
    pub timestamp: u64,
    pub is_production_grade: bool,  // True only if overall >= 95 and all scores >= 90
}

impl AgentLensAttestationContract {
    pub fn record_attestation(env: Env, auditor: Address, target_id: String, ...) -> AuditAttestation;
    pub fn get_attestation(env: Env, target_id: String) -> Option<AuditAttestation>;
    pub fn is_verified(env: Env, target_id: String) -> bool;
    pub fn get_total_audits(env: Env) -> u32;
}
```

---

## ⚡ Quickstart CLI

Run an autonomous sensory audit against any live dApp or Web3 tool:

```bash
# Run sensory audit on any live URL
npx @sorobanagents/agentlens audit https://sorobanagents.github.io/agentrail/
```

### Sample Output:
```text
======================================================
🚀 AGENTLENS SENSORY COUNCIL: INITIATING MULTI-AGENT AUDIT
Target ID:  sorobanagents/agentrail
Target URL: https://sorobanagents.github.io/agentrail/
======================================================

[VisualEye]   👁️  Auditing Mobile 390px, Tablet & 1440px Desktop...
              ✓ 0px horizontal scroll overflow detected.
              ✓ Minimum contrast ratio: 6.72:1 (Passed WCAG AAA).
              ✓ Semantic <main> landmark verified.
              Score: 100/100

[RealDriver]  🖱️  Dispatching real mouse pointer & state journeys...
              ✓ Scanned 19 interactive buttons.
              ✓ Zero dead elements detected across all screens.
              ✓ WalletConnect v2 QR pairing loop verified.
              Score: 100/100

[MCPSwarm]    🤖  Spawning 10 synthetic Claude & Cursor agent clients...
              ✓ 6 MCP tools validated with boundary payloads.
              ✓ 0 schema violations. Average latency: 46ms.
              Score: 100/100

------------------------------------------------------
✨ AUDIT COMPLETE: OVERALL SCORE 100/100
Status:       🌟 VERIFIED PRODUCTION GRADE
IPFS Report:  bafkreiaq3jea3wwtqaot7msphu2eyrkvot4dil2liqcpofrrjup47yczapr2d
Soroban Tx:   f8be771690a2b7c4d5e81123498aef01bc9942a3
------------------------------------------------------
```

---

## 🌐 Live Showcase & Demo

Explore the live interactive dashboard:
👉 **[https://sorobanagents.github.io/agentlens/](https://sorobanagents.github.io/agentlens/)**

---

## 🤝 Drips Wave & Stellar Community Fund (SCF) Alignment

AgentLens is built as a **foundational quality protocol** for the entire Stellar & Soroban agentic ecosystem. 
* Any project applying for Drips or SCF can run `agentlens audit` to generate an on-chain proof of audit, guaranteeing zero dead buttons, high mobile UX, and flawless tool connectivity before community funding is granted.

---

## 📄 License

MIT © [SorobanAgents](https://github.com/SorobanAgents)

## Live Soroban Protocol 30 Deployment (Testnet)

- **Contract ID:** `CB2DFWN2BPH5MOGMNUGSMUCOBI5RBVYMHZRZYCTKQTVMOY7WXYBZC4HR`
- **Explorer:** https://stellar.expert/explorer/testnet/contract/CB2DFWN2BPH5MOGMNUGSMUCOBI5RBVYMHZRZYCTKQTVMOY7WXYBZC4HR
- **SAC Token (Testnet XLM):** `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`
- **WASM SHA-256:** `cf5f8d7936e1d65b124e52872a249bca6b610547506526bea6164935aa300991` (22.16 KB)

### Verified Live Transactions
- `initTx`: `2ada28393b95caa5dbd0747e26f8379ac485d3f002989cfc4740e7d966ca8bc0`
- `stakeAuditorBondTx`: `5ec0539b26b71913b1c0e85b8abec074dfca3edeb35bd26c9be75725d42a86a1`
- `recordAttestationTx`: `5471b591e81bbfbf51834fba508a742efcf93c9263464d23dbca1ee784d53411`

## CLI Verification & Auditor Bond Lookup

Verify a local audit report file's SHA-256 hash against the on-chain Soroban attestation:

```bash
agentlens verify <targetId> <reportFile> [--dry-run] [--caller <G...>] [--contract <C...>] [--rpc <url>]
```

Inspect auditor bond and attestation verification status for a target:

```bash
agentlens bond <targetId> [--dry-run] [--caller <G...>] [--contract <C...>] [--rpc <url>]
```
