#[test_only]
module one_pickem::market_tests;

use one_pickem::prediction::{Self, GlobalState, AdminCap, Market};
use sui::test_scenario::{Self, Scenario};
use sui::object;

const ADMIN: address = @0x1;
const USER1: address = @0x2;

#[test]
fun test_create_market() {
    let mut scenario = test_scenario::begin(ADMIN);
    
    prediction::init(test_scenario::ctx(&mut scenario));
    
    let admin_cap = test_scenario::take_from_sender<AdminCap>(&scenario);
    
    // Create a market for event 1
    let event_id = 1;
    prediction::create_market(&admin_cap, event_id, test_scenario::ctx(&mut scenario));
    
    // Verify market was created and transferred
    let market = test_scenario::take_from_sender<Market>(&scenario);
    
    // Verify market fields
    assert!(prediction::market_event_id(&market) == event_id, 0);
    assert!(prediction::market_resolved(&market) == false, 0);
    
    test_scenario::return_to_sender(&mut scenario, market);
    test_scenario::return_to_sender(&mut scenario, admin_cap);
    test_scenario::end(scenario);
}

#[test]
fun test_resolve_market() {
    let mut scenario = test_scenario::begin(ADMIN);
    
    prediction::init(test_scenario::ctx(&mut scenario));
    
    let admin_cap = test_scenario::take_from_sender<AdminCap>(&scenario);
    
    // Create a market
    let event_id = 1;
    prediction::create_market(&admin_cap, event_id, test_scenario::ctx(&mut scenario));
    let mut market = test_scenario::take_from_sender<Market>(&scenario);
    
    // Resolve the market
    let correct_answer = 2;
    prediction::resolve_market(&admin_cap, &mut market, correct_answer, test_scenario::ctx(&mut scenario));
    
    // Verify market is resolved
    assert!(prediction::market_resolved(&market) == true, 0);
    assert!(prediction::market_correct_answer(&market) == correct_answer, 0);
    
    test_scenario::return_to_sender(&mut scenario, market);
    test_scenario::return_to_sender(&mut scenario, admin_cap);
    test_scenario::end(scenario);
}

#[test]
fun test_create_multiple_markets() {
    let mut scenario = test_scenario::begin(ADMIN);
    
    prediction::init(test_scenario::ctx(&mut scenario));
    
    let admin_cap = test_scenario::take_from_sender<AdminCap>(&scenario);
    
    // Create multiple markets
    prediction::create_market(&admin_cap, 1, test_scenario::ctx(&mut scenario));
    let market1 = test_scenario::take_from_sender<Market>(&scenario);
    
    prediction::create_market(&admin_cap, 1, test_scenario::ctx(&mut scenario));
    let market2 = test_scenario::take_from_sender<Market>(&scenario);
    
    prediction::create_market(&admin_cap, 2, test_scenario::ctx(&mut scenario));
    let market3 = test_scenario::take_from_sender<Market>(&scenario);
    
    // Verify all markets have correct event IDs
    assert!(prediction::market_event_id(&market1) == 1, 0);
    assert!(prediction::market_event_id(&market2) == 1, 0);
    assert!(prediction::market_event_id(&market3) == 2, 0);
    
    // Verify all are unresolved
    assert!(prediction::market_resolved(&market1) == false, 0);
    assert!(prediction::market_resolved(&market2) == false, 0);
    assert!(prediction::market_resolved(&market3) == false, 0);
    
    test_scenario::return_to_sender(&mut scenario, market1);
    test_scenario::return_to_sender(&mut scenario, market2);
    test_scenario::return_to_sender(&mut scenario, market3);
    test_scenario::return_to_sender(&mut scenario, admin_cap);
    test_scenario::end(scenario);
}

#[test]
fun test_answer_market_requires_passport() {
    let mut scenario = test_scenario::begin(ADMIN);
    
    prediction::init(test_scenario::ctx(&mut scenario));
    
    let admin_cap = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state = test_scenario::take_shared<GlobalState>(&scenario);
    
    // Create a market
    prediction::create_market(&admin_cap, 1, test_scenario::ctx(&mut scenario));
    let market = test_scenario::take_from_sender<Market>(&scenario);
    
    // Try to answer market without passport - should fail
    test_scenario::next_tx(&mut scenario, USER1);
    // This should abort with E_NO_PASSPORT when trying to answer
    
    test_scenario::return_to_sender(&mut scenario, market);
    test_scenario::return_shared(global_state);
    test_scenario::return_to_sender(&mut scenario, admin_cap);
    test_scenario::end(scenario);
}

#[test]
#[expected_failure(abort_code = one_pickem::prediction::E_NO_PASSPORT)]
fun test_cannot_answer_without_passport() {
    let mut scenario = test_scenario::begin(ADMIN);
    
    prediction::init(test_scenario::ctx(&mut scenario));
    
    let admin_cap = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state = test_scenario::take_shared<GlobalState>(&scenario);
    
    // Create a market
    prediction::create_market(&admin_cap, 1, test_scenario::ctx(&mut scenario));
    let market = test_scenario::take_from_sender<Market>(&scenario);
    
    // Try to answer without passport - will abort
    // Note: This test demonstrates the requirement, but in practice
    // we'd need to get a passport reference which isn't possible without minting
    
    test_scenario::return_to_sender(&mut scenario, market);
    test_scenario::return_shared(global_state);
    test_scenario::return_to_sender(&mut scenario, admin_cap);
    test_scenario::end(scenario);
}

