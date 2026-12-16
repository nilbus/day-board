# Contract: skip, add, retime, and completed-block freeze
# Capabilities: EDIT-1, EDIT-2, EDIT-4

Feature: Parent editing: skip, add, retime

  @EDIT-1
  Scenario: Skipping a block closes its gap by default
    Given a fresh Wednesday school day starting at 8:45 AM
    When the parent skips Lunch closing the gap
    Then the operation succeeds
    And Locke's Personal Reading is from 12:30 PM to 1:00 PM
    And Ed's Duolingo is from 12:30 PM to 1:00 PM
    And Locke's Scripture Study is fixed from 2:00 PM to 2:30 PM
    And the schedule is valid

  @EDIT-1
  Scenario: Skipping a block can leave the gap open
    Given a fresh Wednesday school day starting at 8:45 AM
    When the parent skips Lunch leaving the gap
    Then the operation succeeds
    And Locke's Personal Reading is from 1:00 PM to 1:30 PM
    And Ed's Duolingo is from 1:00 PM to 1:30 PM
    And the schedule is valid

  @EDIT-2
  Scenario: Adding a block refuses conflicts with shared events
    Given a fresh Wednesday school day starting at 8:45 AM
    When the parent adds a block "Piano Practice" for Ed at 11:40 AM for 20 minutes
    Then the operation is refused

  @EDIT-2
  Scenario: Adding a block in a free slot succeeds
    Given a fresh Wednesday school day starting at 8:45 AM
    When the parent adds a block "Piano Practice" for Ed at 6:40 PM for 20 minutes
    Then the operation succeeds
    And the change includes adding "Piano Practice" for Ed
    And the schedule is valid

  @EDIT-2
  Scenario: Adding a block over flexible work cascades it safely
    Given a fresh Wednesday school day starting at 8:45 AM
    When the parent adds a block "Piano Practice" for Ed at 11:10 AM for 20 minutes
    Then the operation succeeds
    And the change includes adding "Piano Practice" for Ed
    And the schedule is valid

  @EDIT-4
  Scenario: Retiming a flexible block later pushes its lane tail around barriers
    Given a fresh Wednesday school day starting at 8:45 AM
    When the parent retimes Locke's Language Arts to start at 10:10 AM
    Then the operation succeeds
    And Locke's Language Arts is from 10:10 AM to 10:55 AM
    And Locke's Typing is from 10:55 AM to 11:25 AM
    And Family Hike is an Everyone event from 11:30 AM to 12:30 PM
    And the schedule is valid

  @EDIT-1
  Scenario: A completed block is frozen until reopened
    Given a fresh Wednesday school day starting at 9:46 AM
    When Locke checks off Math at 9:46 AM
    Then the operation succeeds
    When the parent retimes Locke's Math to start at 10:15 AM
    Then the operation is refused
