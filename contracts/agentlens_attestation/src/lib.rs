#![no_std]
use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, token, Address, BytesN,
    Env, String, Vec,
};

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum LensError {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    InvalidScore = 3,
    InsufficientAuditorBond = 4,
    ZeroDigest = 5,
    AuditorNotFound = 6,
    AttestationNotFound = 7,
    Unauthorized = 8,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct AuditAttestation {
    pub target_id: String,
    pub target_url: String,
    pub repo_commit: String,
    pub visual_score: u32,
    pub driver_score: u32,
    pub mcp_score: u32,
    pub overall_score: u32,
    pub auditor_council: Address,
    pub ipfs_report_cid: String,
    pub report_sha256: BytesN<32>,
    pub timestamp: u64,
    pub is_production_grade: bool,
    pub revoked: bool,
}

#[contracttype]
pub enum DataKey {
    Admin,
    Token,
    Treasury,
    MinAuditorBond,
    AuditorBond(Address),
    Attestation(String),
    TargetList,
    TotalAudits,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct AuditAttestedEvent {
    pub target_id: String,
    pub overall_score: u32,
    pub is_production_grade: bool,
    pub report_sha256: BytesN<32>,
}

#[contract]
pub struct AgentLensAttestationContract;

#[contractimpl]
impl AgentLensAttestationContract {
    pub fn initialize(
        env: Env,
        admin: Address,
        token: Address,
        treasury: Address,
        min_auditor_bond: i128,
    ) -> Result<(), LensError> {
        if env.storage().instance().has(&DataKey::Admin) {
            return Err(LensError::AlreadyInitialized);
        }
        admin.require_auth();
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::Token, &token);
        env.storage().instance().set(&DataKey::Treasury, &treasury);
        env.storage()
            .instance()
            .set(&DataKey::MinAuditorBond, &min_auditor_bond);
        env.storage().instance().set(&DataKey::TotalAudits, &0u32);
        let empty: Vec<String> = Vec::new(&env);
        env.storage().instance().set(&DataKey::TargetList, &empty);
        Ok(())
    }

    /// Locks real SAC collateral from an auditor before they can certify production grade audits.
    pub fn stake_auditor_bond(
        env: Env,
        auditor: Address,
        bond_stroops: i128,
    ) -> Result<i128, LensError> {
        auditor.require_auth();
        let token_addr: Address = env
            .storage()
            .instance()
            .get(&DataKey::Token)
            .ok_or(LensError::NotInitialized)?;
        let min_bond: i128 = env
            .storage()
            .instance()
            .get(&DataKey::MinAuditorBond)
            .unwrap_or(0);

        let current: i128 = env
            .storage()
            .persistent()
            .get(&DataKey::AuditorBond(auditor.clone()))
            .unwrap_or(0);
        let new_bond = current + bond_stroops;
        if bond_stroops <= 0 || new_bond < min_bond {
            return Err(LensError::InsufficientAuditorBond);
        }

        token::Client::new(&env, &token_addr).transfer(
            &auditor,
            &env.current_contract_address(),
            &bond_stroops,
        );
        env.storage()
            .persistent()
            .set(&DataKey::AuditorBond(auditor), &new_bond);
        Ok(new_bond)
    }

    /// Records a stake-backed SHA-256 verified Sensory Council audit attestation.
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
        report_sha256: BytesN<32>,
    ) -> Result<AuditAttestation, LensError> {
        auditor.require_auth();

        let min_bond: i128 = env
            .storage()
            .instance()
            .get(&DataKey::MinAuditorBond)
            .ok_or(LensError::NotInitialized)?;
        let bond: i128 = env
            .storage()
            .persistent()
            .get(&DataKey::AuditorBond(auditor.clone()))
            .unwrap_or(0);
        if bond < min_bond {
            return Err(LensError::InsufficientAuditorBond);
        }

        if visual_score > 100 || driver_score > 100 || mcp_score > 100 {
            return Err(LensError::InvalidScore);
        }
        if report_sha256 == BytesN::from_array(&env, &[0u8; 32]) {
            return Err(LensError::ZeroDigest);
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
            report_sha256: report_sha256.clone(),
            timestamp: env.ledger().timestamp(),
            is_production_grade: is_prod,
            revoked: false,
        };

        env.storage()
            .persistent()
            .set(&DataKey::Attestation(target_id.clone()), &attestation);

        let mut targets: Vec<String> = env
            .storage()
            .instance()
            .get(&DataKey::TargetList)
            .unwrap_or(Vec::new(&env));
        if !targets.contains(&target_id) {
            targets.push_back(target_id.clone());
            env.storage().instance().set(&DataKey::TargetList, &targets);
        }

        let count: u32 = env.storage().instance().get(&DataKey::TotalAudits).unwrap_or(0);
        env.storage()
            .instance()
            .set(&DataKey::TotalAudits, &(count + 1));

        AuditAttestedEvent {
            target_id,
            overall_score: overall,
            is_production_grade: is_prod,
            report_sha256,
        }
        .publish(&env);

        Ok(attestation)
    }

    /// Slashes a dishonest auditor's SAC bond to treasury and revokes the fraudulent attestation.
    pub fn slash_fraudulent_audit(
        env: Env,
        admin: Address,
        target_id: String,
    ) -> Result<i128, LensError> {
        admin.require_auth();
        let stored_admin: Address = env
            .storage()
            .instance()
            .get(&DataKey::Admin)
            .ok_or(LensError::NotInitialized)?;
        if admin != stored_admin {
            return Err(LensError::Unauthorized);
        }

        let mut att: AuditAttestation = env
            .storage()
            .persistent()
            .get(&DataKey::Attestation(target_id.clone()))
            .ok_or(LensError::AttestationNotFound)?;

        att.revoked = true;
        att.is_production_grade = false;
        env.storage()
            .persistent()
            .set(&DataKey::Attestation(target_id), &att);

        let bond: i128 = env
            .storage()
            .persistent()
            .get(&DataKey::AuditorBond(att.auditor_council.clone()))
            .unwrap_or(0);
        if bond <= 0 {
            return Err(LensError::AuditorNotFound);
        }

        env.storage()
            .persistent()
            .set(&DataKey::AuditorBond(att.auditor_council), &0i128);

        let token_addr: Address = env
            .storage()
            .instance()
            .get(&DataKey::Token)
            .ok_or(LensError::NotInitialized)?;
        let treasury: Address = env
            .storage()
            .instance()
            .get(&DataKey::Treasury)
            .ok_or(LensError::NotInitialized)?;

        token::Client::new(&env, &token_addr).transfer(
            &env.current_contract_address(),
            &treasury,
            &bond,
        );
        Ok(bond)
    }

    pub fn get_attestation(env: Env, target_id: String) -> Option<AuditAttestation> {
        env.storage()
            .persistent()
            .get(&DataKey::Attestation(target_id))
    }

    pub fn is_verified(env: Env, target_id: String) -> bool {
        match env
            .storage()
            .persistent()
            .get::<DataKey, AuditAttestation>(&DataKey::Attestation(target_id))
        {
            Some(a) => a.is_production_grade && !a.revoked,
            None => false,
        }
    }

    pub fn get_total_audits(env: Env) -> u32 {
        env.storage().instance().get(&DataKey::TotalAudits).unwrap_or(0)
    }
}

mod test;
