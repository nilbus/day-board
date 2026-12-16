# Contract: parent phone timeline flow rules for drag and resize
# Capabilities: FLOW-4, FLOW-6, FLOW-7, FLOW-8, FLOW-9, FLOW-10, FLOW-11

Feature: Parent timeline drag and resize flow

  @FLOW-6
  Scenario: Dragging a lane event pushes its lane and flows pushed events around Everyone events and pins
    Given a fresh Wednesday school day starting at 8:45 AM
    When the parent drags Ed's Duolingo to 10:15 AM
    Then the operation succeeds
    And the schedule is valid
    And Ed's Language Arts is from 9:20 AM to 10:10 AM
    And Ed's Duolingo is from 10:15 AM to 10:45 AM
    And Ed's Math is from 10:45 AM to 11:30 AM
    And Family Hike is an Everyone event from 11:30 AM to 12:30 PM
    And Lunch is an Everyone event from 12:30 PM to 1:00 PM
    And Ed's Handwriting is from 1:00 PM to 1:20 PM
    And Ed's Piano is fixed from 2:00 PM to 2:30 PM
    And Ed's Scripture Study is from 2:30 PM to 3:15 PM
    And Locke's Language Arts is from 10:00 AM to 10:45 AM
    And Locke's Typing is from 10:45 AM to 11:15 AM
    And Locke's Personal Reading is from 1:00 PM to 1:30 PM
    And Locke's Handwriting is from 2:30 PM to 3:15 PM
    And Star Wars is an Everyone event from 3:15 PM to 5:15 PM
    And the change moved no Everyone events

  @FLOW-6
  Scenario: Dragging a lane event onto an Everyone event moves it and cascades overlapped Everyone events
    Given a fresh Wednesday school day starting at 8:45 AM
    When the parent drags Ed's Duolingo to 11:30 AM
    Then the operation succeeds
    And the schedule is valid
    And Ed's Duolingo is from 11:30 AM to 12:00 PM
    And Family Hike is an Everyone event from 12:00 PM to 1:00 PM
    And Lunch is an Everyone event from 1:00 PM to 1:30 PM
    And Locke's Personal Reading is from 1:30 PM to 2:00 PM
    And Ed's Scripture Study is from 2:30 PM to 3:15 PM
    And Star Wars is an Everyone event from 3:15 PM to 5:15 PM

  @FLOW-7
  Scenario: Dragging an Everyone event earlier is collision-only
    Given a fresh Wednesday school day starting at 8:45 AM
    When the parent drags the Everyone event Family Hike to 11:15 AM
    Then the operation succeeds
    And Family Hike is an Everyone event from 11:15 AM to 12:15 PM
    And Lunch is an Everyone event from 12:30 PM to 1:00 PM
    And Star Wars is an Everyone event from 3:15 PM to 5:15 PM
    And the schedule is valid

  @FLOW-7
  Scenario: Dragging an Everyone event later pushes only the events it overlaps
    Given a fresh Wednesday school day starting at 8:45 AM
    When the parent drags the Everyone event Family Hike to 11:45 AM
    Then the operation succeeds
    And Family Hike is an Everyone event from 11:45 AM to 12:45 PM
    And Lunch is an Everyone event from 12:45 PM to 1:15 PM
    And Locke's Personal Reading is from 1:15 PM to 1:45 PM
    And Ed's Duolingo is from 1:15 PM to 1:45 PM
    And Star Wars is an Everyone event from 3:15 PM to 5:15 PM
    And the schedule is valid

  @FLOW-8
  Scenario: Shrinking a lane event pulls only following lane blocks up to the next barrier
    Given a fresh Wednesday school day starting at 8:45 AM
    When the parent resizes Locke's Language Arts to 30 minutes
    Then the operation succeeds
    And Locke's Language Arts is from 10:00 AM to 10:30 AM
    And Locke's Typing is from 10:30 AM to 11:00 AM
    And Family Hike is an Everyone event from 11:30 AM to 12:30 PM
    And Ed's Math is from 10:10 AM to 10:55 AM
    And the schedule is valid

  @FLOW-8
  Scenario: Shrinking an Everyone event pulls both lanes and the shared segment up to the next pin
    Given a fresh Wednesday school day starting at 8:45 AM
    When the parent resizes the Everyone event Family Hike to 30 minutes
    Then the operation succeeds
    And Family Hike is an Everyone event from 11:30 AM to 12:00 PM
    And Lunch is an Everyone event from 12:00 PM to 12:30 PM
    And Locke's Personal Reading is from 12:30 PM to 1:00 PM
    And Ed's Duolingo is from 12:30 PM to 1:00 PM
    And Locke's Scripture Study is fixed from 2:00 PM to 2:30 PM
    And Ed's Piano is fixed from 2:00 PM to 2:30 PM
    And Locke's Handwriting is from 2:30 PM to 3:15 PM
    And the schedule is valid

  @FLOW-8
  Scenario: Growing an Everyone event pushes following events later up to barriers
    Given a fresh Wednesday school day starting at 8:45 AM
    When the parent resizes the Everyone event Family Hike to 90 minutes
    Then the operation succeeds
    And Family Hike is an Everyone event from 11:30 AM to 1:00 PM
    And Lunch is an Everyone event from 1:00 PM to 1:30 PM
    And Locke's Personal Reading is from 1:30 PM to 2:00 PM
    And Ed's Duolingo is from 1:30 PM to 2:00 PM
    And Locke's Scripture Study is fixed from 2:00 PM to 2:30 PM
    And Star Wars is an Everyone event from 3:15 PM to 5:15 PM
    And the schedule is valid

  @FLOW-4
  Scenario: Pinned and in-progress blocks obey barrier rules
    Given a fresh Wednesday school day starting at 9:52 AM
    When the parent drags Ed's Piano to 11:40 AM
    Then the operation is refused
    When the parent resizes Ed's Language Arts to 45 minutes
    Then the operation succeeds
    And Ed's Language Arts is from 9:20 AM to 10:05 AM
    When the parent drags Ed's Language Arts to 10:15 AM
    Then the operation is refused
    When the parent resizes Ed's Language Arts to 30 minutes
    Then the operation is refused

  @FLOW-4
  Scenario: A completed block cannot be dragged or resized
    Given a fresh Wednesday school day starting at 9:46 AM
    When Locke checks off Math at 9:46 AM
    Then the operation succeeds
    When the parent drags Locke's Math to 10:15 AM
    Then the operation is refused
    When the parent resizes Locke's Math to 30 minutes
    Then the operation is refused

  @FLOW-4 @FLOW-11
  Scenario: Drops into pins, into the past, under 15 minutes, or past day end are refused
    Given a fresh Wednesday school day starting at 8:45 AM
    When the parent drags Ed's Duolingo to 2:00 PM
    Then the operation is refused
    And the refusal reason is "pinned"
    When the parent drags Ed's Duolingo to 8:30 AM
    Then the operation is refused
    When the parent resizes the Everyone event Star Wars to 10 minutes
    Then the operation is refused
    When the parent drags the Everyone event Star Wars to 6:00 PM
    Then the operation is refused
    And the refusal reason is "overflow"

  @FLOW-9
  Scenario: Existing off-grid times remain until touched
    Given a fresh Wednesday school day starting at 8:45 AM
    Then Locke's Math is from 9:20 AM to 10:00 AM
    And Ed's Language Arts is from 9:20 AM to 10:10 AM
    And Ed's Handwriting is from 10:55 AM to 11:15 AM
    When the parent drags Ed's Duolingo to 10:15 AM
    Then the operation succeeds
    And Locke's Math is from 9:20 AM to 10:00 AM
    And Ed's Language Arts is from 9:20 AM to 10:10 AM
    And Locke's Language Arts is from 10:00 AM to 10:45 AM
    And the schedule is valid

  @FLOW-10 @SCHED-4
  Scenario: Dragging on the Wednesday template uses flow rules and leaves today untouched
    Given a fresh Wednesday school day starting at 8:45 AM
    When the parent drags Ed's Duolingo on the Wednesday template to 10:15 AM
    Then the operation succeeds
    And the Wednesday template is valid
    And Ed's Duolingo starts at 10:15 AM on the Wednesday template
    And Ed's Math starts at 10:45 AM on the Wednesday template
    And Ed's Handwriting starts at 1:00 PM on the Wednesday template
    And Ed's Duolingo starts at 1:00 PM

  @FLOW-10
  Scenario: Resizing on the Wednesday template uses flow rules without active locks
    Given a fresh Wednesday school day starting at 9:52 AM
    When the parent resizes Locke's Language Arts to 30 minutes on the Wednesday template
    Then the operation succeeds
    And the Wednesday template is valid
    And Locke's Language Arts ends at 10:30 AM on the Wednesday template
    And Locke's Typing starts at 10:30 AM on the Wednesday template
    And Locke's Typing starts at 10:45 AM
