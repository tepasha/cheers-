/** Типізовані dispatch, selector і контракт thunk для роботи React-компонентів та асинхронних дій зі сховищем. */

import { useDispatch, useSelector } from 'react-redux';
import type { ThunkAction, UnknownAction } from '@reduxjs/toolkit';
import type { AppDispatch, RootState } from './index';

export type AppThunk<R = void> = ThunkAction<R, RootState, unknown, UnknownAction>;

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
