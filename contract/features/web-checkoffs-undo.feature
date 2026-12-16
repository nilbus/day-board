# Contract: browser UI — check-offs, gap ↑, late ↓, parent notification, and undo
# Capabilities: CHECK-1, CHECK-2, CHECK-3, CHECK-4, CHECK-5, CHECK-6, CHECK-7, CHECK-8, UNDO-1, UNDO-2

Feature: Browser UI check-offs, gaps, late push, and undo

  @CHECK-1 @CHECK-2
  Scenario: Checking off an in-progress lane block early records actor/time, shortens it, opens a live gap, and notifies the phone
    Given the sample Wednesday school day is in progress at 9:52 AM
    When Ed checks off Language Arts at 9:52 AM
    Then the operation succeeds
    And Ed's Language Arts is from 9:20 AM to 9:52 AM
    And the iPad shows Ed's Language Arts done early from 9:20 AM to 9:52 AM
    And the gap control on Ed's Language Arts shows 18 minutes
    And Ed's Math is from 10:10 AM to 10:55 AM
    And the phone shows a completed-block notification for Ed finishing Language Arts early
    And the phone Activity log shows Ed's completion with actor and time
    And the schedule is valid

  @CHECK-2 @CHECK-3
  Scenario: Closing Locke's live lane gap pulls only Locke's lane up to the shared barrier
    Given the sample Wednesday school day is in progress at 9:52 AM
    Then the gap control on Locke's Math shows 8 minutes
    When Locke closes the gap on Math
    Then the operation succeeds
    And Locke's Language Arts is from 9:52 AM to 10:37 AM
    And Locke's Typing is from 10:37 AM to 11:07 AM
    And Ed's Language Arts is from 9:20 AM to 10:10 AM
    And Family Hike is an Everyone event from 11:30 AM to 12:30 PM
    And Lunch is an Everyone event from 12:30 PM to 1:00 PM
    And Locke's Scripture Study is fixed from 2:00 PM to 2:30 PM
    And the schedule is valid

  @CHECK-4
  Scenario: An open lane gap expires when the next block starts on time
    Given the sample Wednesday school day is in progress at 9:52 AM
    Then the gap control on Locke's Math shows 8 minutes
    When the clock advances to 10:02 AM
    Then there is no gap control on Locke's Math
    And Locke's Language Arts is from 10:00 AM to 10:45 AM
    When Locke closes the gap on Math
    Then the operation is refused

  @CHECK-5
  Scenario: Closing the shared pre-gap pulls both lanes and shared events earlier up to the pins
    Given the sample Wednesday school day is in progress at 9:52 AM
    Then the gap control above Family Hike shows 15 minutes
    When someone closes the gap above Family Hike
    Then the operation succeeds
    And Family Hike is an Everyone event from 11:15 AM to 12:15 PM
    And Lunch is an Everyone event from 12:15 PM to 12:45 PM
    And Locke's Personal Reading is from 12:45 PM to 1:15 PM
    And Ed's Duolingo is from 12:45 PM to 1:15 PM
    And Locke's Scripture Study is fixed from 2:00 PM to 2:30 PM
    And Ed's Piano is fixed from 2:00 PM to 2:30 PM
    And the schedule is valid

  @CHECK-1 @CHECK-2
  Scenario: One tap finishes a shared event for everyone, opens its shared gap, and a completed block is frozen until reopened
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the clock advances to 11:32 AM
    When Locke checks off the shared Family Hike at 11:32 AM
    Then the operation succeeds
    And Family Hike is done at 11:32 AM
    And the gap control above Family Hike shows 58 minutes
    And the phone shows a shared-event completion notification for Family Hike
    When the parent taps Locke's Math on the phone timeline
    Then the operation succeeds
    And the block editor says the block is completed and offers Reopen block
    When the parent reopens Locke's Math
    Then the operation succeeds
    And Locke's "Math" is no longer done

  @CHECK-6 @CHECK-7
  Scenario: Finishing a lane block late shows an overrun control and pushes only its lane after ↓ is tapped
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the clock advances to 10:12 AM
    When Ed checks off Language Arts at 10:12 AM
    Then the operation succeeds
    And the late control on Ed's Language Arts shows 2 minutes
    And Ed's Math is from 10:10 AM to 10:55 AM
    And the phone shows a completed-block notification for Ed finishing Language Arts late
    When someone pushes the late control on Ed's Language Arts
    Then the operation succeeds
    And Ed's Language Arts is from 9:20 AM to 10:12 AM
    And Ed's Math is from 10:12 AM to 10:57 AM
    And Ed's Handwriting is from 10:57 AM to 11:17 AM
    And Family Hike is an Everyone event from 11:30 AM to 12:30 PM
    And Locke's Scripture Study is fixed from 2:00 PM to 2:30 PM
    And the schedule is valid

  @CHECK-7
  Scenario: A late shared event shows a late control and pushes both lanes and shared events up to the pins
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the clock advances to 12:47 PM
    When a parent checks off the shared Family Hike at 12:47 PM
    Then the operation succeeds
    And the late control on the Everyone event Family Hike shows 17 minutes
    When someone pushes the late control on the shared Family Hike
    Then the operation succeeds
    And Family Hike is an Everyone event from 11:30 AM to 12:47 PM
    And Lunch is an Everyone event from 12:47 PM to 1:17 PM
    And Locke's Personal Reading is from 1:17 PM to 1:47 PM
    And Ed's Duolingo is from 1:17 PM to 1:47 PM
    And Locke's Scripture Study is fixed from 2:00 PM to 2:30 PM
    And Ed's Piano is fixed from 2:00 PM to 2:30 PM
    And the schedule is valid

  @CHECK-8 @UNDO-1 @UNDO-2
  Scenario: iPad gap ↑ notifies the parent phone with Undo, is attributed in Activity, and can be undone from phone and iPad Undo history
    Given the sample Wednesday school day is in progress at 9:52 AM
    When Locke closes the gap on Math
    Then the operation succeeds
    And the iPad shows an Undo chip on its toast
    And the phone shows a timing-change notification with an Undo action naming Locke
    When the parent taps Undo on the phone notification
    Then the operation succeeds
    And Locke's Language Arts is from 10:00 AM to 10:45 AM
    And the phone Activity log records Locke closing the gap
    And the phone Activity log records the undo
    When Locke closes the gap on Math
    When the parent opens Undo history on the iPad
    Then the Undo history lists "Locke closed the gap" with an Undo action
    When someone undoes the latest timing change on the iPad
    Then the operation succeeds
    And Locke's Language Arts is from 10:00 AM to 10:45 AM
    And the Undo history shows that timing change as undone
