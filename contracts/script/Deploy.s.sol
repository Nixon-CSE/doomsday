// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Script} from "forge-std/Script.sol";
import {DoomsdayClock} from "../src/DoomsdayClock.sol";
import {BunkerVault} from "../src/BunkerVault.sol";

/// Deploys the Clock and one Bunker per Variant on Hedera testnet against our labelled drill pool
/// (HBAR/DUSD, made by ops/src/drill-pool.ts), binds them, and records the addresses in
/// deployments/hedera-testnet.json. Association, funding and the first sync happen afterwards
/// (they call HTS, which a local simulation can't run): see ops/src/fund-bunkers.ts.
///
///   set -a; . ../.env; . ../.env.accounts; set +a
///   forge script script/Deploy.s.sol --rpc-url hedera_testnet --broadcast --slow
contract Deploy is Script {
    // SaucerSwap V2 on Hedera testnet: https://docs.saucerswap.finance/developers/contracts
    address internal constant ROUTER = 0x0000000000000000000000000000000000159398; // 0.0.1414040
    address internal constant WHBAR = 0x0000000000000000000000000000000000003aD2; // 0.0.15058

    // Drill-sized books (about 3 DUSD each): small enough that the caps bite, big enough to trade.
    uint256 internal constant PER_TRADE_CAP = 0.5e6; // 0.5 DUSD
    uint256 internal constant DAILY_CAP = 1.5e6; // 1.5 DUSD

    address internal pool;
    address internal dusd;
    uint24 internal poolFee;

    string[5] internal VARIANTS =
        ["VARIANT_ALPHA", "VARIANT_BETA", "VARIANT_GAMMA", "VARIANT_DELTA", "VARIANT_EPSILON"];

    function run() external returns (DoomsdayClock clock, BunkerVault[5] memory bunkers) {
        uint256 key = vm.envUint("HEDERA_PRIVATE_KEY_HEX");
        address operator = vm.addr(key);
        string memory drill = vm.readFile("deployments/drill-pool.json");
        pool = vm.parseJsonAddress(drill, ".pool.address");
        dusd = vm.parseJsonAddress(drill, ".dusd.address");
        poolFee = uint24(vm.parseJsonUint(drill, ".pool.fee"));

        vm.startBroadcast(key);
        clock = new DoomsdayClock(_config(operator));
        for (uint256 i; i < 5; ++i) {
            bunkers[i] = new BunkerVault(
                BunkerVault.Params({
                    clock: address(clock),
                    router: ROUTER,
                    owner: operator,
                    agent: vm.envAddress(string.concat(VARIANTS[i], "_EVM_ADDRESS")),
                    poolFee: poolFee,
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
        c.pool = pool;
        c.stable = dusd;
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
        vm.serializeAddress(root, "pool", pool);
        vm.serializeUint(root, "poolFee", poolFee);
        vm.serializeAddress(root, "stable", dusd);
        vm.serializeAddress(root, "risk", WHBAR);
        string memory json = vm.serializeString(root, "bunkers", bunkersJson);
        vm.writeJson(json, "deployments/hedera-testnet.json");
    }
}
