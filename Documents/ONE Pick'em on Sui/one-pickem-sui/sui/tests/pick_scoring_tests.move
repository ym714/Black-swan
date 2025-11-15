#[test_only]
module one_pickem::pick_scoring_tests;

use one_pickem::prediction::{Self, GlobalState, AdminCap, FanPassport, Market, UserPick};
use sui::test_scenario::{Self, Scenario};
use sui::object;

const ADMIN: address = @0x1;
const USER1: address = @0x2;
const USER2: address = @0x3;

#[test]
fun test_answer_market_with_passport() {
    let mut scenario = test_scenario::begin(ADMIN);
    
    prediction::init(test_scenario::ctx(&mut scenario));
    
    let admin_cap = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state = test_scenario::take_shared<GlobalState>(&scenario);
    
    // Mint passport to USER1
    prediction::mint_passport(&admin_cap, USER1, &mut global_state, test_scenario::ctx(&mut scenario));
    
    // Create a market
    prediction::create_market(&admin_cap, 1, test_scenario::ctx(&mut scenario));
    let market = test_scenario::take_from_sender<Market>(&scenario);
    
    test_scenario::return_shared(global_state);
    
    // USER1 answers the market
    test_scenario::next_tx(&mut scenario, USER1);
    let passport = test_scenario::take_from_sender<FanPassport>(&scenario);
    let mut global_state2 = test_scenario::take_shared<GlobalState>(&scenario);
    let market_ref = test_scenario::take_shared<Market>(&scenario);
    
    let answer = 1;
    prediction::answer_market(&passport, &market_ref, answer, &mut global_state2, test_scenario::ctx(&mut scenario));
    
    // Verify pick was created
    let pick = test_scenario::take_from_sender<UserPick>(&scenario);
    assert!(prediction::pick_owner(&pick) == USER1, 0);
    assert!(prediction::pick_answer(&pick) == answer, 0);
    assert!(prediction::pick_total_points(&pick) == 0, 0);
    assert!(prediction::pick_scored(&pick) == false, 0);
    
    test_scenario::return_to_sender(&mut scenario, pick);
    test_scenario::return_shared(market_ref);
    test_scenario::return_shared(global_state2);
    test_scenario::return_to_sender(&mut scenario, passport);
    test_scenario::return_to_sender(&mut scenario, market);
    test_scenario::return_to_sender(&mut scenario, admin_cap);
    test_scenario::end(scenario);
}

#[test]
#[expected_failure(abort_code = one_pickem::prediction::E_PICK_EXISTS)]
fun test_one_pick_per_market() {
    let mut scenario = test_scenario::begin(ADMIN);
    
    prediction::init(test_scenario::ctx(&mut scenario));
    
    let admin_cap = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state = test_scenario::take_shared<GlobalState>(&scenario);
    
    // Mint passport
    prediction::mint_passport(&admin_cap, USER1, &mut global_state, test_scenario::ctx(&mut scenario));
    
    // Create market
    prediction::create_market(&admin_cap, 1, test_scenario::ctx(&mut scenario));
    let market = test_scenario::take_from_sender<Market>(&scenario);
    
    test_scenario::return_shared(global_state);
    
    // First answer - should succeed
    test_scenario::next_tx(&mut scenario, USER1);
    let passport = test_scenario::take_from_sender<FanPassport>(&scenario);
    let mut global_state2 = test_scenario::take_shared<GlobalState>(&scenario);
    let market_ref = test_scenario::take_shared<Market>(&scenario);
    
    prediction::answer_market(&passport, &market_ref, 1, &mut global_state2, test_scenario::ctx(&mut scenario));
    let _pick1 = test_scenario::take_from_sender<UserPick>(&scenario);
    
    test_scenario::return_shared(market_ref);
    test_scenario::return_shared(global_state2);
    test_scenario::return_to_sender(&mut scenario, passport);
    
    // Try to answer again - should abort
    test_scenario::next_tx(&mut scenario, USER1);
    let passport2 = test_scenario::take_from_sender<FanPassport>(&scenario);
    let mut global_state3 = test_scenario::take_shared<GlobalState>(&scenario);
    let market_ref2 = test_scenario::take_shared<Market>(&scenario);
    
    prediction::answer_market(&passport2, &market_ref2, 2, &mut global_state3, test_scenario::ctx(&mut scenario));
    
    test_scenario::return_shared(market_ref2);
    test_scenario::return_shared(global_state3);
    test_scenario::return_to_sender(&mut scenario, passport2);
    test_scenario::return_to_sender(&mut scenario, market);
    test_scenario::return_to_sender(&mut scenario, admin_cap);
    test_scenario::end(scenario);
}

#[test]
#[expected_failure(abort_code = one_pickem::prediction::E_NOT_OWNER)]
fun test_answer_market_ownership_check() {
    let mut scenario = test_scenario::begin(ADMIN);
    
    prediction::init(test_scenario::ctx(&mut scenario));
    
    let admin_cap = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state = test_scenario::take_shared<GlobalState>(&scenario);
    
    // Mint passport to USER1
    prediction::mint_passport(&admin_cap, USER1, &mut global_state, test_scenario::ctx(&mut scenario));
    
    // Create market
    prediction::create_market(&admin_cap, 1, test_scenario::ctx(&mut scenario));
    let market = test_scenario::take_from_sender<Market>(&scenario);
    
    test_scenario::return_shared(global_state);
    
    // USER2 tries to use USER1's passport - should abort
    test_scenario::next_tx(&mut scenario, USER2);
    let passport = test_scenario::take_from_sender<FanPassport>(&scenario);
    let mut global_state2 = test_scenario::take_shared<GlobalState>(&scenario);
    let market_ref = test_scenario::take_shared<Market>(&scenario);
    
    prediction::answer_market(&passport, &market_ref, 1, &mut global_state2, test_scenario::ctx(&mut scenario));
    
    test_scenario::return_shared(market_ref);
    test_scenario::return_shared(global_state2);
    test_scenario::return_to_sender(&mut scenario, passport);
    test_scenario::return_to_sender(&mut scenario, market);
    test_scenario::return_to_sender(&mut scenario, admin_cap);
    test_scenario::end(scenario);
}

#[test]
fun test_score_correct_pick() {
    let mut scenario = test_scenario::begin(ADMIN);
    
    prediction::init(test_scenario::ctx(&mut scenario));
    
    let admin_cap = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state = test_scenario::take_shared<GlobalState>(&scenario);
    
    // Setup: mint passport, create market, answer market
    prediction::mint_passport(&admin_cap, USER1, &mut global_state, test_scenario::ctx(&mut scenario));
    prediction::create_market(&admin_cap, 1, test_scenario::ctx(&mut scenario));
    let market = test_scenario::take_from_sender<Market>(&scenario);
    
    test_scenario::return_shared(global_state);
    
    // USER1 answers
    test_scenario::next_tx(&mut scenario, USER1);
    let passport = test_scenario::take_from_sender<FanPassport>(&scenario);
    let mut global_state2 = test_scenario::take_shared<GlobalState>(&scenario);
    let market_ref = test_scenario::take_shared<Market>(&scenario);
    
    let answer = 2;
    prediction::answer_market(&passport, &market_ref, answer, &mut global_state2, test_scenario::ctx(&mut scenario));
    let mut pick = test_scenario::take_from_sender<UserPick>(&scenario);
    
    test_scenario::return_shared(market_ref);
    test_scenario::return_shared(global_state2);
    test_scenario::return_to_sender(&mut scenario, passport);
    
    // Resolve market with correct answer
    test_scenario::next_tx(&mut scenario, ADMIN);
    let admin_cap2 = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut market_mut = test_scenario::take_from_sender<Market>(&scenario);
    prediction::resolve_market(&admin_cap2, &mut market_mut, answer, test_scenario::ctx(&mut scenario));
    test_scenario::return_to_sender(&mut scenario, market_mut);
    test_scenario::return_to_sender(&mut scenario, admin_cap2);
    
    // Score the pick
    test_scenario::next_tx(&mut scenario, ADMIN);
    let admin_cap3 = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state3 = test_scenario::take_shared<GlobalState>(&scenario);
    let market_for_scoring = test_scenario::take_shared<Market>(&scenario);
    
    let event_id = 1;
    prediction::score_pick_for_event(&admin_cap3, &mut pick, &market_for_scoring, event_id, &mut global_state3, test_scenario::ctx(&mut scenario));
    
    // Verify pick was scored correctly
    assert!(prediction::pick_scored(&pick) == true, 0);
    assert!(prediction::pick_total_points(&pick) == 1, 0); // Correct answer = 1 point
    
    test_scenario::return_to_sender(&mut scenario, pick);
    test_scenario::return_shared(market_for_scoring);
    test_scenario::return_shared(global_state3);
    test_scenario::return_to_sender(&mut scenario, admin_cap3);
    test_scenario::return_to_sender(&mut scenario, market);
    test_scenario::return_to_sender(&mut scenario, admin_cap);
    test_scenario::end(scenario);
}

#[test]
fun test_score_incorrect_pick() {
    let mut scenario = test_scenario::begin(ADMIN);
    
    prediction::init(test_scenario::ctx(&mut scenario));
    
    let admin_cap = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state = test_scenario::take_shared<GlobalState>(&scenario);
    
    // Setup
    prediction::mint_passport(&admin_cap, USER1, &mut global_state, test_scenario::ctx(&mut scenario));
    prediction::create_market(&admin_cap, 1, test_scenario::ctx(&mut scenario));
    let market = test_scenario::take_from_sender<Market>(&scenario);
    
    test_scenario::return_shared(global_state);
    
    // USER1 answers with wrong answer
    test_scenario::next_tx(&mut scenario, USER1);
    let passport = test_scenario::take_from_sender<FanPassport>(&scenario);
    let mut global_state2 = test_scenario::take_shared<GlobalState>(&scenario);
    let market_ref = test_scenario::take_shared<Market>(&scenario);
    
    let wrong_answer = 1;
    prediction::answer_market(&passport, &market_ref, wrong_answer, &mut global_state2, test_scenario::ctx(&mut scenario));
    let mut pick = test_scenario::take_from_sender<UserPick>(&scenario);
    
    test_scenario::return_shared(market_ref);
    test_scenario::return_shared(global_state2);
    test_scenario::return_to_sender(&mut scenario, passport);
    
    // Resolve with different answer
    test_scenario::next_tx(&mut scenario, ADMIN);
    let admin_cap2 = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut market_mut = test_scenario::take_from_sender<Market>(&scenario);
    let correct_answer = 2;
    prediction::resolve_market(&admin_cap2, &mut market_mut, correct_answer, test_scenario::ctx(&mut scenario));
    test_scenario::return_to_sender(&mut scenario, market_mut);
    test_scenario::return_to_sender(&mut scenario, admin_cap2);
    
    // Score the pick
    test_scenario::next_tx(&mut scenario, ADMIN);
    let admin_cap3 = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state3 = test_scenario::take_shared<GlobalState>(&scenario);
    let market_for_scoring = test_scenario::take_shared<Market>(&scenario);
    
    prediction::score_pick_for_event(&admin_cap3, &mut pick, &market_for_scoring, 1, &mut global_state3, test_scenario::ctx(&mut scenario));
    
    // Verify pick was scored but got 0 points (wrong answer)
    assert!(prediction::pick_scored(&pick) == true, 0);
    assert!(prediction::pick_total_points(&pick) == 0, 0);
    
    test_scenario::return_to_sender(&mut scenario, pick);
    test_scenario::return_shared(market_for_scoring);
    test_scenario::return_shared(global_state3);
    test_scenario::return_to_sender(&mut scenario, admin_cap3);
    test_scenario::return_to_sender(&mut scenario, market);
    test_scenario::return_to_sender(&mut scenario, admin_cap);
    test_scenario::end(scenario);
}

#[test]
#[expected_failure(abort_code = one_pickem::prediction::E_MARKET_NOT_RESOLVED)]
fun test_cannot_score_unresolved_market() {
    let mut scenario = test_scenario::begin(ADMIN);
    
    prediction::init(test_scenario::ctx(&mut scenario));
    
    let admin_cap = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state = test_scenario::take_shared<GlobalState>(&scenario);
    
    // Setup
    prediction::mint_passport(&admin_cap, USER1, &mut global_state, test_scenario::ctx(&mut scenario));
    prediction::create_market(&admin_cap, 1, test_scenario::ctx(&mut scenario));
    let market = test_scenario::take_from_sender<Market>(&scenario);
    
    test_scenario::return_shared(global_state);
    
    // Answer market
    test_scenario::next_tx(&mut scenario, USER1);
    let passport = test_scenario::take_from_sender<FanPassport>(&scenario);
    let mut global_state2 = test_scenario::take_shared<GlobalState>(&scenario);
    let market_ref = test_scenario::take_shared<Market>(&scenario);
    
    prediction::answer_market(&passport, &market_ref, 1, &mut global_state2, test_scenario::ctx(&mut scenario));
    let mut pick = test_scenario::take_from_sender<UserPick>(&scenario);
    
    test_scenario::return_shared(market_ref);
    test_scenario::return_shared(global_state2);
    test_scenario::return_to_sender(&mut scenario, passport);
    
    // Try to score before resolving - should abort
    test_scenario::next_tx(&mut scenario, ADMIN);
    let admin_cap2 = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state3 = test_scenario::take_shared<GlobalState>(&scenario);
    let market_for_scoring = test_scenario::take_shared<Market>(&scenario);
    
    prediction::score_pick_for_event(&admin_cap2, &mut pick, &market_for_scoring, 1, &mut global_state3, test_scenario::ctx(&mut scenario));
    
    test_scenario::return_to_sender(&mut scenario, pick);
    test_scenario::return_shared(market_for_scoring);
    test_scenario::return_shared(global_state3);
    test_scenario::return_to_sender(&mut scenario, admin_cap2);
    test_scenario::return_to_sender(&mut scenario, market);
    test_scenario::return_to_sender(&mut scenario, admin_cap);
    test_scenario::end(scenario);
}

#[test]
#[expected_failure(abort_code = one_pickem::prediction::E_WRONG_EVENT)]
fun test_score_pick_wrong_event_id() {
    let mut scenario = test_scenario::begin(ADMIN);
    
    prediction::init(test_scenario::ctx(&mut scenario));
    
    let admin_cap = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state = test_scenario::take_shared<GlobalState>(&scenario);
    
    // Setup market for event 1
    prediction::mint_passport(&admin_cap, USER1, &mut global_state, test_scenario::ctx(&mut scenario));
    prediction::create_market(&admin_cap, 1, test_scenario::ctx(&mut scenario));
    let market = test_scenario::take_from_sender<Market>(&scenario);
    
    test_scenario::return_shared(global_state);
    
    // Answer and resolve
    test_scenario::next_tx(&mut scenario, USER1);
    let passport = test_scenario::take_from_sender<FanPassport>(&scenario);
    let mut global_state2 = test_scenario::take_shared<GlobalState>(&scenario);
    let market_ref = test_scenario::take_shared<Market>(&scenario);
    
    prediction::answer_market(&passport, &market_ref, 1, &mut global_state2, test_scenario::ctx(&mut scenario));
    let mut pick = test_scenario::take_from_sender<UserPick>(&scenario);
    
    test_scenario::return_shared(market_ref);
    test_scenario::return_shared(global_state2);
    test_scenario::return_to_sender(&mut scenario, passport);
    
    // Resolve
    test_scenario::next_tx(&mut scenario, ADMIN);
    let admin_cap2 = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut market_mut = test_scenario::take_from_sender<Market>(&scenario);
    prediction::resolve_market(&admin_cap2, &mut market_mut, 1, test_scenario::ctx(&mut scenario));
    test_scenario::return_to_sender(&mut scenario, market_mut);
    test_scenario::return_to_sender(&mut scenario, admin_cap2);
    
    // Try to score with wrong event_id - should abort
    test_scenario::next_tx(&mut scenario, ADMIN);
    let admin_cap3 = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state3 = test_scenario::take_shared<GlobalState>(&scenario);
    let market_for_scoring = test_scenario::take_shared<Market>(&scenario);
    
    prediction::score_pick_for_event(&admin_cap3, &mut pick, &market_for_scoring, 2, &mut global_state3, test_scenario::ctx(&mut scenario));
    
    test_scenario::return_to_sender(&mut scenario, pick);
    test_scenario::return_shared(market_for_scoring);
    test_scenario::return_shared(global_state3);
    test_scenario::return_to_sender(&mut scenario, admin_cap3);
    test_scenario::return_to_sender(&mut scenario, market);
    test_scenario::return_to_sender(&mut scenario, admin_cap);
    test_scenario::end(scenario);
}

#[test]
#[expected_failure(abort_code = one_pickem::prediction::E_ALREADY_SCORED)]
fun test_cannot_score_twice() {
    let mut scenario = test_scenario::begin(ADMIN);
    
    prediction::init(test_scenario::ctx(&mut scenario));
    
    let admin_cap = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state = test_scenario::take_shared<GlobalState>(&scenario);
    
    // Setup
    prediction::mint_passport(&admin_cap, USER1, &mut global_state, test_scenario::ctx(&mut scenario));
    prediction::create_market(&admin_cap, 1, test_scenario::ctx(&mut scenario));
    let market = test_scenario::take_from_sender<Market>(&scenario);
    
    test_scenario::return_shared(global_state);
    
    // Answer
    test_scenario::next_tx(&mut scenario, USER1);
    let passport = test_scenario::take_from_sender<FanPassport>(&scenario);
    let mut global_state2 = test_scenario::take_shared<GlobalState>(&scenario);
    let market_ref = test_scenario::take_shared<Market>(&scenario);
    
    prediction::answer_market(&passport, &market_ref, 1, &mut global_state2, test_scenario::ctx(&mut scenario));
    let mut pick = test_scenario::take_from_sender<UserPick>(&scenario);
    
    test_scenario::return_shared(market_ref);
    test_scenario::return_shared(global_state2);
    test_scenario::return_to_sender(&mut scenario, passport);
    
    // Resolve
    test_scenario::next_tx(&mut scenario, ADMIN);
    let admin_cap2 = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut market_mut = test_scenario::take_from_sender<Market>(&scenario);
    prediction::resolve_market(&admin_cap2, &mut market_mut, 1, test_scenario::ctx(&mut scenario));
    test_scenario::return_to_sender(&mut scenario, market_mut);
    test_scenario::return_to_sender(&mut scenario, admin_cap2);
    
    // Score first time
    test_scenario::next_tx(&mut scenario, ADMIN);
    let admin_cap3 = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state3 = test_scenario::take_shared<GlobalState>(&scenario);
    let market_for_scoring = test_scenario::take_shared<Market>(&scenario);
    
    prediction::score_pick_for_event(&admin_cap3, &mut pick, &market_for_scoring, 1, &mut global_state3, test_scenario::ctx(&mut scenario));
    
    test_scenario::return_shared(market_for_scoring);
    test_scenario::return_shared(global_state3);
    test_scenario::return_to_sender(&mut scenario, admin_cap3);
    
    // Try to score again - should abort
    test_scenario::next_tx(&mut scenario, ADMIN);
    let admin_cap4 = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state4 = test_scenario::take_shared<GlobalState>(&scenario);
    let market_for_scoring2 = test_scenario::take_shared<Market>(&scenario);
    
    prediction::score_pick_for_event(&admin_cap4, &mut pick, &market_for_scoring2, 1, &mut global_state4, test_scenario::ctx(&mut scenario));
    
    test_scenario::return_to_sender(&mut scenario, pick);
    test_scenario::return_shared(market_for_scoring2);
    test_scenario::return_shared(global_state4);
    test_scenario::return_to_sender(&mut scenario, admin_cap4);
    test_scenario::return_to_sender(&mut scenario, market);
    test_scenario::return_to_sender(&mut scenario, admin_cap);
    test_scenario::end(scenario);
}

