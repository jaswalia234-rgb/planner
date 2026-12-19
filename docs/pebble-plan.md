# Pebble plan

Status: plan only. Nothing built. Voice samples A, B, C in project files pebble/.

## Decisions (19 Dec)
- Hub (Echo Show style, all her data) and robot (portable pet) share one free local AI on the Pi. Watch parked.
- Wake word: Pebble (she is unsure; must be easy to hear, rarely said by her). Tap is the backup.
- Answers anything, plans and fixes her day. Tired or not-started days: picks one tiny first task and lightens the rest. Kind by default, firmer when she has not started.
- Hub speaks and shows on screen. Robot speaks and reacts with face only, plus its own chirps. Mute mode for meetings, by voice or tap, ends at a time she says.
- Changes things, says what it did. "Undo" by voice reverses. Daily change log with Undo or Keep, reviewed at night on the hub.
- Voice: Kokoro-based, rebuilt (old one lost), free and local. Tablet mic now; robot mic cable about 20 Dec.

## Reads (all read only)
Planner, Uni timetable, Shared calendar, To-do, Habits, Diary, Lecture notes, Finance, Points, Rewards, Reading, Wardrobe, Outfit log, pages home / library / self / uni / career / tutoring, and the shared flat page (meal prep).

## May change
- Planner blocks: add, move, shorten, drop, +15, re-plan the day.
- To-do: add, tick, reschedule.
- Habits: tick, log.
- Points, Rewards, Reading status, Diary entries, Outfit log.
- Shared calendar: her own entries only.

## Never
- Write to the flat page.
- Touch Shruti's calendar entries.
- Use paid APIs or Gemini.

## Open questions
1. Deleting: older note says spoken yes; the 19 Dec plan says delete without asking, with Undo. Which?
2. Wake word: confirm Pebble, or pick from alternatives.
3. Which tables can it write without her review: all of the above, or only to-do and planner?
