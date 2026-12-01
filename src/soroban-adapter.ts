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
  "initTx": "2ada28393b95caa5dbd0747e26f8379ac485d3f002989cfc4740e7d966ca8bc0",
  "stakeAuditorBondTx": "5ec0539b26b71913b1c0e85b8abec074dfca3edeb35bd26c9be75725d42a86a1",
  "recordAttestationTx": "5471b591e81bbfbf51834fba508a742efcf93c9263464d23dbca1ee784d53411"
},
} as const;

export class SorobanModuleClient {
  public readonly server: rpc.Server;
  public readonly contract: Contract;
  public readonly networkPassphrase: string;

  constructor(
    contractId: string = SOROBAN_TESTNET_DEPLOYMENT.contractId,
    rpcUrl: string = SOROBAN_TESTNET_DEPLOYMENT.rpcUrl,
    networkPassphrase: string = SOROBAN_TESTNET_DEPLOYMENT.networkPassphrase
  ) {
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

  public static address(addr: string): xdr.ScVal {
    return nativeToScVal(addr, { type: "address" });
  }
}
