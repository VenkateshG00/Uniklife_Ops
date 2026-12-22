/**
 * Mention parsing and formatting utilities for inbox messaging.
 */

const MENTION_REGEX = /@([a-zA-Z0-9_.-]+)/g

/**
 * Extract all @username mentions from message text.
 * Returns an array of unique usernames (without the @ prefix).
 */
export function parseMentions(text: string): string[] {
  const matches = text.matchAll(MENTION_REGEX)
  const usernames = new Set<string>()
  for (const match of matches) {
    usernames.add(match[1].toLowerCase())
  }
  return Array.from(usernames)
}

/**
 * Wrap @mentions in <span class="mention"> tags for rich display.
 * Returns HTML string with mentions highlighted.
 */
export function formatMentions(text: string): string {
  return text.replace(
    MENTION_REGEX,
    '<span class="mention text-brand-600 dark:text-brand-400 font-semibold cursor-pointer hover:underline">@$1</span>',
  )
}

/**
 * Check if a given text contains any @mentions.
 */
export function hasMentions(text: string): boolean {
  return MENTION_REGEX.test(text)
}
