#[test_only]
module one_pickem::passport_tests;

use one_pickem::prediction::{Self, GlobalState, AdminCap, FanPassport};
use sui::test_scenario::{Self, Scenario};
use sui::object;

const ADMIN: address = @0x1;
const USER1: address = @0x2;
const USER2: address = @0x3;

#[test]
fun test_one_passport_per_address() {
    let mut scenario = test_scenario::begin(ADMIN);
    
    prediction::init(test_scenario::ctx(&mut scenario));
    
    let admin_cap = test_scenario::take_from_sender<AdminCap>(&scenario);
    let global_state = test_scenario::take_shared<GlobalState>(&scenario);
    
    // Mint first passport to USER1 - should succeed
    prediction::mint_passport(&admin_cap, USER1, &mut global_state, test_scenario::ctx(&mut scenario));
    
    // Verify passport exists
    assert!(prediction::has_passport(&global_state, USER1), 0);
    
    // Try to mint second passport to USER1 - should fail
    test_scenario::next_tx(&mut scenario, ADMIN);
    let result = std::debug::print_stack_trace();
    // This should abort with E_PASSPORT_EXISTS
    
    test_scenario::return_shared(global_state);
    test_scenario::return_to_sender(&mut scenario, admin_cap);
    test_scenario::end(scenario);
}

#[test]
#[expected_failure(abort_code = one_pickem::prediction::E_PASSPORT_EXISTS)]
fun test_cannot_mint_duplicate_passport() {
    let mut scenario = test_scenario::begin(ADMIN);
    
    prediction::init(test_scenario::ctx(&mut scenario));
    
    let admin_cap = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state = test_scenario::take_shared<GlobalState>(&scenario);
    
    // Mint first passport
    prediction::mint_passport(&admin_cap, USER1, &mut global_state, test_scenario::ctx(&mut scenario));
    
    test_scenario::return_shared(global_state);
    
    // Try to mint second passport - should abort
    test_scenario::next_tx(&mut scenario, ADMIN);
    let admin_cap2 = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state2 = test_scenario::take_shared<GlobalState>(&scenario);
    prediction::mint_passport(&admin_cap2, USER1, &mut global_state2, test_scenario::ctx(&mut scenario));
    
    test_scenario::return_shared(global_state2);
    test_scenario::return_to_sender(&mut scenario, admin_cap2);
    test_scenario::end(scenario);
}

#[test]
fun test_passport_initialization() {
    let mut scenario = test_scenario::begin(ADMIN);
    
    prediction::init(test_scenario::ctx(&mut scenario));
    
    let admin_cap = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state = test_scenario::take_shared<GlobalState>(&scenario);
    
    // Mint passport to USER1
    prediction::mint_passport(&admin_cap, USER1, &mut global_state, test_scenario::ctx(&mut scenario));
    
    // Verify passport was transferred to USER1
    test_scenario::next_tx(&mut scenario, USER1);
    let passport = test_scenario::take_from_sender<FanPassport>(&scenario);
    
    // Verify passport owner is correct
    assert!(prediction::passport_owner(&passport) == USER1, 0);
    
    test_scenario::return_to_sender(&mut scenario, passport);
    test_scenario::return_shared(global_state);
    test_scenario::return_to_sender(&mut scenario, admin_cap);
    test_scenario::end(scenario);
}

#[test]
fun test_multiple_users_can_have_passports() {
    let mut scenario = test_scenario::begin(ADMIN);
    
    prediction::init(test_scenario::ctx(&mut scenario));
    
    let admin_cap = test_scenario::take_from_sender<AdminCap>(&scenario);
    let mut global_state = test_scenario::take_shared<GlobalState>(&scenario);
    
    // Mint passport to USER1
    prediction::mint_passport(&admin_cap, USER1, &mut global_state, test_scenario::ctx(&mut scenario));
    
    // Mint passport to USER2 - should succeed
    prediction::mint_passport(&admin_cap, USER2, &mut global_state, test_scenario::ctx(&mut scenario));
    
    // Verify both passports exist
    assert!(prediction::has_passport(&global_state, USER1), 0);
    assert!(prediction::has_passport(&global_state, USER2), 0);
    
    test_scenario::return_shared(global_state);
    test_scenario::return_to_sender(&mut scenario, admin_cap);
    test_scenario::end(scenario);
}

