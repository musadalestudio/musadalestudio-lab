/** What a form and its questions look like. Questions are stored in order in forms.questions. */

export type QuestionType = 'short' | 'paragraph' | 'choice' | 'checkbox' | 'dropdown' | 'scale' | 'date';

export type Question = {
  id: string;
  type: QuestionType;
  title: string;
  description: string;
  required: boolean;
  /** For choice, checkbox and dropdown. */
  options: string[];
  /** For linear scale. */
  scale: { min: 0 | 1; max: number; minLabel: string; maxLabel: string };
};

export type FormStatus = 'draft' | 'published';

export type LabForm = {
  id: string;
  title: string;
  description: string;
  questions: Question[];
  status: FormStatus;
  updated_at?: string;
  response_count?: number;
};

/** One answer: text for most types, a list for checkboxes. */
export type Answer = string | string[];
export type Answers = Record<string, Answer>;

export type FormResponse = { id: string; answers: Answers; created_at: string };

export const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: 'short', label: 'Short answer' },
  { value: 'paragraph', label: 'Paragraph' },
  { value: 'choice', label: 'Multiple choice' },
  { value: 'checkbox', label: 'Checkboxes' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'scale', label: 'Linear scale' },
  { value: 'date', label: 'Date' },
];

export const hasOptions = (t: QuestionType) => t === 'choice' || t === 'checkbox' || t === 'dropdown';

export function newId() {
  return Math.random().toString(36).slice(2, 10);
}

export function newQuestion(type: QuestionType = 'choice'): Question {
  return {
    id: newId(),
    type,
    title: '',
    description: '',
    required: false,
    options: ['Option 1'],
    scale: { min: 1, max: 5, minLabel: '', maxLabel: '' },
  };
}

/** Fill in anything missing, so older or hand-made questions never break the editor. */
export function normalize(q: Partial<Question>): Question {
  const base = newQuestion(q.type ?? 'short');
  return {
    ...base,
    ...q,
    options: Array.isArray(q.options) && q.options.length ? q.options : base.options,
    scale: { ...base.scale, ...(q.scale ?? {}) },
  } as Question;
}

/** Is this answer empty? */
export function isBlank(a: Answer | undefined) {
  return a === undefined || (Array.isArray(a) ? a.length === 0 : a.trim() === '');
}
