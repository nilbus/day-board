# Contract: browser UI — quick offset preview/undo, block editor, skip, add, and Weekdays update
# Capabilities: OFFSET-1, OFFSET-2, OFFSET-3, EDIT-1, EDIT-2, EDIT-3, EDIT-5, SCHED-4, SCHED-5, UNDO-2

Feature: Browser UI quick offset, block editor, skip, and add

  @OFFSET-1 @OFFSET-2 @SCHED-5 @UNDO-2
  Scenario: Quick offset preview offers live changes, recurring option, Cancel, and Apply +15 with Undo
    Given the sample Wednesday school day is in progress at 9:52 AM
    Then the phone Today tab shows quick offset chips -15, -10, -5, +5, +10, +15
    When the parent selects the +15 minute quick offset chip
    Then the quick offset preview shows a live preview of +15 minutes with changes, an option to also update the recurring plan, Cancel, and Apply
    When the parent ticks the recurring plan option in the quick offset preview
    Then the quick offset preview says the recurring weekdays plan will get the same shift
    When the parent unticks the recurring plan option in the quick offset preview
    Then the quick offset preview again says only today changes
    When the parent cancels the quick offset preview
    Then the quick offset preview is closed
    When the parent selects the +15 minute quick offset chip
    And the parent applies the previewed quick offset
    Then the operation succeeds
    And Ed's Language Arts is from 9:20 AM to 10:25 AM
    And Locke's Language Arts is from 10:15 AM to 11:00 AM
    And Family Hike is an Everyone event from 11:45 AM to 12:45 PM
    And Locke's Scripture Study is fixed from 2:00 PM to 2:30 PM
    And Ed's Piano is fixed from 2:00 PM to 2:30 PM
    And the schedule is valid
    And the phone shows an Undo toast
    And the phone Activity log records "Shifted the day later by 15 min"
    When the parent taps the phone toast Undo
    Then the operation succeeds
    And Ed's Language Arts is from 9:20 AM to 10:10 AM
    And Family Hike is an Everyone event from 11:30 AM to 12:30 PM
    And the schedule is valid

  @OFFSET-1 @OFFSET-3 @SCHED-5
  Scenario: Quick offset earlier pulls upcoming flexible blocks without moving active work or pins and offers Undo
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the parent applies a family quick offset of -15 minutes
    Then the operation succeeds
    And Ed's Language Arts is from 9:20 AM to 10:10 AM
    And Locke's Language Arts is from 9:52 AM to 10:37 AM
    And Ed's Math is from 10:10 AM to 10:55 AM
    And Family Hike is an Everyone event from 11:15 AM to 12:15 PM
    And Locke's Scripture Study is fixed from 2:00 PM to 2:30 PM
    And Ed's Piano is fixed from 2:00 PM to 2:30 PM
    And the schedule is valid
    And the phone shows an Undo toast

  @EDIT-3 @SCHED-5
  Scenario: Block editor shows title, pin and timing hints, applies a rename and pin, unpins fixed blocks, and keeps in-progress blocks resize-only
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the parent taps Locke's Language Arts on the phone timeline
    Then the operation succeeds
    And the block editor shows a title field, Fixed time, also update Weekdays, Apply, Skip options, and a timing hint instead of start and duration steppers
    When the parent renames the block to "Reading Lab"
    And the parent marks the block fixed
    And the parent applies the block editor
    Then the operation succeeds
    And Locke's "Reading Lab" is fixed from 10:00 AM to 10:45 AM
    And the Weekdays plan still lists "Language Arts" for Locke
    When the parent taps Ed's Piano on the phone timeline
    Then the block editor shows the fixed timing hint
    When the parent unmarks the block fixed
    And the parent applies the block editor
    Then the operation succeeds
    And the iPad shows Ed's "Piano" is not fixed
    And Ed's Piano is from 2:00 PM to 2:30 PM
    And the phone allows dragging Ed's Piano
    When the parent taps Ed's Language Arts on the phone timeline
    Then the block editor shows an in-progress timing hint and no start or duration steppers

  @EDIT-3 @CHECK-1 @EDIT-1
  Scenario: A completed block is frozen in the editor until reopened
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the parent taps Locke's Math on the phone timeline
    Then the operation succeeds
    And the block editor says the block is completed and offers Reopen block
    When the parent reopens Locke's Math
    Then the operation succeeds
    And Locke's "Math" is no longer done

  @EDIT-5 @SCHED-4
  Scenario: Choosing also update Weekdays in the block editor carries a today change into the recurring plan
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the parent taps Locke's Language Arts on the phone timeline
    Then the operation succeeds
    When the parent renames the block to "Reading Lab"
    And the parent ticks also update Weekdays in the block editor
    And the parent applies the block editor
    Then the operation succeeds
    And Locke's "Reading Lab" is from 10:00 AM to 10:45 AM
    And the Weekdays plan lists "Reading Lab" for Locke
    And the Weekdays plan does not list "Language Arts" for Locke
    And the Weekdays plan is valid
    And the schedule is valid

  @EDIT-1
  Scenario: Skipping a block from the editor closes the gap by default
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the parent skips Lunch closing the gap
    Then the operation succeeds
    And Locke's Personal Reading is from 12:30 PM to 1:00 PM
    And Ed's Duolingo is from 12:30 PM to 1:00 PM
    And Locke's Scripture Study is fixed from 2:00 PM to 2:30 PM
    And the schedule is valid

  @EDIT-1
  Scenario: Skipping a block from the editor can leave the gap open
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the parent skips Lunch leaving the gap
    Then the operation succeeds
    And Locke's Personal Reading is from 1:00 PM to 1:30 PM
    And Ed's Duolingo is from 1:00 PM to 1:30 PM
    And the schedule is valid

  @EDIT-2
  Scenario: Add block sheet keeps start and duration steppers, refuses shared-event conflicts, and cascades flexible overlaps
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the parent opens the Add block sheet
    Then the operation succeeds
    And the Add block sheet shows title, lane choices for Locke, Ed, and Everyone, start and duration steppers, a preview, and an Add button
    When the parent closes the block editor
    When the parent adds a block "Piano Practice" for Ed at 11:40 AM for 20 minutes
    Then the operation is refused
    And the Add block preview showed "Family Hike"
    When the parent adds a block "Piano Practice" for Ed at 11:10 AM for 20 minutes
    Then the operation succeeds
    And the change includes adding "Piano Practice" for Ed
    And the schedule is valid
