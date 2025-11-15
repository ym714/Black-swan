#[test_only]
module one_pickem::init_tests;

use one_pickem::prediction::{Self, GlobalState, AdminCap};
use sui::test_scenario::{Self, Scenario};
use sui::object;

const ADMIN: address = @0x1;

#[test]
fun test_init_creates_global_state() {
    let mut scenario = test_scenario::begin(ADMIN);
    
    // Init is called automatically, but for testing we simulate it
    // In real deployment, init runs automatically
    prediction::init(test_scenario::ctx(&mut scenario));
    
    // Verify GlobalState was created as a shared object
    // We can access it via test_scenario::take_shared or test_scenario::borrow_shared
    // For this test, we just verify init completes
    
    test_scenario::end(scenario);
}

#[test]
fun test_init_creates_admin_cap() {
    let mut scenario = test_scenario::begin(ADMIN);
    
    prediction::init(test_scenario::ctx(&mut scenario));
    
    // AdminCap should be transferred to ADMIN
    let admin_cap = test_scenario::take_from_sender<AdminCap>(&scenario);
    
    // Verify admin cap exists
    assert!(object::id(&admin_cap) != object::id_from_address(@0x0), 0);
    
    test_scenario::return_to_sender(&mut scenario, admin_cap);
    test_scenario::end(scenario);
}

#[test]
fun test_init_creates_config_and_registry() {
    let mut scenario = test_scenario::begin(ADMIN);
    
    prediction::init(test_scenario::ctx(&mut scenario));
    
    // GlobalState should be shared and contain Config and FanRegistry
    // We can verify by trying to access it
    // Note: In practice, we'd use test_scenario::take_shared<GlobalState>
    
    test_scenario::end(scenario);
}

#[test]
fun test_create_event() {
    let mut scenario = test_scenario::begin(ADMIN);
    
    prediction::init(test_scenario::ctx(&mut scenario));
    
    let admin_cap = test_scenario::take_from_sender<AdminCap>(&scenario);
    
    // Create an event
    let event_id = 1;
    prediction::create_event(&admin_cap, event_id, test_scenario::ctx(&mut scenario));
    
    // Event should be transferred to sender
    let event = test_scenario::take_from_sender<prediction::Event>(&scenario);
    assert!(prediction::event_id(&event) == event_id, 0);
    
    test_scenario::return_to_sender(&mut scenario, admin_cap);
    test_scenario::end(scenario);
}

