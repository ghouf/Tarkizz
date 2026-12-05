# TarkiZ hackathon plan

**Team:** 5 people · **Build time:** 3 hours · **Demo:** 1 class session, 3 slides, 5 fictional students

Build an instructor dashboard that combines timestamped events from a YOLO-based camera with the professor’s slide changes. The dashboard shows what the camera observed during each slide, tracks individual attendance through a session check-in, and uses an end-of-course quiz to show which topics each student needs help with.

## What to build

- **Camera feed:** Use an existing YOLO person detector to count people in a fixed camera view. Export one JSON event every five seconds. Add an activity such as a hand raise only if the team already has a model or pose pipeline that can recognize it reliably in the demo.
- **Slide timeline:** Let the professor use Previous and Next buttons in a presenter view with three sample slides. Record every transition, including revisits, with a slide ID and timestamp.
- **Slide analytics:** Plot aggregate camera signals over time, label slide boundaries, and show the slide and elapsed time for each flagged change. Use labels such as “Fewer people visible” or “Fewer hand raises” to describe the observed signal. The professor can review the moment and decide whether it warrants a change to the lesson.
- **Attendance:** Give each student a way to check in with a roster ID and a session code. Show the professor who checked in, each check-in time, and the session attendance rate. Keep unchecked students in a “No check-in” state and allow the professor to correct the roster.
- **Course quiz (QCM):** At the end of each course session, students complete a short multiple-choice quiz. The professor sees which topics each student missed and which topics the class missed most often, so they can plan individual follow-up and decide what to reteach in the next lesson.

## Divide the work among five people

1. **Camera and YOLO.** Connect the existing model to a webcam or a short recording made with volunteers. Convert detections into aggregate JSON and send them to the backend. Prepare a replay file with predictable changes so teammates can work without the camera.
2. **Backend and storage.** Build HTTP endpoints for camera events, slide changes, check-ins, and quiz submissions. Use a shared session ID, validate payloads, and store records in SQLite or in memory for the demo. Grade quiz answers on the server and expose a session summary for the dashboard.
3. **Slides and analytics.** Build the three-slide presenter view. Implement the time-based join, calculate per-slide summaries, and return the time and reason for each flagged change. Write the demo quiz and tag each question with a course topic and, where applicable, a slide ID. Define the quiz breakdown with the backend owner.
4. **Instructor dashboard.** Build a single page with the signal timeline, slide markers, attendance counts, and roster. Add a quiz view that shows class results by topic and lets the professor open an individual student’s results. Start with sample data, add loading, empty, and camera-offline states, then switch to the session summary endpoint.
5. **Student flow and demo.** Build the student check-in and quiz forms and supply a fictional roster. Coordinate roster corrections with the dashboard owner, test duplicate check-ins and quiz submissions, and rehearse the full demo.

## Three-hour schedule

- **00:00–00:15 · Agree on the build.** Assign the five roles. Pick the stack everyone can run locally, agree on event fields and endpoints, choose two topics for the demo slides and QCM, and confirm which person coordinates each integration.
- **00:15–00:45 · Get each part running.** Camera owner delivers a replay file. Backend owner accepts sample events. Slides owner logs Next and Previous actions. Dashboard owner renders the sample timeline and roster. Attendance owner gets one fictional student through check-in.
- **00:45–01:30 · Connect the parts.** Feed replay events into the API, record slide transitions, show roster updates, and submit one quiz from the student form. By 01:30, verify that the teacher can see a missed topic in the dashboard.
- **01:30–02:10 · Try the camera and test the edges.** Replace replay with the live feed if it’s ready. Check a slide revisit, missing camera data, duplicate check-in, a roster correction, and a missing quiz submission. Keep replay available for the presentation.
- **02:10–02:40 · Finish the demo.** Fix issues that break the main flow, label every measured signal clearly, and rehearse. If time is tight, use replay, keep just the people count, and skip activity detection and slide-deck import.
- **02:40–03:00 · Present.** Check in three of the five fictional students, advance the slides, and click a flagged point to reveal its slide and elapsed time. Correct a roster entry and show the updated attendance rate. With two fictional quiz submissions already loaded, submit a third live, open that student’s results as the professor, and show which topic the class should review next.

## Shared data contract

Use UTC timestamps and the same `sessionId` for camera events, slide changes, check-ins, and quiz submissions. Serve the presenter, camera adapter, and backend on the same demo laptop when possible. If the feed is replayed, shift its timestamps to the start of the demo session.

**Camera event** · `POST /sessions/{sessionId}/camera-events`

```json
{
  "sessionId": "demo-01",
  "timestamp": "2026-12-05T14:01:20Z",
  "peopleVisible": 4,
  "handsRaised": null
}
```

Use `null` for an activity the camera pipeline cannot measure. A zero means the model measured that activity and observed none.

**Slide event** · `POST /sessions/{sessionId}/slide-events`

```json
{
  "sessionId": "demo-01",
  "timestamp": "2026-12-05T14:01:00Z",
  "slideId": "slide-02",
  "title": "Worked example"
}
```

**Student check-in** · `POST /sessions/{sessionId}/check-ins`

```json
{
  "sessionId": "demo-01",
  "studentId": "STU-003",
  "sessionCode": "8241"
}
```

The backend records the check-in time and keeps one attendance record per student per session. Serve the timeline and roster through `GET /sessions/{sessionId}/summary`. Calculate the attendance rate as the number marked present divided by the number on the roster.

**Quiz submission** · `POST /sessions/{sessionId}/quiz-submissions`

```json
{
  "sessionId": "demo-01",
  "studentId": "STU-003",
  "quizId": "qcm-01",
  "answers": { "q-01": "B", "q-02": "A", "q-03": "C", "q-04": "B" }
}
```

Serve questions and choices through `GET /sessions/{sessionId}/quiz`. Keep the answer key on the server. Reuse the student’s check-in identity, accept one submission per student per quiz, and include the graded results in the instructor’s session summary.

## How the QCM helps the professor

1. **Prepare the quiz.** For the demo, hard-code four questions across two topics and link them to the relevant slides. Each question has one correct answer.
2. **Review individual results.** Show correct answers out of total questions for each topic, the questions missed, and a link to the relevant slide. For example, a student who gets 0 of 2 questions right on *finding a common denominator* gets a “Review suggested” marker for that topic. Use “No submission” for students who haven’t completed the quiz.
3. **Plan the next lesson.** Show the number of students who missed at least one question on each topic, alongside the number who completed the quiz. If 2 of 3 students who submitted missed a common-denominator question, the professor can revisit that slide with another worked example. Treat a short quiz as a starting point for follow-up.

Use fictional quiz results in the demo. For a classroom pilot, restrict individual results to the student and authorized instructors.

## How to connect the camera to the slides

Assign each camera event to the latest slide transition at or before its timestamp. A timestamp exactly at a transition belongs to the new slide. Track each visit separately so revisiting a slide displays a new interval. Calculate the elapsed time as the camera event time minus the start of that slide visit.

For the demo, flag a drop of at least two visible people relative to the first three readings of a slide visit if the drop persists for three consecutive samples. Use the first low reading for the flag’s timestamp. Reset the comparison at every slide transition and after a gap in camera data. This threshold is a demo rule. The camera’s angle, people leaving the frame, and detection errors can all change the count.

## Improvements and other uses

- **Measure whether a slide needs work.** Add an anonymous “I’m confused” button or a one-question poll. Show its responses beside the camera timeline so instructors can identify where students asked for help and review that part of the lesson.
- **Compare lesson revisions.** See whether a rewritten example or an added practice question changes poll results across sessions. Record the slide version and compare class-level summaries.
- **Review lesson pacing.** Use the slide timeline to see how long explanations and exercises took and plan how much time to reserve in future classes.
- **Summarize attendance across sessions.** Show class attendance trends and give the professor a way to review repeated missed check-ins after verifying them. For a real deployment, tie check-in to school sign-in so students can only submit their own attendance.
- **Import existing presentations.** Start with the built-in presenter for the hackathon. Add a PowerPoint or Google Slides integration later to record actual slide changes from the professor’s preferred tool.

For the demo, use fictional roster entries and replay data or footage from volunteers who agree to participate. Process frames locally and keep only aggregate camera events. Keep the attendance roster separate from camera data. For a classroom pilot, give students a check-in option without camera participation and agree with the school on access and retention before collecting real data.
