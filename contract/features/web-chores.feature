# Contract: browser UI — chores layout, claim/done attribution, parent done lists, undo/release/clear
# Capabilities: CHORE-1, CHORE-2, CHORE-3, CHORE-4, CHORE-5, LOG-1, UNDO-1

Feature: Browser UI chores

  @CHORE-2
  Scenario: Chores mode lays out assigned chores under Locke and Ed, unclaimed Anyone chores centered below, and Done in two kid columns
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the parent switches the iPad mode to Chores from the phone Today tab
    Then the operation succeeds
    And the iPad is showing the Chores checklist
    And the iPad chores layout shows assigned chores under Locke and Ed columns, unclaimed Anyone chores centered below them, and Done in two kid columns with no center column
    And the iPad shows "Feed the hamster" under Locke's active column
    And the iPad shows "Take out recycling" under Ed's active column
    And the iPad Anyone chores show "Empty the dishwasher" and "Water the plants"
    And the iPad Done columns show "Wipe the kitchen table" done by Locke and "Fold the laundry" done by Ed
    And the iPad has no Mom Done column
    And the iPad has no Dad Done column

  @CHORE-2 @CHORE-3
  Scenario: Take claims an Anyone chore into the taker's column and Done asks who finished it
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the parent switches the iPad mode to Chores from the phone Today tab
    Then the operation succeeds
    When Locke takes "Empty the dishwasher" on the iPad
    Then the operation succeeds
    And the iPad shows "Empty the dishwasher" under Locke's column claimed by Locke
    And the iPad Anyone chores do not show "Empty the dishwasher"
    When Mom finishes "Feed the hamster" on the iPad
    Then the operation succeeds
    And the iPad shows "Feed the hamster" done by Mom
    And the iPad shows a Mom Done column containing "Feed the hamster" done by Mom
    When Ed finishes "Water the plants" on the iPad
    Then the operation succeeds
    And the iPad shows "Water the plants" done by Ed
    And the iPad Done columns show "Wipe the kitchen table" done by Locke and "Fold the laundry" done by Ed

  @CHORE-4 @CHORE-5 @LOG-1
  Scenario: Parent Done columns appear only when earned and disappear when undone from the phone
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the parent switches the iPad mode to Chores from the phone Today tab
    Then the operation succeeds
    And the iPad has no Mom Done column
    And the iPad has no Dad Done column
    When Mom finishes "Feed the hamster" on the iPad
    Then the operation succeeds
    And the iPad shows a Mom Done column containing "Feed the hamster" done by Mom
    And the iPad has no Dad Done column
    And the phone Chores list shows "Feed the hamster" done by Mom
    And the phone Activity log records Mom finishing "Feed the hamster"
    When the parent undoes the done chore "Feed the hamster" from the phone Chores tab
    Then the operation succeeds
    And the phone Chores Done list does not show "Feed the hamster"
    And the iPad shows "Feed the hamster" under Locke's active column
    And the iPad has no Mom Done column

  @CHORE-5 @UNDO-1
  Scenario: Kids can undo or release chores on the iPad, and parents can Clear Done and Clear all with confirmation
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the parent switches the iPad mode to Chores from the phone Today tab
    Then the operation succeeds
    When Ed finishes "Take out recycling" on the iPad
    Then the operation succeeds
    And the iPad shows "Take out recycling" done by Ed
    When Ed undoes "Take out recycling" done on the iPad
    Then the operation succeeds
    And the iPad shows "Take out recycling" under Ed's active column
    When Locke takes "Empty the dishwasher" on the iPad
    Then the operation succeeds
    When Locke releases "Empty the dishwasher" on the iPad
    Then the operation succeeds
    And the iPad shows "Empty the dishwasher" back in the Anyone pool
    When the parent tries to clear done chores
    Then the phone asks for confirmation to clear done chores with Cancel
    When the parent cancels the confirmation
    Then the operation succeeds
    And the phone Done list still shows "Wipe the kitchen table"
    And the iPad shows "Wipe the kitchen table" done by Locke
    When the parent clears done chores and confirms
    Then the operation succeeds
    And the phone Done list is empty
    And the iPad chores list does not show "Wipe the kitchen table"
    And the iPad chores list does not show "Fold the laundry"
    When the parent tries to clear all chores
    Then the phone asks for confirmation to clear all chores with Cancel
    When the parent clears all chores and confirms
    Then the operation succeeds
    And the phone has no chores
    And the iPad shows the all-clear chores state

  @CHORE-1 @CHORE-5
  Scenario: Parents can add, edit, reassign, release, and remove chores without push notifications
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the parent switches the iPad mode to Chores from the phone Today tab
    Then the operation succeeds
    And the phone Chores To do section appears before Done and notes chores send no notifications
    When the parent adds the chore "Wipe windows" for Ed
    Then the operation succeeds
    And the iPad shows "Wipe windows" under Ed's active column
    When the parent edits the chore "Wipe windows" to "Wash windows" for Anyone
    Then the operation succeeds
    And the iPad shows "Wash windows" back in the Anyone pool
    When Locke takes "Wash windows" on the iPad
    Then the operation succeeds
    When the parent releases "Wash windows" from the phone Chores tab
    Then the operation succeeds
    And the iPad shows "Wash windows" back in the Anyone pool
    When the parent removes the chore "Wash windows"
    Then the operation succeeds
    And the phone Chores list does not show "Wash windows"
    And the iPad chores list does not show "Wash windows"
    And no push notification was sent for any chore action
