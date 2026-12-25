export interface TypedQuestion {
  text: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

/**
 * Reads questions pasted from Word or a text file:
 *
 *   1. Which tag makes a link?
 *   A) <p>
 *   B) <a>
 *   Answer: B
 *   Why: The a tag stands for anchor.
 */
export function readQuestions(input: string): { questions: TypedQuestion[]; problems: string[] } {
  const questions: TypedQuestion[] = [];
  const problems: string[] = [];
  let text: string[] = [];
  let options: string[] = [];
  let answer = '';
  let explanation = '';

  const finish = () => {
    if (text.length === 0 && options.length === 0) return;
    const name = `Question ${questions.length + problems.length + 1}`;
    const correctIndex = answer ? answer.charCodeAt(0) - 65 : -1;
    if (text.length === 0) problems.push(`${name} has no question text.`);
    else if (options.length < 2) problems.push(`${name} needs at least 2 options: “${text[0].slice(0, 60)}”`);
    else if (options.length > 6) problems.push(`${name} has more than 6 options: “${text[0].slice(0, 60)}”`);
    else if (correctIndex < 0 || correctIndex >= options.length) problems.push(`${name} needs a line like “Answer: B”: “${text[0].slice(0, 60)}”`);
    else questions.push({ text: text.join('\n'), options, correctIndex, explanation });
    text = [];
    options = [];
    answer = '';
    explanation = '';
  };

  for (const raw of input.replace(/\r/g, '').split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const option = /^\(?([A-Fa-f])[).:]\s+(.+)$/.exec(line);
    const reply = /^(?:correct\s+)?ans(?:wer)?\s*[:.\-)]\s*\(?([A-Fa-f])\b/i.exec(line);
    const why = /^(?:why|explanation|reason)\s*[:\-]\s*(.+)$/i.exec(line);
    if (reply) answer = reply[1].toUpperCase();
    else if (why) explanation = why[1];
    // Options must come in order, so a line such as "A. Turing" inside a question is not taken as one.
    else if (option && option[1].toUpperCase() === 'ABCDEF'[options.length] && text.length > 0 && !answer) options.push(option[2]);
    else {
      if (options.length > 0) finish();
      text.push(text.length === 0 ? line.replace(/^(?:q(?:uestion)?\s*)?\d{1,3}\s*[).:]\s*/i, '') : line);
    }
  }
  finish();
  return { questions, problems };
}
