import type { Activity } from "./model";

const entries: Record<string, { title: string; description: string }> = {
  "diskusi-tim": {
    title: "Reviewing progress with the team",
    description: `We reviewed our internal application by walking through the request list together. Some status names were too similar, and it took several steps to find when a request had last been updated.

We agreed to clarify the status names and place the update time next to each one. After the meeting, I prepared sample requests for the next round of testing.`,
  },

  lokakarya: {
    title: "Building a prototype together",
    description: `At a web development workshop, we built a small prototype and asked other participants to try it. Watching someone else use the form helped me spot validation messages that were too far from the relevant fields.

I moved those messages next to the fields and rewrote them to explain what to fix. The review made the form easier to follow.`,
  },

  kolaborasi: {
    title: "Student association planning meeting",
    description: `Our student association met to plan an upcoming event. Each division shared what it had completed and what it needed from the other teams.

We agreed to confirm the venue, open registration, and prepare the announcement. I helped write up the decisions, including who was responsible for each task and when it was due.`,
  },

  "ruang-kerja": {
    title: "Preparing an internal app for the team",
    description: `I started by observing how the team tracked requests across several spreadsheets. The first design brought each request's current status, owner, and most recent update into one view.

Two colleagues tried the workflow with sample data. They found the request history but hesitated when changing a status, so I clarified the button label and placed the history next to the status.

I then wrote a short guide covering the most common tasks and shared the trial version with the team. Their feedback helped decide what to fix before a wider rollout.`,
  },
};

export function englishDemo(activity: Activity): Activity {
  const translation = entries[activity.id];

  if (!translation) return activity;

  return {
    ...activity,
    ...translation,
    photos: activity.photos.map((photo) => ({
      ...photo,
      caption:
        photo.caption === activity.title ? translation.title : photo.caption,
    })),
  };
}