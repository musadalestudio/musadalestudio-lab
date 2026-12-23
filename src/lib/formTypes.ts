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

/** Who can fill a form in: anyone with the link, or only the emails you add. */
export type FormAccess = 'anyone' | 'restricted';

export type LabForm = {
  id: string;
  /** The short code in the form's link: /f/<slug>. */
  slug: string;
  title: string;
  description: string;
  questions: Question[];
  status: FormStatus;
  access: FormAccess;
  allowed_emails: string[];
  /** Emails that have been sent the invite link. */
  invites_sent: string[];
  /** The form's outline color (hex), or null for the default dark grey. */
  color: string | null;
  updated_at?: string;
  response_count?: number;
};

/** One answer: text for most types, a list for checkboxes. */
export type Answer = string | string[];
export type Answers = Record<string, Answer>;

export type FormResponse = { id: string; answers: Answers; created_at: string; respondent_email?: string | null };

/** What someone opening a shared link gets back: only the form, nothing else. */
export type PublicForm = Pick<LabForm, 'slug' | 'title' | 'description' | 'questions'> & { access?: FormAccess; color?: string | null };
/** open = show the form; sign_in = only added emails, confirm yours first; not_allowed = your email isn't on the list; closed = not published or no such form. */
export type OpenState = 'open' | 'sign_in' | 'not_allowed' | 'closed' | 'answered';

/** The small tag on each question of a form people fill in: what kind of answer it takes. */
export const ANSWER_TAG: Record<QuestionType, string> = {
  short: 'Short answer',
  paragraph: 'Long answer',
  choice: 'Pick one',
  checkbox: 'Pick any',
  dropdown: 'Pick one from the list',
  scale: 'Pick a number',
  date: 'Date',
};

const EMAIL = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;
export const isEmail = (s: string) => EMAIL.test(s.trim());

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
