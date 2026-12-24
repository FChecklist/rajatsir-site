/**
 * Project: RAJATSIR (rajatsir-site) | Version: 1.5.0 | Change ID: OD-12 (UX review, owner option A, 23 Dec 2026) | Date: 2026-12-23
 * Purpose: the topic list of the booking form and the one rule that turns "topic + optional note" into the stored project line.
 * Pure functions only, so the browser form and the tests use the very same code.
 *
 * Why: the owner's UX rule S1 (R2) says a choice, not typing, wherever a choice would do. The old form asked visitors to type
 * "What is your project about?". Now they pick a topic and may add a short note.
 * The stored record keeps its shape: the server still receives and stores ONE text field, `purpose`, at most 200 characters,
 * so older bookings and the booking e-mails read exactly as before. Nothing on the server changes.
 */

/**
 * The topics, taken from the site's own words (src/pages/HomeSimple.tsx): the 1st discussion reviews "your project", "your deck",
 * and "where you are stuck" ("What happens in the 30 minutes", and the offer line "Review your project, deck, and where you are stuck").
 * No new topic is invented here. The owner confirms this list (OWNER-DECISION in the OD-12 results file).
 */
/**
 * The three things the home page says the 1st discussion covers. Every topic below is made only of these words, and the test
 * checks that the home page still names each of them (so the test follows the page's words, not one pinned sentence).
 */
export const TOPIC_SOURCE_WORDS = ['project', 'deck', 'where you are stuck'] as const

export const BOOKING_TOPICS = [
  'Project review',
  'Deck review',
  'Where you are stuck',
  'Project, deck and where you are stuck',
] as const
export type BookingTopic = (typeof BOOKING_TOPICS)[number]

/** The stored project line may hold at most this many characters (the same limit the server applies to `purpose`). */
export const PURPOSE_MAX = 200

const isTopic = (t: string): t is BookingTopic => (BOOKING_TOPICS as readonly string[]).includes(t)
// The same clean-up the server does: no control characters, single spaces, trimmed.
const tidy = (s: string) => s.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()

/**
 * The project line that is sent and stored:
 * topic and note -> "Topic: note"; topic only -> "Topic"; note only -> "note" (the same as the old typed line); neither -> "".
 * A topic that is not in the list is ignored (only the dropdown can send one).
 * The form never sends a line that would be cut here: it checks `noteOver` first and asks the visitor to shorten the note.
 * The slice stays only as a last safety net (the server cuts at 200 as well).
 */
export function joinPurpose(topic: string, note: string): string {
  const t = isTopic(topic) ? topic : ''
  const n = tidy(note)
  return (t && n ? `${t}: ${n}` : t || n).slice(0, PURPOSE_MAX)
}

/** How many characters the note may have, so that the topic and the note together never pass the 200-character limit. */
export function noteMax(topic: string): number {
  return PURPOSE_MAX - (isTopic(topic) ? topic.length + 2 : 0)
}

/**
 * How many characters the note is over its limit for this topic (0 when it fits).
 * Why: a visitor may type a long note first and pick a topic afterwards. The browser does not shorten text already typed when the
 * limit drops, so the form uses this to show a plain message and hold the booking until the note is shorter. Nothing is dropped silently.
 */
export function noteOver(topic: string, note: string): number {
  return Math.max(0, tidy(note).length - noteMax(topic))
}
