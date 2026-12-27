import { describe, expect, it } from 'vitest';
import { getSentenceCaseUserMessage } from '../src/get-sentence-case-user-message.js';

describe('getSentenceCaseUserMessage', () => {
  it('capitalizes the first word of lowercase lobby errors', () => {
    expect(getSentenceCaseUserMessage('room not found')).toBe('Room not found');
  });

  it('leaves already capitalized messages unchanged', () => {
    expect(getSentenceCaseUserMessage('Could not join room')).toBe('Could not join room');
  });
});
