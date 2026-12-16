# Contract: Weekdays plan, rolling day tabs, future-dated one-offs, recurrence, and day flow
# Capabilities: SCHED-4, SCHED-7, SCHED-8, SCHED-9, FLOW-12, EDIT-5

Feature: Weekdays plan and day-specific plans

  @SCHED-7 @SCHED-8
  Scenario: Day tabs roll from today across the week and weekends inherit nothing from Weekdays
    Given a fresh Wednesday school day starting at 8:45 AM
    Then the template day tabs start on Wednesday, December 16 and list 7 days through Tuesday, December 22
    And on the Thursday, December 17 plan, Locke's Math is from 9:20 AM to 10:00 AM
    And Locke's Math on the Thursday, December 17 plan is read-only
    And the plan for Saturday, December 19 does not include Locke's Math
    And the plan for Sunday, December 20 does not include Locke's Math
    And the plan for Sunday, December 20 is valid
    And the plan for Saturday, December 19 includes Soccer Game for Everyone
    And the plan for Saturday, December 26 includes Soccer Game for Everyone

  @SCHED-7 @FLOW-12
  Scenario: A weekday day-specific event flows the inherited Weekdays plan around it
    Given a fresh Wednesday school day starting at 8:45 AM
    Then the plan for Thursday, December 17 is valid
    And on the Thursday, December 17 plan, the Everyone event Co-op Day is from 11:30 AM to 12:30 PM
    And on the Thursday, December 17 plan, the Everyone event Family Hike is from 12:30 PM to 1:30 PM
    And on the Thursday, December 17 plan, the Everyone event Lunch is from 1:30 PM to 2:00 PM
    And on the Thursday, December 17 plan, Locke's Personal Reading is from 2:30 PM to 3:00 PM
    And on the Thursday, December 17 plan, Ed's Duolingo is from 2:30 PM to 3:00 PM
    And on the Thursday, December 17 plan, the Everyone event Star Wars is from 3:15 PM to 5:15 PM
    And on the Thursday, December 17 plan, Locke's Handwriting is from 5:15 PM to 6:00 PM
    And on the Thursday, December 17 plan, Ed's Scripture Study is from 5:15 PM to 6:00 PM
    And on the Weekdays plan, the Everyone event Family Hike is from 11:30 AM to 12:30 PM
    And on the Weekdays plan, Locke's Math is from 9:20 AM to 10:00 AM

  @FLOW-12 @SCHED-4
  Scenario: Previewing a day-specific drag shows the inherited plan flowing before anything is committed
    Given a fresh Wednesday school day starting at 8:45 AM
    When the parent previews dragging the Everyone event Park Day on the Friday, December 18 plan to 11:30 AM
    Then the operation succeeds
    And the preview shows the Everyone event Family Hike on the Friday, December 18 plan is from 12:30 PM to 1:30 PM
    And on the Friday, December 18 plan, the Everyone event Park Day is from 5:30 PM to 6:30 PM
    And on the Friday, December 18 plan, the Everyone event Family Hike is from 11:30 AM to 12:30 PM
    When the parent drags the Everyone event Park Day on the Friday, December 18 plan to 11:30 AM
    Then the operation succeeds
    And the plan for Friday, December 18 is valid
    And on the Friday, December 18 plan, the Everyone event Park Day is from 11:30 AM to 12:30 PM
    And on the Friday, December 18 plan, the Everyone event Family Hike is from 12:30 PM to 1:30 PM
    And on the Friday, December 18 plan, the Everyone event Lunch is from 1:30 PM to 2:00 PM
    And on the Weekdays plan, the Everyone event Family Hike is from 11:30 AM to 12:30 PM

  @SCHED-9
  Scenario: A future-dated one-off event happens only on that date
    Given a fresh Wednesday school day starting at 8:45 AM
    When the parent adds a one-off event "Dentist" for Locke on Sunday, December 20 at 9:00 AM for 30 minutes
    Then the operation succeeds
    And the plan for Sunday, December 20 is valid
    And the plan for Sunday, December 20 includes Dentist for Locke
    And the plan for Sunday, December 27 does not include Dentist for Locke

  @SCHED-9
  Scenario: A weekly recurring event repeats on its weekday and not on other days
    Given a fresh Wednesday school day starting at 8:45 AM
    When the parent adds a weekly event "Piano Lesson" for Ed on Friday, December 18 at 6:30 PM for 30 minutes
    Then the operation succeeds
    And the plan for Friday, December 18 is valid
    And the plan for Friday, December 18 includes Piano Lesson for Ed
    And the plan for Friday, December 25 includes Piano Lesson for Ed
    And the plan for Friday, January 1, 2027 includes Piano Lesson for Ed
    And the plan for Saturday, December 19 does not include Piano Lesson for Ed

  @SCHED-9
  Scenario: An every-N-weeks recurring event skips alternate weeks
    Given a fresh Wednesday school day starting at 8:45 AM
    When the parent adds an event "Meet-up" for Everyone on Sunday, December 20 at 10:00 AM for 60 minutes recurring every 2 weeks
    Then the operation succeeds
    And the plan for Sunday, December 20 includes Meet-up for Everyone
    And the plan for Sunday, December 27 does not include Meet-up for Everyone
    And the plan for Sunday, January 3, 2027 includes Meet-up for Everyone

  @SCHED-9
  Scenario: An nth-weekday recurring event follows its chosen weekdays
    Given a fresh Wednesday school day starting at 8:45 AM
    When the parent adds a recurring event "Lunch Bunch" for Everyone on Monday, December 21 at 6:00 PM for 30 minutes on the 1st and 3rd weekday of the month
    Then the operation succeeds
    And the plan for Monday, December 21 includes Lunch Bunch for Everyone
    And the plan for Monday, January 4, 2027 includes Lunch Bunch for Everyone
    And the plan for Monday, January 11, 2027 does not include Lunch Bunch for Everyone
    And the plan for Monday, January 18, 2027 includes Lunch Bunch for Everyone

  @SCHED-4 @EDIT-5
  Scenario: Carrying a today edit on a day-specific event updates that event, not the Weekdays plan
    Given a fresh Wednesday school day starting at 8:45 AM
    When the parent adds a weekly event "Piano Lesson" for Ed on Wednesday, December 16 at 6:00 PM for 30 minutes
    And today is rebuilt from the resolved Wednesday plan
    Then Ed's Piano Lesson starts at 6:00 PM
    When the parent drags Ed's Piano Lesson to 6:15 PM
    And the parent later chooses also update the Wednesday plan
    Then the operation succeeds
    And on the Wednesday, December 23 plan, Ed's Piano Lesson is from 6:15 PM to 6:45 PM
    And the plan for Wednesday, December 23 is valid
    And the Weekdays plan does not include Ed's Piano Lesson
