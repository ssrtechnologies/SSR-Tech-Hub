import { useState } from 'react';
import { ClipboardPaste, Plus, Trash2 } from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { CheckField, Dialog, inputClass, Notice, TextArea, TextField } from '../../../components/platform/ui';
import { plural } from '../../../lib/format';
import type { Assessment, Question } from '../../../types/platform';
import { readQuestions } from '../../../utils/questions';

export interface QuestionDraft {
  key: number;
  id?: string;
  text: string;
  options: string[];
  correctIndex: number;
  marks: string;
  explanation: string;
}

let lastKey = 0;
export const newKey = () => (lastKey += 1);
const blank = (): QuestionDraft => ({ key: newKey(), text: '', options: ['', '', '', ''], correctIndex: 0, marks: '1', explanation: '' });

export const toDrafts = (questions: Question[]): QuestionDraft[] =>
  questions.map((item) => ({ ...item, key: newKey(), marks: String(item.marks) }));
export const fromDrafts = (drafts: QuestionDraft[]) => drafts.map(({ key: _key, marks, ...question }) => ({ ...question, marks: Number(marks) }));

interface QuestionEditorProps {
  questions: QuestionDraft[];
  onChange: (next: (questions: QuestionDraft[]) => QuestionDraft[]) => void;
  errors: Record<string, string>;
  /** Where these questions sit in the saved form, for example "exam.questions". */
  path: string;
}

export function QuestionEditor({ questions, onChange, errors, path }: QuestionEditorProps) {
  const [pasting, setPasting] = useState(false);
  const setQuestion = (key: number, change: Partial<QuestionDraft>) =>
    onChange((prev) => prev.map((item) => (item.key === key ? { ...item, ...change } : item)));

  return (
    <div>
      {questions.length > 0 && <p className="mb-3 text-sm text-[#526270]">Select the round button beside the correct option.</p>}
      <div className="space-y-4">
        {questions.map((question, index) => (
          <fieldset key={question.key} className="rounded-2xl bg-[#F4F8FA] p-4 space-y-3">
            <legend className="sr-only">Question {index + 1}</legend>
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-bold text-[#0F273B]">Question {index + 1}</p>
              <button
                type="button"
                aria-label={`Remove question ${index + 1}`}
                onClick={() => onChange((prev) => prev.filter((item) => item.key !== question.key))}
                className="w-10 h-10 rounded-full text-[#B42318] hover:bg-white flex items-center justify-center cursor-pointer"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <TextArea label="Question" rows={2} value={question.text} onChange={(text) => setQuestion(question.key, { text })} error={errors[`${path}.${index}.text`]} />
            <div className="space-y-2.5">
              {question.options.map((option, optionIndex) => (
                <div key={optionIndex} className="flex items-center gap-3">
                  <input
                    type="radio"
                    name={`correct-${question.key}`}
                    checked={question.correctIndex === optionIndex}
                    onChange={() => setQuestion(question.key, { correctIndex: optionIndex })}
                    aria-label={`Option ${optionIndex + 1} is correct`}
                    className="w-5 h-5 accent-[#04798C] shrink-0 cursor-pointer"
                  />
                  <input
                    aria-label={`Question ${index + 1}, option ${optionIndex + 1}`}
                    placeholder={`Option ${optionIndex + 1}`}
                    value={option}
                    aria-invalid={Boolean(errors[`${path}.${index}.options.${optionIndex}`])}
                    onChange={(e) => setQuestion(question.key, { options: question.options.map((item, i) => (i === optionIndex ? e.target.value : item)) })}
                    className={`${inputClass} ${errors[`${path}.${index}.options.${optionIndex}`] ? '!border-[#B42318]' : ''}`}
                  />
                  {question.options.length > 2 && (
                    <button
                      type="button"
                      aria-label={`Remove option ${optionIndex + 1}`}
                      onClick={() =>
                        setQuestion(question.key, {
                          options: question.options.filter((_, i) => i !== optionIndex),
                          correctIndex: question.correctIndex === optionIndex ? 0 : question.correctIndex - (question.correctIndex > optionIndex ? 1 : 0),
                        })
                      }
                      className="w-9 h-9 shrink-0 rounded-full text-[#526270] hover:bg-white flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
              {question.options.length < 6 && (
                <button type="button" onClick={() => setQuestion(question.key, { options: [...question.options, ''] })} className="text-sm font-semibold text-[#04798C] hover:underline cursor-pointer min-h-[32px]">
                  Add option
                </button>
              )}
            </div>
            <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-3">
              <TextField label="Marks" inputMode="decimal" value={question.marks} onChange={(marks) => setQuestion(question.key, { marks })} error={errors[`${path}.${index}.marks`]} />
              <TextField label="Explanation" placeholder="Optional, shown with the correct answer" value={question.explanation} onChange={(explanation) => setQuestion(question.key, { explanation })} />
            </div>
          </fieldset>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button variant="outline" size="sm" onClick={() => onChange((prev) => [...prev, blank()])}>
          <Plus className="w-4 h-4" aria-hidden="true" /> Add question
        </Button>
        <Button variant="outline" size="sm" onClick={() => setPasting(true)}>
          <ClipboardPaste className="w-4 h-4" aria-hidden="true" /> Paste many questions
        </Button>
      </div>
      {pasting && (
        <PasteQuestions
          onClose={() => setPasting(false)}
          onAdd={(drafts) => {
            onChange((prev) => [...prev, ...drafts]);
            setPasting(false);
          }}
        />
      )}
    </div>
  );
}

const example = `1. Which tag makes a link in HTML?
A) <p>
B) <a>
C) <li>
Answer: B
Why: The a tag stands for anchor.`;

function PasteQuestions({ onClose, onAdd }: { onClose: () => void; onAdd: (drafts: QuestionDraft[]) => void }) {
  const [text, setText] = useState('');
  const { questions, problems } = readQuestions(text);
  return (
    <Dialog wide title="Paste many questions" onClose={onClose}>
      <p className="text-sm text-[#526270]">Copy questions from Word or a text file in this form:</p>
      <pre className="mt-2 rounded-2xl bg-[#F4F8FA] p-4 text-[13px] leading-relaxed whitespace-pre-wrap">{example}</pre>
      <TextArea className="mt-5" label="Your questions" rows={10} value={text} onChange={setText} />
      {problems.length > 0 && (
        <Notice tone="warning" className="mt-4">
          {problems.slice(0, 5).map((item) => <p key={item}>{item}</p>)}
          {problems.length > 5 && <p>And {problems.length - 5} more.</p>}
        </Notice>
      )}
      <Button
        className="mt-5"
        disabled={questions.length === 0}
        onClick={() => onAdd(questions.map((item) => ({ ...item, key: newKey(), marks: '1' })))}
      >
        {questions.length === 0 ? 'Add questions' : `Add ${plural(questions.length, 'question')}`}
      </Button>
    </Dialog>
  );
}

// ---------- Exam rules and questions together ----------

export interface AssessmentDraft {
  questionCount: string;
  durationMinutes: string;
  passPercent: string;
  maxAttempts: string;
  negativeMarks: string;
  showAnswers: boolean;
  questions: QuestionDraft[];
}

export const toAssessmentDraft = (exam: Assessment): AssessmentDraft => ({
  questionCount: exam.questionCount ? String(exam.questionCount) : '',
  durationMinutes: String(exam.durationMinutes),
  passPercent: String(exam.passPercent),
  maxAttempts: String(exam.maxAttempts),
  negativeMarks: String(exam.negativeMarks),
  showAnswers: exam.showAnswers,
  questions: toDrafts(exam.questions),
});
export const fromAssessmentDraft = (draft: AssessmentDraft) => ({
  questionCount: Number(draft.questionCount || 0),
  durationMinutes: Number(draft.durationMinutes),
  passPercent: Number(draft.passPercent),
  maxAttempts: Number(draft.maxAttempts),
  negativeMarks: Number(draft.negativeMarks || 0),
  showAnswers: draft.showAnswers,
  questions: fromDrafts(draft.questions),
});

interface AssessmentEditorProps {
  draft: AssessmentDraft;
  onChange: (next: (draft: AssessmentDraft) => AssessmentDraft) => void;
  errors: Record<string, string>;
  path: string;
}

export function AssessmentEditor({ draft, onChange, errors, path }: AssessmentEditorProps) {
  const set = (key: Exclude<keyof AssessmentDraft, 'questions' | 'showAnswers'>) => (value: string) => onChange((prev) => ({ ...prev, [key]: value }));
  const field = (key: Exclude<keyof AssessmentDraft, 'questions' | 'showAnswers'>) => ({
    value: draft[key],
    onChange: set(key),
    error: errors[`${path}.${key}`],
  });
  const asked = Number(draft.questionCount || 0);
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 items-start">
        <TextField label="Questions asked" inputMode="numeric" placeholder="All" {...field('questionCount')} />
        <TextField label="Minutes" inputMode="numeric" {...field('durationMinutes')} />
        <TextField label="Pass %" inputMode="decimal" {...field('passPercent')} />
        <TextField label="Attempts" inputMode="numeric" {...field('maxAttempts')} />
        <TextField label="Cut per wrong" inputMode="decimal" {...field('negativeMarks')} />
      </div>
      <p className="!mt-3 text-sm text-[#526270]">
        {asked > 0 && draft.questions.length > asked
          ? `Each student gets ${asked} of these ${draft.questions.length} questions, picked at random.`
          : asked > draft.questions.length
            ? `Add ${asked - draft.questions.length} more to reach ${asked} questions. Until then every question is asked.`
            : 'Every question is asked. Set a limit and add extra questions to give each student a different paper.'}
      </p>
      <CheckField
        label="Show correct answers after the exam"
        hint="Only when the student passed or has no attempts left"
        checked={draft.showAnswers}
        onChange={(showAnswers) => onChange((prev) => ({ ...prev, showAnswers }))}
      />
      <QuestionEditor
        questions={draft.questions}
        onChange={(next) => onChange((prev) => ({ ...prev, questions: next(prev.questions) }))}
        errors={errors}
        path={`${path}.questions`}
      />
    </div>
  );
}
