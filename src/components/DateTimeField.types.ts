/** Спільні властивості мобільного й вебполя дати/часу, включно з межами допустимих дат. */

export interface DateTimeFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  mode?: 'date' | 'time';
  placeholder?: string;
  disabled?: boolean;
  minimumDate?: Date;
  maximumDate?: Date;
  defaultValue?: Date;
}
