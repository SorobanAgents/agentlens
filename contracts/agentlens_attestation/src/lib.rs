#![no_std]
use soroban_sdk::{
    contract, contractimpl, contracttype, symbol_short, Address, Env, String, Symbol, Vec,
};

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct AuditAttestation {
    pub target_id: String,
    pub target_url: String,
    pub repo_commit: String,
    pub visual_score: u32,      // 0 - 100
    pub driver_score: u32,      // 0 - 100 (real mouse/keyboard clicks)
    pub mcp_score: u32,         // 0 - 100 (synthetic agent tool validation)
    pub overall_score: u32,     // Average / composite score
    pub auditor_council: Address,
    pub ipfs_report_cid: String,
    pub timestamp: u64,
    pub is_production_grade: bool, // True if overall >= 95 and all scores >= 90
}

#[contracttype]
pub enum DataKey {
    Admin,
    Attestation(String),
    TargetList,
    TotalAudits,
}

#[contract]
pub struct AgentLensAttestationContract;

#[contractimpl]
impl AgentLensAttestationContract {
    /// Initialize the AgentLens Attestation contract with an admin council address.
    pub fn initialize(env: Env, admin: Address) {
        if env.storage().instance().has(&DataKey::Admin) {
            panic!("Contract is already initialized");
        }
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::TotalAudits, &0u32);
        
        let empty_list: Vec<String> = Vec::new(&env);
        env.storage().instance().set(&DataKey::TargetList, &empty_list);
    }

    /// Record a verified Multi-Agent Sensory Council audit attestation.
    pub fn record_attestation(
        env: Env,
        auditor: Address,
        target_id: String,
        target_url: String,
        repo_commit: String,
        visual_score: u32,
        driver_score: u32,
        mcp_score: u32,
        ipfs_report_cid: String,
    ) -> AuditAttestation {
        auditor.require_auth();

        if visual_score > 100 || driver_score > 100 || mcp_score > 100 {
            panic!("Scores must be between 0 and 100");
        }

        let overall = (visual_score + driver_score + mcp_score) / 3;
        let is_prod = overall >= 95 && visual_score >= 90 && driver_score >= 90 && mcp_score >= 90;

        let attestation = AuditAttestation {
            target_id: target_id.clone(),
            target_url,
            repo_commit,
            visual_score,
            driver_score,
            mcp_score,
            overall_score: overall,
            auditor_council: auditor,
            ipfs_report_cid,
            timestamp: env.ledger().timestamp(),
            is_production_grade: is_prod,
        };

        // Store attestation keyed by target_id
        env.storage().persistent().set(&DataKey::Attestation(target_id.clone()), &attestation);

        // Update target registry if new
        let mut targets: Vec<String> = env
            .storage()
            .instance()
            .get(&DataKey::TargetList)
            .unwrap_or(Vec::new(&env));
        
        let mut exists = false;
        for t in targets.iter() {
            if t == target_id {
                exists = true;
                break;
            }
        }
        if !exists {
            targets.push_back(target_id);
            env.storage().instance().set(&DataKey::TargetList, &targets);
        }

        // Increment audit counter
        let count: u32 = env.storage().instance().get(&DataKey::TotalAudits).unwrap_or(0);
        env.storage().instance().set(&DataKey::TotalAudits, &(count + 1));

        // Emit on-chain audit event
        env.events().publish(
            (symbol_short!("lens"), symbol_short!("audit")),
            attestation.clone(),
        );

        attestation
    }

    /// Retrieve an attestation for a target
    pub fn get_attestation(env: Env, target_id: String) -> Option<AuditAttestation> {
        env.storage().persistent().get(&DataKey::Attestation(target_id))
    }

    /// Check if a target has achieved Verified Production Grade status
    pub fn is_verified(env: Env, target_id: String) -> bool {
        match env.storage().persistent().get::<DataKey, AuditAttestation>(&DataKey::Attestation(target_id)) {
            Some(a) => a.is_production_grade,
            None => false,
        }
    }

    /// Get total number of audits conducted by AgentLens
    pub fn get_total_audits(env: Env) -> u32 {
        env.storage().instance().get(&DataKey::TotalAudits).unwrap_or(0)
    }
}

mod test;
