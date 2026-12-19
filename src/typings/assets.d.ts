/** Декларації імпорту графічних ресурсів: пояснюють TypeScript тип значень, які надає Metro. */

declare module '*.png' {
  import type { ImageSourcePropType } from 'react-native';
  const source: ImageSourcePropType;
  export default source;
}

declare module '*.jpg' {
  import type { ImageSourcePropType } from 'react-native';
  const source: ImageSourcePropType;
  export default source;
}

// Metro bundles .svg as a plain asset (no transformer); expo-image renders it natively
declare module '*.svg' {
  import type { ImageSourcePropType } from 'react-native';
  const source: ImageSourcePropType;
  export default source;
}
