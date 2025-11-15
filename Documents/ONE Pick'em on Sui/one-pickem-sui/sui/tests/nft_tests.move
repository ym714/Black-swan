#[test_only]
module one_pickem::nft_tests;

use one_pickem::prediction::{Self, GlobalState, AdminCap, FanPassport, Market, UserPick, AchievementNFT};
use sui::test_scenario::{Self, Scenario};
use sui::object;
use std::vector;

const ADMIN: address = @0x1;
const USER1: address = @0x2;
const EVENT_ID: u64 = 1;

/// Helper function to create a resolved market
fun create_and_resolve_market(
    admin_cap: &AdminCap,
    event_id: u64,
    correct_answer: u8,
    scenario: &mut Scenario
): Market {
    prediction::create_market(admin_cap, event_id, test_scenario::ctx(scenario));
    let mut market = test_scenario::take_from_sender<Market>(scenario);
    prediction::resolve_market(admin_cap, &mut market, correct_answer, test_scenario::ctx(scenario));
    market
}

/// Helper function to answer a market and get a pick
fun answer_market_and_get_pick(
    passport: &FanPassport,
    market: &Market,
    answer: u8,
    global_state: &mut GlobalState,
    scenario: &mut Scenario
): UserPick {
    prediction::answer_market(passport, market, answer, global_state, test_scenario::ctx(scenario));
    test_scenario::take_from_sender<UserPick>(scenario)
}

/// Helper function to score a pick
fun score_pick(
    admin_cap: &AdminCap,
    pick: &mut UserPick,
    market: &Market,
    event_id: u64,
    global_state: &mut GlobalState,
    scenario: &mut Scenario
) {
    prediction::score_pick_for_event(admin_cap, pick, market, event_id, global_state, test_scenario::ctx(scenario));
}

#[test]
fun test_mint_nft_all_markets_resolved() {
    let mut scenario = test_scenario::begin(ADMIN);
    
    prediction::init(test_scenario::ctx(&mut scenario));
    
    let admin_cap = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state = test_scenario::take_shared<GlobalState>(&scenario);
    
    // Setup: mint passport
    prediction::mint_passport(&admin_cap, USER1, &mut global_state, test_scenario::ctx(&mut scenario));
    
    // Create and resolve 3 markets
    let market1 = create_and_resolve_market(&admin_cap, EVENT_ID, 1, &mut scenario);
    let market2 = create_and_resolve_market(&admin_cap, EVENT_ID, 2, &mut scenario);
    let market3 = create_and_resolve_market(&admin_cap, EVENT_ID, 1, &mut scenario);
    
    test_scenario::return_shared(global_state);
    
    // USER1 answers all markets
    test_scenario::next_tx(&mut scenario, USER1);
    let passport = test_scenario::take_from_sender<FanPassport>(&scenario);
    let mut global_state2 = test_scenario::take_shared<GlobalState>(&scenario);
    let market1_ref = test_scenario::take_shared<Market>(&scenario);
    let market2_ref = test_scenario::take_shared<Market>(&scenario);
    let market3_ref = test_scenario::take_shared<Market>(&scenario);
    
    let pick1 = answer_market_and_get_pick(&passport, &market1_ref, 1, &mut global_state2, &mut scenario);
    let pick2 = answer_market_and_get_pick(&passport, &market2_ref, 2, &mut global_state2, &mut scenario);
    let pick3 = answer_market_and_get_pick(&passport, &market3_ref, 1, &mut global_state2, &mut scenario);
    
    test_scenario::return_shared(market1_ref);
    test_scenario::return_shared(market2_ref);
    test_scenario::return_shared(market3_ref);
    test_scenario::return_shared(global_state2);
    test_scenario::return_to_sender(&mut scenario, passport);
    
    // Score all picks (all correct = 3 points)
    test_scenario::next_tx(&mut scenario, ADMIN);
    let admin_cap2 = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state3 = test_scenario::take_shared<GlobalState>(&scenario);
    let market1_for_scoring = test_scenario::take_shared<Market>(&scenario);
    let market2_for_scoring = test_scenario::take_shared<Market>(&scenario);
    let market3_for_scoring = test_scenario::take_shared<Market>(&scenario);
    
    let mut pick1_mut = test_scenario::take_from_sender<UserPick>(&scenario);
    let mut pick2_mut = test_scenario::take_from_sender<UserPick>(&scenario);
    let mut pick3_mut = test_scenario::take_from_sender<UserPick>(&scenario);
    
    score_pick(&admin_cap2, &mut pick1_mut, &market1_for_scoring, EVENT_ID, &mut global_state3, &mut scenario);
    score_pick(&admin_cap2, &mut pick2_mut, &market2_for_scoring, EVENT_ID, &mut global_state3, &mut scenario);
    score_pick(&admin_cap2, &mut pick3_mut, &market3_for_scoring, EVENT_ID, &mut global_state3, &mut scenario);
    
    test_scenario::return_shared(market1_for_scoring);
    test_scenario::return_shared(market2_for_scoring);
    test_scenario::return_shared(market3_for_scoring);
    test_scenario::return_shared(global_state3);
    test_scenario::return_to_sender(&mut scenario, admin_cap2);
    
    // Now mint NFT
    test_scenario::next_tx(&mut scenario, USER1);
    let passport2 = test_scenario::take_from_sender<FanPassport>(&scenario);
    let mut global_state4 = test_scenario::take_shared<GlobalState>(&scenario);
    
    // Take markets as owned objects (they were created and transferred to sender)
    let market1_for_nft = test_scenario::take_from_sender<Market>(&scenario);
    let market2_for_nft = test_scenario::take_from_sender<Market>(&scenario);
    let market3_for_nft = test_scenario::take_from_sender<Market>(&scenario);
    
    let pick1_for_nft = test_scenario::take_from_sender<UserPick>(&scenario);
    let pick2_for_nft = test_scenario::take_from_sender<UserPick>(&scenario);
    let pick3_for_nft = test_scenario::take_from_sender<UserPick>(&scenario);
    
    // Build vectors (need to take ownership of objects)
    let mut markets = vector::empty<Market>();
    vector::push_back(&mut markets, market1_for_nft);
    vector::push_back(&mut markets, market2_for_nft);
    vector::push_back(&mut markets, market3_for_nft);
    
    let mut picks = vector::empty<UserPick>();
    vector::push_back(&mut picks, pick1_for_nft);
    vector::push_back(&mut picks, pick2_for_nft);
    vector::push_back(&mut picks, pick3_for_nft);
    
    prediction::mint_achievement_nft(
        &passport2,
        markets,
        picks,
        EVENT_ID,
        &mut global_state4,
        test_scenario::ctx(&mut scenario)
    );
    
    // Markets and picks are returned by the function
    let market1_returned = test_scenario::take_from_sender<Market>(&scenario);
    let market2_returned = test_scenario::take_from_sender<Market>(&scenario);
    let market3_returned = test_scenario::take_from_sender<Market>(&scenario);
    let pick1_returned = test_scenario::take_from_sender<UserPick>(&scenario);
    let pick2_returned = test_scenario::take_from_sender<UserPick>(&scenario);
    let pick3_returned = test_scenario::take_from_sender<UserPick>(&scenario);
    
    // Verify NFT was minted
    let nft = test_scenario::take_from_sender<AchievementNFT>(&scenario);
    assert!(prediction::nft_owner(&nft) == USER1, 0);
    assert!(prediction::nft_total_points(&nft) == 3, 0); // 3 correct picks
    assert!(prediction::nft_tier(&nft) == 1, 0); // 3 points = tier 1
    assert!(prediction::nft_event_id(&nft) == EVENT_ID, 0);
    assert!(prediction::has_achievement_nft(&global_state4, USER1), 0);
    
    // Cleanup
    test_scenario::return_to_sender(&mut scenario, nft);
    test_scenario::return_to_sender(&mut scenario, pick1_returned);
    test_scenario::return_to_sender(&mut scenario, pick2_returned);
    test_scenario::return_to_sender(&mut scenario, pick3_returned);
    test_scenario::return_to_sender(&mut scenario, market1_returned);
    test_scenario::return_to_sender(&mut scenario, market2_returned);
    test_scenario::return_to_sender(&mut scenario, market3_returned);
    test_scenario::return_shared(global_state4);
    test_scenario::return_to_sender(&mut scenario, passport2);
    test_scenario::return_to_sender(&mut scenario, pick1_mut);
    test_scenario::return_to_sender(&mut scenario, pick2_mut);
    test_scenario::return_to_sender(&mut scenario, pick3_mut);
    test_scenario::return_to_sender(&mut scenario, market1);
    test_scenario::return_to_sender(&mut scenario, market2);
    test_scenario::return_to_sender(&mut scenario, market3);
    test_scenario::return_to_sender(&mut scenario, admin_cap);
    test_scenario::end(scenario);
}

#[test]
#[expected_failure(abort_code = one_pickem::prediction::E_NOT_ALL_MARKETS_RESOLVED)]
fun test_cannot_mint_nft_unresolved_markets() {
    let mut scenario = test_scenario::begin(ADMIN);
    
    prediction::init(test_scenario::ctx(&mut scenario));
    
    let admin_cap = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state = test_scenario::take_shared<GlobalState>(&scenario);
    
    // Setup: mint passport
    prediction::mint_passport(&admin_cap, USER1, &mut global_state, test_scenario::ctx(&mut scenario));
    
    // Create 2 markets, resolve only 1
    let market1 = create_and_resolve_market(&admin_cap, EVENT_ID, 1, &mut scenario);
    prediction::create_market(&admin_cap, EVENT_ID, test_scenario::ctx(&mut scenario));
    let market2 = test_scenario::take_from_sender<Market>(&scenario); // Unresolved
    
    test_scenario::return_shared(global_state);
    
    // USER1 answers both markets
    test_scenario::next_tx(&mut scenario, USER1);
    let passport = test_scenario::take_from_sender<FanPassport>(&scenario);
    let mut global_state2 = test_scenario::take_shared<GlobalState>(&scenario);
    let market1_ref = test_scenario::take_shared<Market>(&scenario);
    let market2_ref = test_scenario::take_shared<Market>(&scenario);
    
    let pick1 = answer_market_and_get_pick(&passport, &market1_ref, 1, &mut global_state2, &mut scenario);
    let pick2 = answer_market_and_get_pick(&passport, &market2_ref, 1, &mut global_state2, &mut scenario);
    
    test_scenario::return_shared(market1_ref);
    test_scenario::return_shared(market2_ref);
    test_scenario::return_shared(global_state2);
    test_scenario::return_to_sender(&mut scenario, passport);
    
    // Score pick1
    test_scenario::next_tx(&mut scenario, ADMIN);
    let admin_cap2 = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state3 = test_scenario::take_shared<GlobalState>(&scenario);
    let market1_for_scoring = test_scenario::take_shared<Market>(&scenario);
    
    let mut pick1_mut = test_scenario::take_from_sender<UserPick>(&scenario);
    score_pick(&admin_cap2, &mut pick1_mut, &market1_for_scoring, EVENT_ID, &mut global_state3, &mut scenario);
    
    test_scenario::return_shared(market1_for_scoring);
    test_scenario::return_shared(global_state3);
    test_scenario::return_to_sender(&mut scenario, admin_cap2);
    
    // Try to mint NFT with unresolved market - should abort
    test_scenario::next_tx(&mut scenario, USER1);
    let passport2 = test_scenario::take_from_sender<FanPassport>(&scenario);
    let mut global_state4 = test_scenario::take_shared<GlobalState>(&scenario);
    
    // Take markets as owned objects
    let market1_for_nft = test_scenario::take_from_sender<Market>(&scenario);
    let market2_for_nft = test_scenario::take_from_sender<Market>(&scenario);
    
    let pick1_for_nft = test_scenario::take_from_sender<UserPick>(&scenario);
    let pick2_for_nft = test_scenario::take_from_sender<UserPick>(&scenario);
    
    let mut markets = vector::empty<Market>();
    vector::push_back(&mut markets, market1_for_nft);
    vector::push_back(&mut markets, market2_for_nft); // Unresolved!
    
    let mut picks = vector::empty<UserPick>();
    vector::push_back(&mut picks, pick1_for_nft);
    vector::push_back(&mut picks, pick2_for_nft);
    
    prediction::mint_achievement_nft(
        &passport2,
        markets,
        picks,
        EVENT_ID,
        &mut global_state4,
        test_scenario::ctx(&mut scenario)
    );
    
    // Cleanup (markets and picks are returned by the function)
    let market1_returned = test_scenario::take_from_sender<Market>(&scenario);
    let market2_returned = test_scenario::take_from_sender<Market>(&scenario);
    let pick1_returned = test_scenario::take_from_sender<UserPick>(&scenario);
    let pick2_returned = test_scenario::take_from_sender<UserPick>(&scenario);
    
    test_scenario::return_to_sender(&mut scenario, pick1_returned);
    test_scenario::return_to_sender(&mut scenario, pick2_returned);
    test_scenario::return_to_sender(&mut scenario, market1_returned);
    test_scenario::return_to_sender(&mut scenario, market2_returned);
    test_scenario::return_shared(global_state4);
    test_scenario::return_to_sender(&mut scenario, passport2);
    test_scenario::return_to_sender(&mut scenario, pick1_mut);
    test_scenario::return_to_sender(&mut scenario, pick2);
    test_scenario::return_to_sender(&mut scenario, market1);
    test_scenario::return_to_sender(&mut scenario, market2);
    test_scenario::return_to_sender(&mut scenario, admin_cap);
    test_scenario::end(scenario);
}

#[test]
#[expected_failure(abort_code = one_pickem::prediction::E_NFT_ALREADY_MINTED)]
fun test_cannot_mint_nft_twice() {
    let mut scenario = test_scenario::begin(ADMIN);
    
    prediction::init(test_scenario::ctx(&mut scenario));
    
    let admin_cap = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state = test_scenario::take_shared<GlobalState>(&scenario);
    
    // Setup: mint passport
    prediction::mint_passport(&admin_cap, USER1, &mut global_state, test_scenario::ctx(&mut scenario));
    
    // Create and resolve 1 market
    let market1 = create_and_resolve_market(&admin_cap, EVENT_ID, 1, &mut scenario);
    
    test_scenario::return_shared(global_state);
    
    // USER1 answers
    test_scenario::next_tx(&mut scenario, USER1);
    let passport = test_scenario::take_from_sender<FanPassport>(&scenario);
    let mut global_state2 = test_scenario::take_shared<GlobalState>(&scenario);
    let market1_ref = test_scenario::take_shared<Market>(&scenario);
    
    let pick1 = answer_market_and_get_pick(&passport, &market1_ref, 1, &mut global_state2, &mut scenario);
    
    test_scenario::return_shared(market1_ref);
    test_scenario::return_shared(global_state2);
    test_scenario::return_to_sender(&mut scenario, passport);
    
    // Score pick
    test_scenario::next_tx(&mut scenario, ADMIN);
    let admin_cap2 = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state3 = test_scenario::take_shared<GlobalState>(&scenario);
    let market1_for_scoring = test_scenario::take_shared<Market>(&scenario);
    
    let mut pick1_mut = test_scenario::take_from_sender<UserPick>(&scenario);
    score_pick(&admin_cap2, &mut pick1_mut, &market1_for_scoring, EVENT_ID, &mut global_state3, &mut scenario);
    
    test_scenario::return_shared(market1_for_scoring);
    test_scenario::return_shared(global_state3);
    test_scenario::return_to_sender(&mut scenario, admin_cap2);
    
    // Mint NFT first time
    test_scenario::next_tx(&mut scenario, USER1);
    let passport2 = test_scenario::take_from_sender<FanPassport>(&scenario);
    let mut global_state4 = test_scenario::take_shared<GlobalState>(&scenario);
    
    // Take market as owned object
    let market1_for_nft = test_scenario::take_from_sender<Market>(&scenario);
    let pick1_for_nft = test_scenario::take_from_sender<UserPick>(&scenario);
    
    let mut markets = vector::empty<Market>();
    vector::push_back(&mut markets, market1_for_nft);
    
    let mut picks = vector::empty<UserPick>();
    vector::push_back(&mut picks, pick1_for_nft);
    
    prediction::mint_achievement_nft(
        &passport2,
        markets,
        picks,
        EVENT_ID,
        &mut global_state4,
        test_scenario::ctx(&mut scenario)
    );
    
    // Markets and picks are returned
    let market1_returned = test_scenario::take_from_sender<Market>(&scenario);
    let pick1_returned = test_scenario::take_from_sender<UserPick>(&scenario);
    let _nft = test_scenario::take_from_sender<AchievementNFT>(&scenario);
    
    test_scenario::return_to_sender(&mut scenario, market1_returned);
    test_scenario::return_to_sender(&mut scenario, pick1_returned);
    test_scenario::return_shared(global_state4);
    test_scenario::return_to_sender(&mut scenario, passport2);
    
    // Try to mint again - should abort
    test_scenario::next_tx(&mut scenario, USER1);
    let passport3 = test_scenario::take_from_sender<FanPassport>(&scenario);
    let mut global_state5 = test_scenario::take_shared<GlobalState>(&scenario);
    
    // Take market as owned object
    let market1_for_nft2 = test_scenario::take_from_sender<Market>(&scenario);
    let pick1_for_nft2 = test_scenario::take_from_sender<UserPick>(&scenario);
    
    let mut markets2 = vector::empty<Market>();
    vector::push_back(&mut markets2, market1_for_nft2);
    
    let mut picks2 = vector::empty<UserPick>();
    vector::push_back(&mut picks2, pick1_for_nft2);
    
    prediction::mint_achievement_nft(
        &passport3,
        markets2,
        picks2,
        EVENT_ID,
        &mut global_state5,
        test_scenario::ctx(&mut scenario)
    );
    
    // Cleanup (markets and picks are returned by the function)
    let market1_returned2 = test_scenario::take_from_sender<Market>(&scenario);
    let pick1_returned2 = test_scenario::take_from_sender<UserPick>(&scenario);
    
    test_scenario::return_to_sender(&mut scenario, pick1_returned2);
    test_scenario::return_to_sender(&mut scenario, market1_returned2);
    test_scenario::return_shared(global_state5);
    test_scenario::return_to_sender(&mut scenario, passport3);
    test_scenario::return_to_sender(&mut scenario, _nft);
    test_scenario::return_to_sender(&mut scenario, pick1_mut);
    test_scenario::return_to_sender(&mut scenario, market1);
    test_scenario::return_to_sender(&mut scenario, admin_cap);
    test_scenario::end(scenario);
}

#[test]
fun test_tier_calculation() {
    let mut scenario = test_scenario::begin(ADMIN);
    
    prediction::init(test_scenario::ctx(&mut scenario));
    
    let admin_cap = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state = test_scenario::take_shared<GlobalState>(&scenario);
    
    // Setup: mint passport
    prediction::mint_passport(&admin_cap, USER1, &mut global_state, test_scenario::ctx(&mut scenario));
    
    // Create and resolve 30 markets (to get 30 points = tier 2)
    let mut markets = vector::empty<Market>();
    let mut i = 0;
    while (i < 30) {
        let market = create_and_resolve_market(&admin_cap, EVENT_ID, 1, &mut scenario);
        vector::push_back(&mut markets, market);
        i = i + 1;
    };
    
    test_scenario::return_shared(global_state);
    
    // USER1 answers all markets correctly
    test_scenario::next_tx(&mut scenario, USER1);
    let passport = test_scenario::take_from_sender<FanPassport>(&scenario);
    let mut global_state2 = test_scenario::take_shared<GlobalState>(&scenario);
    
    let mut picks = vector::empty<UserPick>();
    let mut i = 0;
    while (i < 30) {
        let market_ref = test_scenario::take_shared<Market>(&scenario);
        let pick = answer_market_and_get_pick(&passport, &market_ref, 1, &mut global_state2, &mut scenario);
        vector::push_back(&mut picks, pick);
        test_scenario::return_shared(market_ref);
        i = i + 1;
    };
    
    test_scenario::return_shared(global_state2);
    test_scenario::return_to_sender(&mut scenario, passport);
    
    // Score all picks
    test_scenario::next_tx(&mut scenario, ADMIN);
    let admin_cap2 = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state3 = test_scenario::take_shared<GlobalState>(&scenario);
    
    let mut i = 0;
    while (i < 30) {
        let market_for_scoring = test_scenario::take_shared<Market>(&scenario);
        let mut pick_mut = vector::pop_back(&mut picks);
        score_pick(&admin_cap2, &mut pick_mut, &market_for_scoring, EVENT_ID, &mut global_state3, &mut scenario);
        vector::push_back(&mut picks, pick_mut);
        test_scenario::return_shared(market_for_scoring);
        i = i + 1;
    };
    
    test_scenario::return_shared(global_state3);
    test_scenario::return_to_sender(&mut scenario, admin_cap2);
    
    // Mint NFT
    test_scenario::next_tx(&mut scenario, USER1);
    let passport2 = test_scenario::take_from_sender<FanPassport>(&scenario);
    let mut global_state4 = test_scenario::take_shared<GlobalState>(&scenario);
    
    // Take markets as owned objects
    let mut market_objects = vector::empty<Market>();
    let mut i = 0;
    while (i < 30) {
        let market_obj = test_scenario::take_from_sender<Market>(&scenario);
        vector::push_back(&mut market_objects, market_obj);
        i = i + 1;
    };
    
    // Take picks from the vector we built earlier
    let mut pick_objects = vector::empty<UserPick>();
    let mut i = 0;
    while (i < 30) {
        let pick_obj = vector::pop_back(&mut picks);
        vector::push_back(&mut pick_objects, pick_obj);
        i = i + 1;
    };
    
    prediction::mint_achievement_nft(
        &passport2,
        market_objects,
        pick_objects,
        EVENT_ID,
        &mut global_state4,
        test_scenario::ctx(&mut scenario)
    );
    
    // Markets and picks are returned by the function
    let mut i = 0;
    while (i < 30) {
        let market_returned = test_scenario::take_from_sender<Market>(&scenario);
        test_scenario::return_to_sender(&mut scenario, market_returned);
        i = i + 1;
    };
    
    let mut i = 0;
    while (i < 30) {
        let pick_returned = test_scenario::take_from_sender<UserPick>(&scenario);
        test_scenario::return_to_sender(&mut scenario, pick_returned);
        i = i + 1;
    };
    
    // Verify NFT tier (30 points = tier 2)
    let nft = test_scenario::take_from_sender<AchievementNFT>(&scenario);
    assert!(prediction::nft_total_points(&nft) == 30, 0);
    assert!(prediction::nft_tier(&nft) == 2, 0); // 25-49 points = tier 2
    
    // Cleanup
    test_scenario::return_to_sender(&mut scenario, nft);
    test_scenario::return_shared(global_state4);
    test_scenario::return_to_sender(&mut scenario, passport2);
    let mut i = 0;
    while (i < 30) {
        let pick = vector::pop_back(&mut picks);
        test_scenario::return_to_sender(&mut scenario, pick);
        let market = vector::pop_back(&mut markets);
        test_scenario::return_to_sender(&mut scenario, market);
        i = i + 1;
    };
    test_scenario::return_to_sender(&mut scenario, admin_cap);
    test_scenario::end(scenario);
}

