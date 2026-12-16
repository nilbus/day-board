# Contract: homeschool day plan, templates, and fixed anchors
# Capabilities: PRD-3, SCHED-2, SCHED-3, SCHED-4, SCHED-5, EDIT-4, EDIT-5

Feature: Homeschool day plan and templates

  @PRD-3 @SCHED-2 @SCHED-3
  Scenario: The family weekday plan has staggered kid lanes, shared events, and fixed anchors
    Given a fresh Wednesday school day starting at 8:45 AM
    Then the family includes kids Locke and Ed and parents Mom and Dad
    And the Locke lane has blocks Math, Language Arts, Typing, Personal Reading, Scripture Study, Handwriting
    And the Ed lane has blocks Language Arts, Math, Handwriting, Duolingo, Piano, Scripture Study
    And the Everyone events include Play Outside, Family Hike, Lunch, Star Wars
    And Locke's Math is from 9:20 AM to 10:00 AM
    And Ed's Language Arts is from 9:20 AM to 10:10 AM
    And Family Hike is an Everyone event from 11:30 AM to 12:30 PM
    And Star Wars is an Everyone event lasting 120 minutes
    And Locke's Scripture Study is fixed from 2:00 PM to 2:30 PM
    And Ed's Piano is fixed from 2:00 PM to 2:30 PM
    And the schedule is valid

  @SCHED-4
  Scenario: Today edits stay out of the Wednesday template by default
    Given a fresh Wednesday school day starting at 8:45 AM
    When the parent drags Ed's Duolingo to 10:15 AM
    Then the operation succeeds
    And the schedule is valid
    And Ed's Duolingo starts at 10:15 AM
    And Ed's Duolingo starts at 1:00 PM on the Wednesday template

  @SCHED-4 @EDIT-5
  Scenario: A parent can carry a today change into the Wednesday template
    Given a fresh Wednesday school day starting at 8:45 AM
    When the parent drags Ed's Duolingo to 10:15 AM
    And the parent later chooses also update the Wednesday template
    Then the operation succeeds
    And the Wednesday template is valid
    And Ed's Duolingo starts at 10:15 AM on the Wednesday template
    And Ed's Math starts at 10:45 AM on the Wednesday template
    And Ed's Handwriting starts at 1:00 PM on the Wednesday template
    And the schedule is valid

  @SCHED-5 @EDIT-4
  Scenario: A flexible block moved into a fixed anchor jumps intact after it
    Given a fresh Wednesday school day starting at 8:45 AM
    When the parent retimes Ed's Handwriting to start at 1:50 PM
    Then the operation succeeds
    And Ed's Piano is fixed from 2:00 PM to 2:30 PM
    And Ed's Handwriting is from 2:30 PM to 2:50 PM
    And Ed's Scripture Study is from 2:50 PM to 3:35 PM
    And the schedule is valid
