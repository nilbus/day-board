# Contract: browser UI — verbal feedback, inbox, copy/fallback, delete undo, More rules/Activity
# Capabilities: FB-1, FB-2, FB-3, UNDO-2, LOG-1

Feature: Browser UI feedback, inbox, and Activity log

  @FB-1
  Scenario: Feedback at the iPad picks a speaker, records on hold, sends a context-tagged note, and pushes it only to Admin
    Given the sample Wednesday school day is in progress at 9:52 AM
    When someone taps Feedback on the iPad
    Then the feedback speaker picker offers Locke, Ed, Mom, and Dad
    When Locke is chosen and the mic is held and released
    Then the operation succeeds
    And the feedback recorder offers hold-to-record with a 60-second cap
    And the phone shows a new-feedback notification from Locke marked only for Admin
    And the Inbox tab shows an unread badge
    When the parent opens the Inbox tab
    Then the Inbox marks all notes read and clears the unread badge
    And the newest Inbox note is from Locke at 9:52 AM with context "Homeschool · Language Arts in progress"
    And the newest Inbox note is labeled as a mock transcript

  @FB-1
  Scenario: Sliding off the microphone cancels feedback without adding a note or pushing
    Given the sample Wednesday school day is in progress at 9:52 AM
    When someone taps Feedback on the iPad
    When Ed is chosen and the mic is held, slid off, and released
    Then recording is canceled and the speaker picker returns with a Recording cancelled toast
    And no new feedback note is added to the Inbox
    And no new-feedback notification is pushed

  @FB-2
  Scenario: Opening the Inbox marks notes read and exposes speaker, context, playback, copy transcript, triage, and delete
    Given the sample Wednesday school day is in progress at 9:52 AM
    Then the Inbox tab shows one unread badge
    When the parent opens the Inbox tab
    Then the Inbox marks all notes read and clears the unread badge
    And the Inbox notes show speaker, time, mode and active-block context, transcript, playback, Copy transcript, status choices, and Delete
    When the parent plays Locke's feedback
    Then feedback playback starts and offers Pause with elapsed time
    When the parent copies the transcript of Locke's feedback
    Then the copied transcript matches Locke's note and the button shows Copied
    When the parent sets Locke's feedback status to Planned
    Then Locke's feedback status shows Planned

  @FB-2
  Scenario: Copy transcript falls back to a selected-text sheet when clipboard access is blocked
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the parent opens the Inbox tab
    And the browser blocks clipboard copy
    When the parent taps Copy transcript on Locke's feedback
    Then the copy fallback sheet shows the transcript selected in a textarea and explains the clipboard is blocked
    When the parent closes the copy fallback sheet
    Then the copy fallback sheet closes

  @FB-3 @UNDO-2 @LOG-1
  Scenario: Deleting feedback is undoable from the toast and from the Activity log
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the parent opens the Inbox tab
    When the parent deletes Dad's feedback
    Then Dad's feedback disappears from the Inbox with an Undo toast
    When the parent taps the phone toast Undo
    Then the operation succeeds
    And Dad's feedback is restored in the Inbox
    When the parent deletes Dad's feedback
    When the parent opens the phone More tab
    Then the Activity log shows an Undo action for deleted feedback
    When the parent undoes the deleted feedback from the Activity log
    Then the operation succeeds
    And Dad's feedback is restored in the Inbox

  @LOG-1 @UNDO-2
  Scenario: More exposes notification rules and a 30-day Activity log where phone timing edits can be undone
    Given the sample Wednesday school day is in progress at 9:52 AM
    When Ed checks off Language Arts at 9:52 AM
    Then the operation succeeds
    When the parent opens the phone More tab
    Then the More tab shows notification rules for Admin and Parent for starts, completions, and timing changes with Undo, feedback only for Admin, and chores off
    And the Activity log includes entries from today, yesterday, and earlier than yesterday
    And the Activity log shows Ed's completion with actor and time
    When the parent applies a family quick offset of +5 minutes
    Then the operation succeeds
    When the parent opens the phone More tab
    Then the phone Activity log records "Shifted the day later by 5 min"
    When the parent taps Undo in the Activity log
    Then the operation succeeds
    And Locke's Language Arts is from 10:00 AM to 10:45 AM
    And the Activity log marks that shift as undone

  @PRD-1 @PRD-2 @FB-4 @FB-2 @NOTIF-1
  Scenario: The parent app shows the Admin view and lets Admin give feedback
    Given the sample Wednesday school day is in progress at 9:52 AM
    Then the phone shows the Admin view
    And the parent app has a persistent Feedback button
    And the Inbox tab shows one unread badge
    When the parent records feedback in the parent app
    Then the operation succeeds
    And the phone feedback recorder offers hold-to-record with a 60-second cap
    And the Inbox tab shows one unread badge
    When the parent opens the Inbox tab
    Then the newest Inbox note is from Dad at 9:52 AM with context "Homeschool · Language Arts in progress"
    And the newest Inbox note is labeled as a mock transcript
    And the Inbox marks all notes read and clears the unread badge

  @FB-4
  Scenario: Sliding off the microphone in the parent app cancels feedback without adding a note or pushing
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the parent opens the feedback recorder in the parent app
    And the parent holds the mic, slides off, and releases in the parent app
    Then recording is canceled and the parent app shows a Recording cancelled toast
    And no new feedback note is added to the Inbox
    And no new-feedback notification is pushed
