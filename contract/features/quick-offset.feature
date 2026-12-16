# Contract: family quick offset on the parent phone
# Capabilities: OFFSET-2, OFFSET-3, OFFSET-4

Feature: Family quick offset

  @OFFSET-2 @SCHED-5
  Scenario: Offsetting later extends active blocks, shifts the flexible tail, and keeps pins
    Given the sample Wednesday school day is in progress at 9:52 AM
    When the parent applies a family quick offset of +15 minutes
    Then the operation succeeds
    And Ed's Language Arts is from 9:20 AM to 10:25 AM
    And Locke's Language Arts is from 10:15 AM to 11:00 AM
    And Family Hike is an Everyone event from 11:45 AM to 12:45 PM
    And Locke's Scripture Study is fixed from 2:00 PM to 2:30 PM
    And Ed's Piano is fixed from 2:00 PM to 2:30 PM
    And Locke's Handwriting is from 2:45 PM to 3:30 PM
    And the schedule is valid

  @OFFSET-3 @SCHED-5
  Scenario: Offsetting earlier pulls upcoming flexible blocks without moving active work or pins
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

  @OFFSET-4 @SCHED-4
  Scenario: Offsetting a weekday template leaves today untouched
    Given a fresh Wednesday school day starting at 8:45 AM
    When the parent applies a family quick offset of +15 minutes to the Wednesday template
    Then the operation succeeds
    And the Wednesday template is valid
    And the Everyone event Family Hike starts at 11:45 AM on the Wednesday template
    And Locke's Scripture Study is fixed from 2:00 PM to 2:30 PM on the Wednesday template
    And the Everyone event Family Hike starts at 11:30 AM
    And Locke's Scripture Study is fixed from 2:00 PM to 2:30 PM
