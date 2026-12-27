/** Uppercases the first non-whitespace character for short UI error copy. */
export function getSentenceCaseUserMessage(message: string): string {
  const trimmedStartIndex = message.search(/\S/);
  if (trimmedStartIndex < 0) {
    return message;
  }
  const character = message[trimmedStartIndex]!;
  if (character === character.toUpperCase()) {
    return message;
  }
  if (character !== character.toLowerCase()) {
    return message;
  }
  return (
    message.slice(0, trimmedStartIndex) +
    character.toUpperCase() +
    message.slice(trimmedStartIndex + 1)
  );
}
