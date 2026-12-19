/** Контакти підтримки та технічний звіт, доповнений версією застосунку й платформою пристрою. */

import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { readSupportContacts } from '../logic/support';
import { formatErrorReport, type ErrorReportInput } from '../logic/errorReport';

/** Support contacts of this build (see logic/support) */
export const supportContacts = readSupportContacts(Constants.expoConfig?.extra?.support);

/** An error report filled in with this build's version and the device platform */
export const buildErrorReport = (input: Omit<ErrorReportInput, 'appVersion' | 'platform' | 'osVersion'>): string =>
  formatErrorReport({ ...input, appVersion: Constants.expoConfig?.version, platform: Platform.OS, osVersion: Platform.Version });
