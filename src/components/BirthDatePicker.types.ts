/** Спільний контракт властивостей компонента вибору дати народження. */

export interface BirthDatePickerProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}
