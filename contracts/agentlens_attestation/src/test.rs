#![cfg(test)]

use super::*;
use soroban_sdk::{testutils::Address as _, Address, Env, String};

#[test]
fn test_agentlens_attestation_flow() {
    let env = Env::default();
    env.mock_all_auths();

    let contract_id = env.register_contract(None, AgentLensAttestationContract);
    let client = AgentLensAttestationContractClient::new(&env, &contract_id);

    let admin = Address::generate(&env);
    client.initialize(&admin);

    let auditor = Address::generate(&env);
    let target_id = String::from_str(&env, "sorobanagents/agentrail");
    let target_url = String::from_str(&env, "https://sorobanagents.github.io/agentrail/");
    let commit = String::from_str(&env, "6112a47");
    let ipfs_cid = String::from_str(&env, "QmAgentLensProof7721839abcdef");

    // 1. Submit high-quality audit (100, 100, 100)
    let attestation = client.record_attestation(
        &auditor,
        &target_id,
        &target_url,
        &commit,
        &100,
        &100,
        &100,
        &ipfs_cid,
    );

    assert_eq!(attestation.overall_score, 100);
    assert_eq!(attestation.is_production_grade, true);

    // 2. Query attestation
    let stored = client.get_attestation(&target_id).unwrap();
    assert_eq!(stored.overall_score, 100);
    assert_eq!(stored.is_production_grade, true);

    // 3. Verify on-chain query
    assert_eq!(client.is_verified(&target_id), true);
    assert_eq!(client.get_total_audits(), 1);
}
