#![cfg(test)]

use super::*;
use soroban_sdk::{
    testutils::Address as _,
    token::StellarAssetClient,
    Env, String,
};

#[test]
fn test_stake_backed_agentlens_audit_and_slash() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let treasury = Address::generate(&env);
    let auditor = Address::generate(&env);

    let sac = env.register_stellar_asset_contract_v2(admin.clone());
    let sac_admin = StellarAssetClient::new(&env, &sac.address());
    let token_client = token::Client::new(&env, &sac.address());
    sac_admin.mint(&auditor, &100_000_000);

    let contract_id = env.register(AgentLensAttestationContract, ());
    let client = AgentLensAttestationContractClient::new(&env, &contract_id);
    client.initialize(&admin, &sac.address(), &treasury, &25_000_000);

    let bond = client.stake_auditor_bond(&auditor, &50_000_000);
    assert_eq!(bond, 50_000_000);
    assert_eq!(token_client.balance(&contract_id), 50_000_000);

    let target = String::from_str(&env, "agentrail-v0.2");
    let report_sha = BytesN::from_array(&env, &[42u8; 32]);
    let att = client.record_attestation(
        &auditor,
        &target,
        &String::from_str(&env, "https://github.com/SorobanAgents/agentrail"),
        &String::from_str(&env, "abaaf40"),
        &98u32,
        &96u32,
        &97u32,
        &String::from_str(&env, "bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi"),
        &report_sha,
    );
    assert!(att.is_production_grade);
    assert!(client.is_verified(&target));

    let slashed = client.slash_fraudulent_audit(&admin, &target);
    assert_eq!(slashed, 50_000_000);
    assert_eq!(token_client.balance(&treasury), 50_000_000);
    assert!(!client.is_verified(&target));
}

#[test]
#[should_panic(expected = "Error(Contract, #4)")]
fn test_unbonded_auditor_cannot_attest() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let treasury = Address::generate(&env);
    let auditor = Address::generate(&env);
    let sac = env.register_stellar_asset_contract_v2(admin.clone());

    let contract_id = env.register(AgentLensAttestationContract, ());
    let client = AgentLensAttestationContractClient::new(&env, &contract_id);
    client.initialize(&admin, &sac.address(), &treasury, &25_000_000);

    client.record_attestation(
        &auditor,
        &String::from_str(&env, "fake-target"),
        &String::from_str(&env, "https://example.com"),
        &String::from_str(&env, "0000"),
        &99u32,
        &99u32,
        &99u32,
        &String::from_str(&env, "cid"),
        &BytesN::from_array(&env, &[1u8; 32]),
    );
}
