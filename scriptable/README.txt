PLANNER WIDGETS FOR SCRIPTABLE (iPhone)
=======================================

Six home screen widgets that show your planner data, in the same cream / pink look:

  Planner Today            name, affirmation of the day, today's to-dos, what's next
  Planner Schedule         today's events (medium adds tomorrow, large shows 7 days)
  Planner Water & Habits   water today and your daily / weekly / monthly habits
  Planner Money            left this month, budget meter, where the money went
  Planner Meals            next meal, today's menu, grocery list
  Planner Weight           latest weight, change, chart with your goal line
  Planner Countdown        days left until an event you marked with ⏳ in the calendar
  Planner Streak           days (or weeks / months) in a row you kept a habit
  Planner Savings          how close you are to your savings goals

Every widget works in small, medium and large. Countdown, Streak, Money, Savings and
Meals also work on the lock screen (rectangular and inline), e.g. D-23 Trip to Seoul.

To see them on the PC first, open widget_preview.html (in the my_planner folder).

"Planner Common" is shared code the widgets need. It is not a widget itself.
"Planner Check" is not a widget either: run it in the Scriptable app when a widget shows no data.
It lists the .json files it can see and what the widgets would read.


1. INSTALL
----------
1. Install Scriptable (free) from the App Store.
2. Copy the 7 .js files from this folder to iCloud Drive > Scriptable
   (on the PC: iCloud for Windows, or send them to yourself and use the Files app).
   Or, in Scriptable, tap + , paste each file's text and name the script exactly
   like the file name without .js (for example "Planner Common").
3. Optional: open "Planner Common" and put your GitHub Pages address in APP_URL,
   so tapping a widget opens the planner. Leave it empty to open Scriptable instead.


2. GIVE THE WIDGETS YOUR DATA
-----------------------------
The widgets can't see inside the planner (Safari keeps its data locked away),
so the planner saves a small file for them:

1. In the planner on the iPhone: settings (✱) > iphone widgets > "save for widgets".
2. In the share sheet: Save to Files > iCloud Drive > Scriptable > Save.
   If it asks, choose Replace.

Do step 1-2 again whenever you want the widgets to catch up (once a day is a good habit).
Widgets work out "today" on their own, so tasks, events and meals for the next days
keep showing correctly; water and habit checks are as of the last save.
When the file is more than 12 hours old, the widgets show "saved <date>" at the bottom.

A normal planner backup file (planner-backup-....json) in the same folder also works.


3. ADD A WIDGET
---------------
1. Long-press the home screen > Edit > Add Widget > Scriptable. Pick a size, add it.
2. Long-press the new widget > Edit Widget > Script: pick one of the Planner scripts.
3. Planner Weight only: Parameter = 30, 90, 365 or all (days shown in the chart). Default 90.
   Planner Countdown: Parameter = part of the event's name (e.g. seoul). Empty = the soonest countdown.
   Planner Streak: Parameter = part of a habit's name (e.g. read). Empty = your longest daily streak.
   Planner Savings: Parameter = part of a goal's name (e.g. trip). Empty = the first goal.

Lock screen: long-press the lock screen > Customize > Lock Screen > add Scriptable,
then tap it and pick the script.

Widgets refresh when iOS allows it (usually every 15-60 minutes).
