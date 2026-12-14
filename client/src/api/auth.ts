import type {
  AuthResponse,
  MeResponse,
  LoginRequest,
  RegisterRequest,
} from '../types/api';
import { api } from './client';

export const register = (data: RegisterRequest) =>
  api.post<AuthResponse>('/auth/register', data);

export const login = (data: LoginRequest) =>
  api.post<AuthResponse>('/auth/login', data);

export const me = () => api.get<MeResponse>('/auth/me');
