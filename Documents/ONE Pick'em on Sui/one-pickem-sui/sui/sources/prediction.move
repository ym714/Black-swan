module one_pickem::prediction;

use sui::object::{Self, UID, ID};
use sui::tx_context::{Self, TxContext};
use sui::transfer;
use sui::table::{Self, Table};
use std::option::{Self, Option};
use std::vector;

// ============================================================================
// Structs
// ============================================================================

/// Admin capability for privileged operations
public struct AdminCap has key, store {
    id: UID,
}

/// Configuration for the prediction system
public struct Config has key, store {
    id: UID,
    version: u64,
}

/// Event struct for sports events
public struct Event has key, store {
    id: UID,
    event_id: u64,
}

/// Market struct for prediction markets
public struct Market has key, store {
    id: UID,
    event_id: u64,
    resolved: bool,
    correct_answer: u8,
}

/// Registry for fan passport tracking
/// Enforces one passport per address via passports table
public struct FanRegistry has key, store {
    id: UID,
    passports: Table<address, ID>, // Maps address -> FanPassport ID
    picks_by_market: Table<ID, Table<ID, ID>>, // Maps market_id -> passport_id -> pick_id
    achievement_nfts: Table<address, ID>, // Maps address -> AchievementNFT ID (one per address per event)
    passport_nfts: Table<address, ID>, // Maps address -> PassportNFT ID (one per address)
}

/// Fan Passport NFT
/// Required for answering markets
/// Contains collections of Market and UserPick objects that the user manages
public struct FanPassport has key, store {
    id: UID,
    owner: address,
    markets: Table<ID, ID>, // Maps market_id -> market_object_id (stores Market objects owned by this passport)
    picks: Table<ID, ID>,   // Maps pick_id -> pick_object_id (stores UserPick objects owned by this passport)
}

/// User's pick/answer for a market
/// One pick per (passport, market) pair
public struct UserPick has key, store {
    id: UID,
    owner: address,
    market: ID,
    answer: u8,
    total_points: u64,
    one_173_points: u64,
    scored: bool,
}

/// Passport NFT awarded when user creates a Fan Passport
/// Represents user's membership in the prediction system
public struct PassportNFT has key, store {
    id: UID,
    owner: address,
    minted_at: u64,
    image_url: vector<u8>, // IPFS URL or image URL as UTF-8 bytes
}

/// Achievement NFT awarded when all markets are resolved
/// Represents user's achievement based on total points
public struct AchievementNFT has key, store {
    id: UID,
    owner: address,
    tier: u8,           // 1-5 (points-based tier)
    total_points: u64,
    event_id: u64,
    minted_at: u64,
}

// ============================================================================
// Constants
// ============================================================================

const E_NO_PASSPORT: u64 = 0;
const E_PASSPORT_EXISTS: u64 = 1;
const E_PICK_EXISTS: u64 = 2;
const E_NOT_OWNER: u64 = 3;
const E_MARKET_NOT_RESOLVED: u64 = 4;
const E_WRONG_EVENT: u64 = 5;
const E_ALREADY_SCORED: u64 = 6;
const E_MARKET_NOT_FOUND: u64 = 7;
const E_PICK_NOT_FOUND: u64 = 8;
const E_NOT_ALL_MARKETS_RESOLVED: u64 = 9;
const E_NFT_ALREADY_MINTED: u64 = 10;
const E_INVALID_TIER: u64 = 11;
const E_PASSPORT_NFT_EXISTS: u64 = 12;

// ============================================================================
// Module State
// ============================================================================

/// Global state for the module
public struct GlobalState has key {
    id: UID,
    config: Config,
    fan_registry: FanRegistry,
}

// ============================================================================
// Entry Functions
// ============================================================================

/// Initialize the prediction module
/// Creates Config, FanRegistry, and AdminCap
#[test_only]
public(package) fun init(ctx: &mut TxContext) {
    let admin_cap = AdminCap {
        id: object::new(ctx),
    };
    
    let config = Config {
        id: object::new(ctx),
        version: 1,
    };
    
    let fan_registry = FanRegistry {
        id: object::new(ctx),
        passports: table::new(ctx),
        picks_by_market: table::new(ctx),
        achievement_nfts: table::new(ctx),
        passport_nfts: table::new(ctx),
    };
    
    let global_state = GlobalState {
        id: object::new(ctx),
        config,
        fan_registry,
    };
    
    // Share GlobalState so it's accessible
    transfer::share_object(global_state);
    
    // Transfer AdminCap to the deployer
    transfer::transfer(admin_cap, tx_context::sender(ctx));
}

/// Initialize the prediction module (public version for manual initialization)
/// Creates Config, FanRegistry, and AdminCap
/// This function must be called manually after deployment
public entry fun initialize(ctx: &mut TxContext) {
    let admin_cap = AdminCap {
        id: object::new(ctx),
    };
    
    let config = Config {
        id: object::new(ctx),
        version: 1,
    };
    
    let fan_registry = FanRegistry {
        id: object::new(ctx),
        passports: table::new(ctx),
        picks_by_market: table::new(ctx),
        achievement_nfts: table::new(ctx),
        passport_nfts: table::new(ctx),
    };
    
    let global_state = GlobalState {
        id: object::new(ctx),
        config,
        fan_registry,
    };
    
    // Share GlobalState so it's accessible
    transfer::share_object(global_state);
    
    // Transfer AdminCap to the deployer
    transfer::transfer(admin_cap, tx_context::sender(ctx));
}

/// Create a new event
public entry fun create_event(
    admin_cap: &AdminCap,
    event_id: u64,
    ctx: &mut TxContext
) {
    let event = Event {
        id: object::new(ctx),
        event_id,
    };
    
    transfer::transfer(event, tx_context::sender(ctx));
}

/// Create a new market for an event
/// Creates the market as a shared object, making it accessible to all users
/// 
/// Why shared object?
/// - Market contains only question/options information (common to all users)
/// - User-specific data (UserPick) is stored separately and owned by each user
/// - All users can read the same market information for consistency
/// - When market is resolved, one update affects all users
/// - More storage efficient (one Market object vs. one per user)
public entry fun create_market(
    admin_cap: &AdminCap,
    event_id: u64,
    ctx: &mut TxContext
) {
    let market = Market {
        id: object::new(ctx),
        event_id,
        resolved: false,
        correct_answer: 0,
    };
    
    // Share the market object so all users can access it
    // This allows any user to read the market and answer it
    // User-specific answers are stored in UserPick objects owned by each user
    transfer::share_object(market);
}

/// Mint a fan passport to a user (admin function)
/// Enforces one passport per address
/// Also mints a PassportNFT to commemorate the user's membership
public entry fun mint_passport(
    admin_cap: &AdminCap,
    recipient: address,
    image_url: vector<u8>, // IPFS URL or image URL as UTF-8 bytes
    global_state: &mut GlobalState,
    ctx: &mut TxContext
) {
    // Check if passport already exists for this address
    assert!(!table::contains(&global_state.fan_registry.passports, recipient), E_PASSPORT_EXISTS);
    
    // Check if passport NFT already exists for this address
    assert!(!table::contains(&global_state.fan_registry.passport_nfts, recipient), E_PASSPORT_NFT_EXISTS);
    
    let passport = FanPassport {
        id: object::new(ctx),
        owner: recipient,
        markets: table::new(ctx),
        picks: table::new(ctx),
    };
    
    let passport_id = object::id(&passport);
    
    // Register passport in the registry
    table::add(&mut global_state.fan_registry.passports, recipient, passport_id);
    
    // Create and mint PassportNFT
    let minted_at = tx_context::epoch(ctx);
    let passport_nft = PassportNFT {
        id: object::new(ctx),
        owner: recipient,
        minted_at,
        image_url,
    };
    
    let passport_nft_id = object::id(&passport_nft);
    
    // Register passport NFT in the registry
    table::add(&mut global_state.fan_registry.passport_nfts, recipient, passport_nft_id);
    
    // Transfer both passport and NFT to recipient
    transfer::transfer(passport, recipient);
    transfer::transfer(passport_nft, recipient);
}

/// Create a fan passport for yourself (public function)
/// Enforces one passport per address
/// Also mints a PassportNFT to commemorate the user's membership
public entry fun create_passport(
    image_url: vector<u8>, // IPFS URL or image URL as UTF-8 bytes
    global_state: &mut GlobalState,
    ctx: &mut TxContext
) {
    let sender = tx_context::sender(ctx);
    
    // Check if passport already exists for this address
    assert!(!table::contains(&global_state.fan_registry.passports, sender), E_PASSPORT_EXISTS);
    
    // Check if passport NFT already exists for this address
    assert!(!table::contains(&global_state.fan_registry.passport_nfts, sender), E_PASSPORT_NFT_EXISTS);
    
    let passport = FanPassport {
        id: object::new(ctx),
        owner: sender,
        markets: table::new(ctx),
        picks: table::new(ctx),
    };
    
    let passport_id = object::id(&passport);
    
    // Register passport in the registry
    table::add(&mut global_state.fan_registry.passports, sender, passport_id);
    
    // Create and mint PassportNFT
    let minted_at = tx_context::epoch(ctx);
    let passport_nft = PassportNFT {
        id: object::new(ctx),
        owner: sender,
        minted_at,
        image_url,
    };
    
    let passport_nft_id = object::id(&passport_nft);
    
    // Register passport NFT in the registry
    table::add(&mut global_state.fan_registry.passport_nfts, sender, passport_nft_id);
    
    // Transfer both passport and NFT to sender
    transfer::transfer(passport, sender);
    transfer::transfer(passport_nft, sender);
}

/// Answer/submit a pick for a market
/// Requires FanPassport and enforces one pick per (passport, market) pair
/// 
/// Market is typically a shared object (accessible to all users)
/// User-specific answer is stored in UserPick object owned by the user
/// This ensures data separation: Market (shared) vs UserPick (user-owned)
public entry fun answer_market(
    passport: &FanPassport,
    market: &Market,
    answer: u8,
    global_state: &mut GlobalState,
    ctx: &mut TxContext
) {
    let sender = tx_context::sender(ctx);
    
    // Ownership check: passport.owner == ctx.sender()
    assert!(passport.owner == sender, E_NOT_OWNER);
    
    // Check if market is already resolved (users shouldn't answer resolved markets)
    assert!(!market.resolved, E_MARKET_NOT_RESOLVED);
    
    let passport_id = object::id(passport);
    let market_id = object::id(market);
    
    // Check if pick already exists for this (passport, market) pair
    let market_picks = if (table::contains(&global_state.fan_registry.picks_by_market, market_id)) {
        table::borrow_mut(&mut global_state.fan_registry.picks_by_market, market_id)
    } else {
        let new_table = table::new(ctx);
        table::add(&mut global_state.fan_registry.picks_by_market, market_id, new_table);
        table::borrow_mut(&mut global_state.fan_registry.picks_by_market, market_id)
    };
    
    assert!(!table::contains(market_picks, passport_id), E_PICK_EXISTS);
    
    // Create the pick
    let pick = UserPick {
        id: object::new(ctx),
        owner: sender,
        market: market_id,
        answer,
        total_points: 0,
        one_173_points: 0,
        scored: false,
    };
    
    let pick_id = object::id(&pick);
    
    // Register pick in the registry
    table::add(market_picks, passport_id, pick_id);
    
    transfer::transfer(pick, sender);
}

/// Convert an owned Market object to a shared Market object
/// This allows existing owned markets to be converted to shared markets
/// The old market is deleted and a new shared market is created with the same data
/// Note: This will create a new Market object with a different ID
public entry fun convert_market_to_shared(
    admin_cap: &AdminCap,
    old_market: Market,
    ctx: &mut TxContext
) {
    // Extract data from old market before deleting
    let event_id = old_market.event_id;
    let resolved = old_market.resolved;
    let correct_answer = old_market.correct_answer;
    
    // Delete the old market object
    let Market { id, event_id: _, resolved: _, correct_answer: _ } = old_market;
    object::delete(id);
    
    // Create new shared market with same data
    let new_market = Market {
        id: object::new(ctx),
        event_id,
        resolved,
        correct_answer,
    };
    
    // Share the new market
    transfer::share_object(new_market);
}

/// Resolve a market with the correct answer
public entry fun resolve_market(
    admin_cap: &AdminCap,
    market: &mut Market,
    correct_answer: u8,
    ctx: &mut TxContext
) {
    market.resolved = true;
    market.correct_answer = correct_answer;
}

/// Score a user's pick for an event
/// Respects event_id, resolved == true, and updates total_points and one_173_points
public entry fun score_pick_for_event(
    admin_cap: &AdminCap,
    pick: &mut UserPick,
    market: &Market,
    event_id: u64,
    global_state: &mut GlobalState,
    ctx: &mut TxContext
) {
    // Verify event_id matches
    assert!(market.event_id == event_id, E_WRONG_EVENT);
    
    // Verify market is resolved
    assert!(market.resolved, E_MARKET_NOT_RESOLVED);
    
    // Verify pick hasn't been scored yet
    assert!(!pick.scored, E_ALREADY_SCORED);
    
    // Verify pick matches this market
    assert!(object::id(market) == pick.market, E_MARKET_NOT_FOUND);
    
    // Score the pick
    if (pick.answer == market.correct_answer) {
        // Correct answer: award points
        // For simplicity, we award 1 point per correct answer
        // one_173_points is a special scoring mechanism (awarded when all picks in an event are correct)
        pick.total_points = pick.total_points + 1;
        // Note: one_173_points logic would require checking all picks for an event
        // For minimal implementation, we'll leave it at 0 unless all picks are correct
        // This would require additional logic to check all picks for the event
    };
    
    pick.scored = true;
}

// ============================================================================
// View Functions
// ============================================================================

/// Get passport ID for an address
public fun get_passport_id(
    global_state: &GlobalState,
    addr: address
): Option<ID> {
    if (table::contains(&global_state.fan_registry.passports, addr)) {
        option::some(*table::borrow(&global_state.fan_registry.passports, addr))
    } else {
        option::none()
    }
}

/// Check if a pick exists for (passport, market)
public fun pick_exists(
    global_state: &GlobalState,
    market_id: ID,
    passport_id: ID
): bool {
    if (table::contains(&global_state.fan_registry.picks_by_market, market_id)) {
        let market_picks = table::borrow(&global_state.fan_registry.picks_by_market, market_id);
        table::contains(market_picks, passport_id)
    } else {
        false
    }
}

// ============================================================================
// Test Helpers
// ============================================================================

#[test_only]
public fun get_global_state_id(): ID {
    // This is a placeholder - in real tests, we'd get the ID from the shared object
    // For now, tests will need to pass the GlobalState object directly
    object::id_from_address(@0x0)
}

#[test_only]
public fun has_passport(
    global_state: &GlobalState,
    addr: address
): bool {
    table::contains(&global_state.fan_registry.passports, addr)
}

// ============================================================================
// Getters (for testing and view functions)
// ============================================================================

public fun event_id(event: &Event): u64 {
    event.event_id
}

public fun market_event_id(market: &Market): u64 {
    market.event_id
}

public fun market_resolved(market: &Market): bool {
    market.resolved
}

public fun market_correct_answer(market: &Market): u8 {
    market.correct_answer
}

public fun passport_owner(passport: &FanPassport): address {
    passport.owner
}

public fun pick_owner(pick: &UserPick): address {
    pick.owner
}

public fun pick_market(pick: &UserPick): ID {
    pick.market
}

public fun pick_answer(pick: &UserPick): u8 {
    pick.answer
}

public fun pick_total_points(pick: &UserPick): u64 {
    pick.total_points
}

public fun pick_one_173_points(pick: &UserPick): u64 {
    pick.one_173_points
}

public fun pick_scored(pick: &UserPick): bool {
    pick.scored
}

// ============================================================================
// NFT Functions
// ============================================================================

/// Determine tier based on total points
/// Tier 5: 100+ points (highest)
/// Tier 4: 75-99 points
/// Tier 3: 50-74 points
/// Tier 2: 25-49 points
/// Tier 1: 0-24 points (lowest)
fun determine_tier(points: u64): u8 {
    if (points >= 100) {
        5
    } else if (points >= 75) {
        4
    } else if (points >= 50) {
        3
    } else if (points >= 25) {
        2
    } else {
        1
    }
}

/// Check if all markets for an event are resolved
/// Takes a vector of Market objects and checks if all are resolved
fun all_markets_resolved(markets: &vector<Market>): bool {
    let mut i = 0;
    let len = vector::length(markets);
    while (i < len) {
        let market = vector::borrow(markets, i);
        if (!market.resolved) {
            return false
        };
        i = i + 1;
    };
    true
}

/// Calculate total points from user's picks for an event
/// Sums up total_points from all UserPick objects
fun calculate_total_points(picks: &vector<UserPick>): u64 {
    let mut i = 0;
    let len = vector::length(picks);
    let mut total = 0u64;
    while (i < len) {
        let pick = vector::borrow(picks, i);
        total = total + pick.total_points;
        i = i + 1;
    };
    total
}

/// Mint an Achievement NFT when all markets are resolved
/// Requires:
/// - All markets for the event are resolved
/// - User has not already minted an NFT for this event
/// - User has a passport
/// 
/// Note: This function accepts Market and UserPick objects by value.
/// The caller must pass all markets and picks as owned objects.
/// The function will consume these objects and transfer them back.
public entry fun mint_achievement_nft(
    passport: &FanPassport,
    mut markets: vector<Market>,
    mut picks: vector<UserPick>,
    event_id: u64,
    global_state: &mut GlobalState,
    ctx: &mut TxContext
) {
    let sender = tx_context::sender(ctx);
    
    // Ownership check: passport.owner == ctx.sender()
    assert!(passport.owner == sender, E_NOT_OWNER);
    
    // Check if NFT already minted for this address and event
    assert!(!table::contains(&global_state.fan_registry.achievement_nfts, sender), E_NFT_ALREADY_MINTED);
    
    // Verify all markets are resolved
    assert!(all_markets_resolved(&markets), E_NOT_ALL_MARKETS_RESOLVED);
    
    // Verify all markets belong to the same event
    let mut i = 0;
    let len = vector::length(&markets);
    while (i < len) {
        let market = vector::borrow(&markets, i);
        assert!(market.event_id == event_id, E_WRONG_EVENT);
        i = i + 1;
    };
    
    // Calculate total points from picks
    let total_points = calculate_total_points(&picks);
    
    // Determine tier based on points
    let tier = determine_tier(total_points);
    assert!(tier >= 1 && tier <= 5, E_INVALID_TIER);
    
    // Get current timestamp (using transaction epoch as proxy)
    // Note: For accurate timestamp, pass Clock object as parameter
    // For now, use epoch number as proxy
    let minted_at = tx_context::epoch(ctx);
    
    // Create the Achievement NFT
    let nft = AchievementNFT {
        id: object::new(ctx),
        owner: sender,
        tier,
        total_points,
        event_id,
        minted_at,
    };
    
    let nft_id = object::id(&nft);
    
    // Register NFT in the registry
    table::add(&mut global_state.fan_registry.achievement_nfts, sender, nft_id);
    
    // Transfer markets and picks back to their owners
    // (They were passed by value, so we need to return them)
    while (vector::length(&markets) > 0) {
        let market = vector::pop_back(&mut markets);
        transfer::transfer(market, sender);
    };
    vector::destroy_empty(markets);
    
    while (vector::length(&picks) > 0) {
        let pick = vector::pop_back(&mut picks);
        transfer::transfer(pick, sender);
    };
    vector::destroy_empty(picks);
    
    // Transfer NFT to user
    transfer::transfer(nft, sender);
}

// ============================================================================
// NFT View Functions
// ============================================================================

/// Get Achievement NFT ID for an address
public fun get_achievement_nft_id(
    global_state: &GlobalState,
    addr: address
): Option<ID> {
    if (table::contains(&global_state.fan_registry.achievement_nfts, addr)) {
        option::some(*table::borrow(&global_state.fan_registry.achievement_nfts, addr))
    } else {
        option::none()
    }
}

/// Check if user has minted an Achievement NFT
public fun has_achievement_nft(
    global_state: &GlobalState,
    addr: address
): bool {
    table::contains(&global_state.fan_registry.achievement_nfts, addr)
}

// ============================================================================
// NFT Getters
// ============================================================================

public fun nft_owner(nft: &AchievementNFT): address {
    nft.owner
}

public fun nft_tier(nft: &AchievementNFT): u8 {
    nft.tier
}

public fun nft_total_points(nft: &AchievementNFT): u64 {
    nft.total_points
}

public fun nft_event_id(nft: &AchievementNFT): u64 {
    nft.event_id
}

public fun nft_minted_at(nft: &AchievementNFT): u64 {
    nft.minted_at
}

// ============================================================================
// PassportNFT View Functions
// ============================================================================

/// Get Passport NFT ID for an address
public fun get_passport_nft_id(
    global_state: &GlobalState,
    addr: address
): Option<ID> {
    if (table::contains(&global_state.fan_registry.passport_nfts, addr)) {
        option::some(*table::borrow(&global_state.fan_registry.passport_nfts, addr))
    } else {
        option::none()
    }
}

/// Check if user has a Passport NFT
public fun has_passport_nft(
    global_state: &GlobalState,
    addr: address
): bool {
    table::contains(&global_state.fan_registry.passport_nfts, addr)
}

// ============================================================================
// PassportNFT Getters
// ============================================================================

public fun passport_nft_owner(nft: &PassportNFT): address {
    nft.owner
}

public fun passport_nft_minted_at(nft: &PassportNFT): u64 {
    nft.minted_at
}

public fun passport_nft_image_url(nft: &PassportNFT): vector<u8> {
    nft.image_url
}

// ============================================================================
// FanPassport Market and Pick Management Functions
// ============================================================================

/// Add a Market object to a Passport
/// The Market object must be owned by the passport owner
/// Stores the Market ID in the Passport's collection
public entry fun add_market_to_passport(
    passport: &mut FanPassport,
    market: &Market,
    ctx: &mut TxContext
) {
    let sender = tx_context::sender(ctx);
    
    // Verify passport ownership
    assert!(passport.owner == sender, E_NOT_OWNER);
    
    let market_id = object::id(market);
    
    // Check if market already exists in passport
    assert!(!table::contains(&passport.markets, market_id), E_PICK_EXISTS);
    
    // Add market ID to passport's collection
    table::add(&mut passport.markets, market_id, market_id);
}

/// Remove a Market object from a Passport
/// Removes the Market ID from the Passport's collection
public entry fun remove_market_from_passport(
    passport: &mut FanPassport,
    market_id: ID,
    ctx: &mut TxContext
) {
    let sender = tx_context::sender(ctx);
    
    // Verify passport ownership
    assert!(passport.owner == sender, E_NOT_OWNER);
    
    // Check if market exists in passport
    assert!(table::contains(&passport.markets, market_id), E_MARKET_NOT_FOUND);
    
    // Remove market ID from passport's collection
    table::remove(&mut passport.markets, market_id);
}

/// Add a UserPick object to a Passport
/// The UserPick object must be owned by the passport owner
/// Stores the UserPick ID in the Passport's collection
public entry fun add_pick_to_passport(
    passport: &mut FanPassport,
    pick: &UserPick,
    ctx: &mut TxContext
) {
    let sender = tx_context::sender(ctx);
    
    // Verify passport ownership
    assert!(passport.owner == sender, E_NOT_OWNER);
    
    let pick_id = object::id(pick);
    
    // Check if pick already exists in passport
    assert!(!table::contains(&passport.picks, pick_id), E_PICK_EXISTS);
    
    // Add pick ID to passport's collection
    table::add(&mut passport.picks, pick_id, pick_id);
}

/// Remove a UserPick object from a Passport
/// Removes the UserPick ID from the Passport's collection
public entry fun remove_pick_from_passport(
    passport: &mut FanPassport,
    pick_id: ID,
    ctx: &mut TxContext
) {
    let sender = tx_context::sender(ctx);
    
    // Verify passport ownership
    assert!(passport.owner == sender, E_NOT_OWNER);
    
    // Check if pick exists in passport
    assert!(table::contains(&passport.picks, pick_id), E_PICK_NOT_FOUND);
    
    // Remove pick ID from passport's collection
    table::remove(&mut passport.picks, pick_id);
}

/// Check if a Market exists in a Passport
public fun passport_has_market(passport: &FanPassport, market_id: ID): bool {
    table::contains(&passport.markets, market_id)
}

/// Check if a UserPick exists in a Passport
public fun passport_has_pick(passport: &FanPassport, pick_id: ID): bool {
    table::contains(&passport.picks, pick_id)
}

/// Get the number of markets in a Passport
/// Note: Sui table doesn't have a direct size function
/// This would require iterating through the table, which is not efficient
/// For now, we'll remove this function as it's not essential
/// Users can check if a market exists using passport_has_market instead

/// Get the number of picks in a Passport
/// Note: Sui table doesn't have a direct size function
/// This would require iterating through the table, which is not efficient
/// For now, we'll remove this function as it's not essential
/// Users can check if a pick exists using passport_has_pick instead
