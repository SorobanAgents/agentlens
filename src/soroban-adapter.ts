import * as crypto from "crypto";
import * as fs from "fs";
import {
  Contract,
  Networks,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
  xdr,
} from "@stellar/stellar-sdk";

export const SOROBAN_TESTNET_DEPLOYMENT = {
  repo: "agentlens",
  network: "Stellar Testnet",
  rpcUrl: "https://soroban-testnet.stellar.org",
  networkPassphrase: Networks.TESTNET,
  contractId: "CB2DFWN2BPH5MOGMNUGSMUCOBI5RBVYMHZRZYCTKQTVMOY7WXYBZC4HR",
  tokenAddress: "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
  wasmHashHex: "cf5f8d7936e1d65b124e52872a249bca6b610547506526bea6164935aa300991",
  explorerUrl: "https://stellar.expert/explorer/testnet/contract/CB2DFWN2BPH5MOGMNUGSMUCOBI5RBVYMHZRZYCTKQTVMOY7WXYBZC4HR",
  verifiedTxs: {
    initTx: "2ada28393b95caa5dbd0747e26f8379ac485d3f002989cfc4740e7d966ca8bc0",
    stakeAuditorBondTx: "5ec0539b26b71913b1c0e85b8abec074dfca3edeb35bd26c9be75725d42a86a1",
    recordAttestationTx: "5471b591e81bbfbf51834fba508a742efcf93c9263464d23dbca1ee784d53411",
  },
} as const;

export interface OnChainAttestation {
  target_id?: string;
  auditor?: string;
  overall_score?: number;
  is_production_grade?: boolean;
  revoked?: boolean;
  report_hash?: string | Uint8Array | Buffer;
  ipfs_report_cid?: string;
  [key: string]: unknown;
}

export function computeFileSha256(filePath: string): string {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Report file not found: ${filePath}`);
  }
  const data = fs.readFileSync(filePath);
  return crypto.createHash("sha256").update(data).digest("hex");
}

export function extractAttestationHashHex(attestation: OnChainAttestation): string | null {
  const raw = attestation.report_hash;
  if (typeof raw === "string" && raw.trim().length > 0) {
    return raw.trim().toLowerCase().replace(/^0x/, "");
  }
  if (raw instanceof Uint8Array || Buffer.isBuffer(raw)) {
    return Buffer.from(raw).toString("hex").toLowerCase();
  }
  if (typeof attestation.ipfs_report_cid === "string" && attestation.ipfs_report_cid.startsWith("bafkrei")) {
    return attestation.ipfs_report_cid.slice("bafkrei".length).toLowerCase();
  }
  return null;
}

export function verifyReportHashAgainstAttestation(
  localSha256Hex: string,
  attestation: OnChainAttestation
): { matched: boolean; expectedHash: string | null; reason?: string } {
  if (attestation.revoked) {
    return { matched: false, expectedHash: extractAttestationHashHex(attestation), reason: "attestation_revoked" };
  }
  const expected = extractAttestationHashHex(attestation);
  if (!expected) {
    return { matched: false, expectedHash: null, reason: "missing_onchain_hash" };
  }
  const normalizedLocal = localSha256Hex.trim().toLowerCase().replace(/^0x/, "");
  const matched =
    expected.length === 64
      ? normalizedLocal === expected
      : normalizedLocal.startsWith(expected);
  return {
    matched,
    expectedHash: expected,
    reason: matched ? undefined : "hash_mismatch",
  };
}

export class SorobanModuleClient {
  public readonly server: rpc.Server;
  public readonly contract: Contract;
  public readonly contractId: string;
  public readonly rpcUrl: string;
  public readonly networkPassphrase: string;

  constructor(
    contractId: string = SOROBAN_TESTNET_DEPLOYMENT.contractId,
    rpcUrl: string = SOROBAN_TESTNET_DEPLOYMENT.rpcUrl,
    networkPassphrase: string = SOROBAN_TESTNET_DEPLOYMENT.networkPassphrase
  ) {
    this.contractId = contractId;
    this.rpcUrl = rpcUrl;
    this.server = new rpc.Server(rpcUrl);
    this.contract = new Contract(contractId);
    this.networkPassphrase = networkPassphrase;
  }

  public buildCallOperation(method: string, ...args: xdr.ScVal[]): xdr.Operation {
    return this.contract.call(method, ...args);
  }

  public async simulateRead<T = unknown>(
    callerPublicKey: string,
    method: string,
    ...args: xdr.ScVal[]
  ): Promise<T> {
    const account = await this.server.getAccount(callerPublicKey);
    const tx = new TransactionBuilder(account, {
      fee: "100000",
      networkPassphrase: this.networkPassphrase,
    })
      .addOperation(this.contract.call(method, ...args))
      .setTimeout(30)
      .build();

    const sim = await this.server.simulateTransaction(tx);
    if (rpc.Api.isSimulationError(sim)) {
      throw new Error(`Soroban simulation failed for ${method}: ${sim.error}`);
    }
    const retval = sim.result?.retval;
    return (retval ? scValToNative(retval) : undefined) as T;
  }

  public async getAttestation(
    callerPublicKey: string,
    targetId: string
  ): Promise<OnChainAttestation | null> {
    const res = await this.simulateRead<OnChainAttestation | null | undefined>(
      callerPublicKey,
      "get_attestation",
      SorobanModuleClient.string(targetId)
    );
    return res ?? null;
  }

  public async isVerified(callerPublicKey: string, targetId: string): Promise<boolean> {
    const res = await this.simulateRead<boolean>(
      callerPublicKey,
      "is_verified",
      SorobanModuleClient.string(targetId)
    );
    return Boolean(res);
  }

  public async getTotalAudits(callerPublicKey: string): Promise<number> {
    const res = await this.simulateRead<number>(callerPublicKey, "get_total_audits");
    return Number(res ?? 0);
  }

  public static address(addr: string): xdr.ScVal {
    return nativeToScVal(addr, { type: "address" });
  }

  public static string(val: string): xdr.ScVal {
    return nativeToScVal(val, { type: "string" });
  }
}
