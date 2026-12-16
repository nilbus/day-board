# Contract: check-offs, early gap ↑, shared gaps, and late ↓ push
# Capabilities: CHECK-1, CHECK-2, CHECK-3, CHECK-4, CHECK-5, CHECK-6, CHECK-7

Feature: Check-offs, gaps, and late push

  @CHECK-1 @CHECK-2 @CHECK-3
  Scenario: Finishing a lane block early shortens it and closing its gap pulls only that lane
    Given a fresh Wednesday school day starting at 9:46 AM
    When Locke checks off Math at 9:46 AM
    Then Locke's Math is from 9:20 AM to 9:46 AM
    And the gap control on Locke's Math shows 14 minutes
    When Locke closes the gap on Math
    Then the operation succeeds
    And Locke's Language Arts is from 9:46 AM to 10:31 AM
    And Locke's Typing is from 10:31 AM to 11:01 AM
    And Ed's Language Arts is from 9:20 AM to 10:10 AM
    And Family Hike is an Everyone event from 11:30 AM to 12:30 PM
    And Locke's Scripture Study is fixed from 2:00 PM to 2:30 PM
    And the schedule is valid

  @CHECK-4
  Scenario: An open gap expires when the next block starts on time
    Given a fresh Wednesday school day starting at 9:46 AM
    When Locke checks off Math at 9:46 AM
    Then the gap control on Locke's Math shows 14 minutes
    When the clock advances to 10:00 AM
    Then there is no gap control on Locke's Math
    And Locke's Language Arts is from 10:00 AM to 10:45 AM
    And Locke's Typing is from 10:45 AM to 11:15 AM
    When Locke closes the gap on Math
    Then the operation is refused

  @CHECK-1 @CHECK-2
  Scenario: One tap finishes a shared event for everyone and keeps its own gap
    Given a fresh Wednesday school day starting at 12:10 PM
    When Locke checks off the shared Family Hike at 12:15 PM
    Then Family Hike is done at 12:15 PM
    And the gap control above Family Hike shows 15 minutes
    When someone closes the gap above Family Hike
    Then the operation succeeds
    And Family Hike is an Everyone event from 11:30 AM to 12:15 PM
    And Lunch is an Everyone event from 12:15 PM to 12:45 PM
    And Locke's Personal Reading is from 12:45 PM to 1:15 PM
    And Ed's Duolingo is from 12:45 PM to 1:15 PM
    And the schedule is valid

  @CHECK-5
  Scenario: A shared event pulls earlier with both lanes only when both lanes are free above it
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

  @CHECK-6 @CHECK-7
  Scenario: Finishing late shows a late control and only shifts after it is used
    Given a fresh Wednesday school day starting at 10:20 AM
    When Ed checks off Language Arts at 10:20 AM
    Then the late control on Ed's Language Arts shows 10 minutes
    And Ed's Math starts at 10:10 AM
    When someone pushes the late control on Ed's Language Arts
    Then the operation succeeds
    And Ed's Language Arts is from 9:20 AM to 10:20 AM
    And Ed's Math is from 10:20 AM to 11:05 AM
    And Ed's Handwriting is from 11:05 AM to 11:25 AM
    And Family Hike is an Everyone event from 11:30 AM to 12:30 PM
    And the schedule is valid

  @CHECK-7
  Scenario: A late shared event pushes both lanes' following segment until the pins
    Given a fresh Wednesday school day starting at 12:45 PM
    When a parent checks off the shared Family Hike at 12:45 PM
    Then the late control on the Everyone event Family Hike shows 15 minutes
    When someone pushes the late control on the shared Family Hike
    Then the operation succeeds
    And Family Hike is an Everyone event from 11:30 AM to 12:45 PM
    And Lunch is an Everyone event from 12:45 PM to 1:15 PM
    And Locke's Personal Reading is from 1:15 PM to 1:45 PM
    And Ed's Duolingo is from 1:15 PM to 1:45 PM
    And Locke's Scripture Study is fixed from 2:00 PM to 2:30 PM
    And Ed's Piano is fixed from 2:00 PM to 2:30 PM
    And the schedule is valid
