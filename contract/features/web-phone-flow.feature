# Contract: browser UI — phone direct manipulation, flow rules, barriers, and invalid-drop feedback
# Capabilities: FLOW-2, FLOW-3, FLOW-4, FLOW-5, FLOW-6, FLOW-7, FLOW-8, FLOW-9, FLOW-10, FLOW-11

Feature: Browser UI phone drag and resize flow

  @FLOW-2 @FLOW-3 @FLOW-6 @FLOW-9
  Scenario: Mouse drag moves Ed's Duolingo in 15-minute steps with a live bubble, flows its lane around barriers, updates the iPad, suppresses click, and logs Undo
    Given the sample Wednesday school day is in progress at 9:52 AM
    Then Ed's Language Arts is from 9:20 AM to 10:10 AM
    And Ed's Handwriting is from 10:55 AM to 11:15 AM
    When the parent drags Ed's Duolingo to 10:15 AM
    Then the operation succeeds
    And the last drag bubble showed "10:15 AM"
    And Ed's Duolingo is from 10:15 AM to 10:45 AM
    And Ed's Math is from 10:45 AM to 11:30 AM
    And Ed's Handwriting is from 1:00 PM to 1:20 PM
    And Family Hike is an Everyone event from 11:30 AM to 12:30 PM
    And Lunch is an Everyone event from 12:30 PM to 1:00 PM
    And Ed's Piano is fixed from 2:00 PM to 2:30 PM
    And Ed's Scripture Study is from 2:30 PM to 3:15 PM
    And Locke's Language Arts is from 10:00 AM to 10:45 AM
    And Ed's Language Arts is from 9:20 AM to 10:10 AM
    And the schedule is valid
    And the phone shows an Undo toast
    And the block editor did not open from the drag
    And the phone Activity log records "Moved “Duolingo” to 10:15 AM"

  @FLOW-3 @UNDO-2
  Scenario: Undoing a drag from the Undo toast restores the schedule and records the undo
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the parent drags Ed's Duolingo to 10:15 AM
    Then the operation succeeds
    And the phone shows an Undo toast
    When the parent taps the phone toast Undo
    Then the operation succeeds
    And Ed's Duolingo is from 1:00 PM to 1:30 PM
    And Ed's Math is from 10:10 AM to 10:55 AM
    And Ed's Handwriting is from 10:55 AM to 11:15 AM
    And the phone Activity log records the undo
    And the schedule is valid

  @FLOW-2 @FLOW-3 @FLOW-8
  Scenario: Resizing a lane block from the bottom handle snaps to the grid, shows a duration bubble, pulls its lane, and offers Undo
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the parent resizes Locke's Language Arts to 30 minutes
    Then the operation succeeds
    And the last drag bubble showed "30 min"
    And Locke's Language Arts is from 10:00 AM to 10:30 AM
    And Locke's Typing is from 10:30 AM to 11:00 AM
    And Family Hike is an Everyone event from 11:30 AM to 12:30 PM
    And Ed's Math is from 10:10 AM to 10:55 AM
    And the schedule is valid
    And the phone shows an Undo toast
    And the phone Activity log records "Resized “Language Arts” to 30 min"

  @FLOW-2 @FLOW-4
  Scenario: Active blocks can be resized but not dragged, and pinned or completed blocks are full barriers
    Given the sample Wednesday school day is in progress at 9:52 AM
    Then the phone shows Ed's Piano as pinned
    And the phone does not allow dragging Ed's Piano
    And the phone does not offer a resize handle for Ed's Piano
    And the phone shows Locke's Math as completed
    And the phone does not allow dragging Locke's Math
    And the phone does not offer a resize handle for Locke's Math
    And the phone shows Ed's Language Arts as in progress
    And the phone does not allow dragging Ed's Language Arts
    And the phone allows resizing Ed's Language Arts
    When the parent drags Ed's Language Arts to 10:15 AM
    Then the operation is refused
    When the parent resizes Ed's Language Arts to 45 minutes
    Then the operation succeeds
    And Ed's Language Arts is from 9:20 AM to 10:05 AM
    When the parent resizes Ed's Language Arts to 30 minutes
    Then the operation is refused
    And Ed's Language Arts is from 9:20 AM to 10:05 AM
    And the schedule is valid

  @FLOW-3 @FLOW-7
  Scenario: Dragging the Everyone event later is collision-only and cascades the events it overlaps
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the parent drags the Everyone event Family Hike to 11:45 AM
    Then the operation succeeds
    And the last drag bubble showed "11:45 AM"
    And Family Hike is an Everyone event from 11:45 AM to 12:45 PM
    And Lunch is an Everyone event from 12:45 PM to 1:15 PM
    And Locke's Personal Reading is from 1:15 PM to 1:45 PM
    And Ed's Duolingo is from 1:15 PM to 1:45 PM
    And Locke's Typing is from 10:45 AM to 11:15 AM
    And Star Wars is an Everyone event from 3:15 PM to 5:15 PM
    And Locke's Scripture Study is fixed from 2:00 PM to 2:30 PM
    And the schedule is valid

  @FLOW-2 @FLOW-8
  Scenario: Shrinking the Everyone event pulls both lanes and the shared segment up to the pins
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the parent resizes the Everyone event Family Hike to 30 minutes
    Then the operation succeeds
    And the last drag bubble showed "30 min"
    And Family Hike is an Everyone event from 11:30 AM to 12:00 PM
    And Lunch is an Everyone event from 12:00 PM to 12:30 PM
    And Locke's Personal Reading is from 12:30 PM to 1:00 PM
    And Ed's Duolingo is from 12:30 PM to 1:00 PM
    And Locke's Scripture Study is fixed from 2:00 PM to 2:30 PM
    And Ed's Piano is fixed from 2:00 PM to 2:30 PM
    And Locke's Handwriting is from 2:30 PM to 3:15 PM
    And the schedule is valid

  @FLOW-2 @FLOW-3 @FLOW-8
  Scenario: Growing the Everyone event pushes following events later up to barriers
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the parent resizes the Everyone event Family Hike to 90 minutes
    Then the operation succeeds
    And the last drag bubble showed "1h 30m"
    And Family Hike is an Everyone event from 11:30 AM to 1:00 PM
    And Lunch is an Everyone event from 1:00 PM to 1:30 PM
    And Locke's Personal Reading is from 1:30 PM to 2:00 PM
    And Ed's Duolingo is from 1:30 PM to 2:00 PM
    And Locke's Scripture Study is fixed from 2:00 PM to 2:30 PM
    And Star Wars is an Everyone event from 3:15 PM to 5:15 PM
    And the schedule is valid

  @FLOW-4 @FLOW-5 @FLOW-11
  Scenario: Invalid drops onto a fixed block or past day end show red can't-drop feedback, snap back with a refusal toast, and leave the day unchanged
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the parent drags Ed's Duolingo to 2:00 PM
    Then the operation is refused
    And the last drag was marked invalid with the label "can’t drop"
    And the last drag bubble showed "2:00 PM"
    And the phone shows the refusal toast "fixed event is in the way"
    And Ed's Duolingo is from 1:00 PM to 1:30 PM
    And Ed's Piano is fixed from 2:00 PM to 2:30 PM
    And the schedule is valid
    When the parent drags the Everyone event Family Hike to 5:00 PM
    Then the operation succeeds
    And Family Hike is an Everyone event from 5:00 PM to 6:00 PM
    And Star Wars is an Everyone event from 6:00 PM to 8:00 PM
    And the schedule is valid
    When the parent drags the Everyone event Family Hike to 5:15 PM
    Then the operation is refused
    And the last drag was marked invalid with the label "can’t drop"
    And the phone shows the refusal toast "past the end of the schedule"
    And Family Hike is an Everyone event from 5:00 PM to 6:00 PM
    And Star Wars is an Everyone event from 6:00 PM to 8:00 PM
    And the schedule is valid

  @FLOW-2
  Scenario: Touch long-press moves a block, a quick swipe scrolls instead of dragging, and dragging near the edge auto-scrolls
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the parent swipes on Ed's Math to scroll the phone timeline
    Then the phone timeline scrolls without starting a drag or opening the editor
    When the parent long-presses and drags Locke's Typing to 11:00 AM
    Then the operation succeeds
    And the last drag bubble showed "11:00 AM"
    And Locke's Typing is from 11:00 AM to 11:30 AM
    And the schedule is valid
    When the parent starts dragging Locke's Language Arts and holds near the bottom edge of the phone timeline
    Then the phone timeline auto-scrolls while the drag bubble is visible
    When the parent releases the drag

  @FLOW-10 @SCHED-4
  Scenario: Dragging on the Weekdays plan uses flow rules and leaves today untouched
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the parent drags Ed's Duolingo on the Weekdays plan to 10:15 AM
    Then the operation succeeds
    And the last drag bubble showed "10:15 AM"
    And the Weekdays plan is valid
    And Ed's Duolingo starts at 10:15 AM on the Weekdays plan
    And Ed's Math starts at 10:45 AM on the Weekdays plan
    And Ed's Handwriting starts at 1:00 PM on the Weekdays plan
    And Ed's Duolingo starts at 1:00 PM

  @FLOW-10
  Scenario: Resizing on the Weekdays plan uses flow rules without active locks
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the parent resizes Locke's Language Arts to 30 minutes on the Weekdays plan
    Then the operation succeeds
    And the Weekdays plan is valid
    And Locke's Language Arts ends at 10:30 AM on the Weekdays plan
    And Locke's Typing starts at 10:30 AM on the Weekdays plan
    And Locke's Typing starts at 10:45 AM
