// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Script} from "forge-std/Script.sol";
import {DoomsdayClock} from "../src/DoomsdayClock.sol";
import {BunkerVault} from "../src/BunkerVault.sol";

/// Deploys the Clock and one Bunker per Variant on Hedera testnet, binds them, and records the
/// addresses in deployments/hedera-testnet.json. Association and funding happen afterwards
/// (they call HTS, which a local simulation can't run): see ops/src/live-check.ts.
///
///   set -a; . ../.env; . ../.env.accounts; set +a
///   forge script script/Deploy.s.sol --rpc-url hedera_testnet --broadcast --slow
contract Deploy is Script {
    // SaucerSwap V2 on Hedera testnet: https://docs.saucerswap.finance/developers/contracts
    address internal constant ROUTER = 0x0000000000000000000000000000000000159398; // 0.0.1414040
    address internal constant POOL = 0x914B98992d7eD602D1f5d9084ECe8160Fc0e741a; // 0.0.9283328
    address internal constant USDC = 0x0000000000000000000000000000000000001549; // 0.0.5449
    address internal constant WHBAR = 0x0000000000000000000000000000000000003aD2; // 0.0.15058
    uint24 internal constant POOL_FEE = 3000;

    // Small on purpose: testnet funds, and the drills must show caps biting.
    uint256 internal constant PER_TRADE_CAP = 2e6; // 2 USDC
    uint256 internal constant DAILY_CAP = 6e6; // 6 USDC

    string[5] internal VARIANTS =
        ["VARIANT_ALPHA", "VARIANT_BETA", "VARIANT_GAMMA", "VARIANT_DELTA", "VARIANT_EPSILON"];

    function run() external returns (DoomsdayClock clock, BunkerVault[5] memory bunkers) {
        uint256 key = vm.envUint("HEDERA_PRIVATE_KEY_HEX");
        address operator = vm.addr(key);

        vm.startBroadcast(key);
        clock = new DoomsdayClock(_config(operator));
        for (uint256 i; i < 5; ++i) {
            bunkers[i] = new BunkerVault(
                BunkerVault.Params({
                    clock: address(clock),
                    router: ROUTER,
                    owner: operator,
                    agent: vm.envAddress(string.concat(VARIANTS[i], "_EVM_ADDRESS")),
                    poolFee: POOL_FEE,
                    perTradeCap: PER_TRADE_CAP,
                    dailyCap: DAILY_CAP
                })
            );
            clock.bind(address(bunkers[i]));
        }
        vm.stopBroadcast();

        _record(clock, bunkers, operator);
    }

    function _config(address operator) internal view returns (DoomsdayClock.Config memory c) {
        c.operator = operator;
        c.pool = POOL;
        c.stable = USDC;
        c.risk = WHBAR;
        c.judges = [
            vm.envAddress("JUDGE_A_EVM_ADDRESS"),
            vm.envAddress("JUDGE_B_EVM_ADDRESS"),
            vm.envAddress("JUDGE_C_EVM_ADDRESS")
        ];
        c.herdMin = 3;
        c.herdShareBps = 5_000;
        c.herdWindow = 60;
        c.pendingDuration = 180;
        c.maxMidnight = 900;
        c.maxRestrictionsPerDay = 3;
        c.relaxStep = 300;
        c.petrovTicks = 3_365;
        c.maxPriceAge = 900;
        c.alertDuration = 1_800;
        c.exitPaceBps = 1_000;
        c.exitWindow = 300;
        c.maxBunkers = 10;
    }

    function _record(DoomsdayClock clock, BunkerVault[5] memory bunkers, address operator) internal {
        string memory b = "bunkers";
        string memory bunkersJson;
        for (uint256 i; i < 5; ++i) {
            bunkersJson = vm.serializeAddress(b, VARIANTS[i], address(bunkers[i]));
        }
        string memory root = "deployment";
        vm.serializeString(root, "network", "hedera-testnet");
        vm.serializeUint(root, "chainId", block.chainid);
        vm.serializeUint(root, "deployedAt", block.timestamp);
        vm.serializeAddress(root, "operator", operator);
        vm.serializeAddress(root, "clock", address(clock));
        vm.serializeAddress(root, "router", ROUTER);
        vm.serializeAddress(root, "pool", POOL);
        vm.serializeAddress(root, "usdc", USDC);
        vm.serializeAddress(root, "whbar", WHBAR);
        string memory json = vm.serializeString(root, "bunkers", bunkersJson);
        vm.writeJson(json, "deployments/hedera-testnet.json");
    }
}
