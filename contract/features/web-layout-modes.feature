# Contract: browser UI — iPad/phone layout, modes, now-centered timeline, and role boundary
# Capabilities: PRD-2, PRD-3, SCHED-1, SCHED-2, SCHED-3, SCHED-6, DEV-4, FLOW-1

Feature: Browser UI layout, modes, and now-centered timeline

  @PRD-3 @SCHED-2 @SCHED-3 @DEV-4
  Scenario: iPad renders the sample family day in Locke and Ed lanes with shared events, fixed anchors, and readable labels
    Given the sample Wednesday school day is in progress at 9:52 AM
    Then the iPad displays Locke and Ed lanes with shared events spanning both lanes
    And the iPad shows the sample family blocks Math, Language Arts, Typing, Personal Reading, Scripture Study, Handwriting, Duolingo, Piano, Play Outside, Family Hike, Lunch, and Star Wars
    And the iPad shows Locke's Math done early from 9:20 AM to 9:46 AM
    And the iPad shows Ed's Language Arts in progress from 9:20 AM to 10:10 AM
    And Locke's Scripture Study is fixed from 2:00 PM to 2:30 PM
    And Ed's Piano is fixed from 2:00 PM to 2:30 PM
    And the iPad shows the current-time line at 9:52 AM
    And the iPad renders readable lane labels, block titles, and clock

  @FLOW-1
  Scenario: Phone Today and Template timelines render like the iPad with lane columns, 15-minute gutter, icons, and no card times
    Given the sample Wednesday school day is in progress at 9:52 AM
    Then the phone Today timeline shows side-by-side Locke and Ed columns with shared events spanning both columns
    And the phone Today timeline labels hours 8 through 8 without AM or PM and shows 15-minute tick marks
    And the phone Today event cards omit clock times and show titles plus pin icons
    And the phone Today event cards also show check icons for completed blocks
    And the phone Today timeline shows a now line
    When the parent opens the phone Template tab
    Then the phone Template timeline shows side-by-side Locke and Ed columns with shared events spanning both columns
    And the phone Template timeline labels hours 8 through 8 without AM or PM and shows 15-minute tick marks
    And the phone Template event cards omit clock times and show titles plus pin icons
    And the phone Template timeline does not show a now line

  @SCHED-1 @PRD-2
  Scenario: A parent switches the iPad between Homeschool and Chores from both phone tabs, and the iPad has no mode switch
    Given the sample Wednesday school day is in progress at 9:52 AM
    Then the iPad has no mode switch
    And the phone Today tab shows the iPad mode toggle
    When the parent switches the iPad mode to Chores from the phone Today tab
    Then the operation succeeds
    And the iPad is showing the Chores checklist
    And the phone Chores tab shows the iPad mode toggle at the top
    When the parent switches the iPad mode to Homeschool from the phone Chores tab
    Then the operation succeeds
    And the iPad is showing the Homeschool timeline
    And the iPad has no mode switch

  @SCHED-6
  Scenario: iPad timeline starts now-centered, pauses auto-follow on manual scroll, and returns via Now, next block start, and idle
    Given the sample Wednesday school day is in progress at 9:52 AM
    Then the iPad now line sits near the top quarter of the timeline
    When the parent manually scrolls the iPad timeline
    Then the Now button indicates auto-follow is paused
    When the parent taps Now on the iPad
    Then the iPad timeline is centered on now
    When the parent manually scrolls the iPad timeline
    And the demo clock advances 10 minutes
    Then the iPad timeline glides back to now
    And the phone shows a "Starting now" push banner for Locke's Language Arts
    When the parent manually scrolls the iPad timeline
    And the parent waits 23 seconds for idle auto-follow
    Then the iPad timeline glides back to now

  @PRD-2
  Scenario: The iPad is a display and check-off surface while the phone carries editing, mode, chore, and inbox controls
    Given the sample Wednesday school day is in progress at 9:52 AM
    Then the iPad exposes no schedule editing, add-block, quick-offset, or mode-switch controls
    And the iPad still exposes check-off, gap or late, feedback, and undo controls
    And the phone exposes schedule editing, quick offset, chore management, and feedback inbox controls
