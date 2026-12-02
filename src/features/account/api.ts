import { request } from '../../shared/network/client.ts';
import type { IUser } from '../../shared/domain/types.ts';

interface RegisterResponseData {
  user: IUser;
  emailSent?: boolean;
  verificationToken?: string;
}

interface LoginResponseData {
  user: IUser;
}

interface ResendVerificationResponse {
  success: boolean;
  message: string;
  data?: {
    verificationToken?: string;
  };
}

interface ForgotPasswordResponse {
  success: boolean;
  message: string;
  data?: {
    resetToken?: string;
  };
}

interface UsernameCheckResponseData {
  username: string;
  available: boolean;
}

export const authApi = {
  async register(
    name: string,
    email: string,
    password: string,
    username?: string,
  ): Promise<RegisterResponseData> {
    const res = await request<{ success: boolean; message?: string; data: RegisterResponseData }>(
      '/auth/register',
      {
        method: 'POST',
        body: JSON.stringify({
          name,
          email,
          password,
          ...(username ? { username } : {}),
        }),
      },
    );
    return res.data;
  },

  async checkUsername(username: string): Promise<UsernameCheckResponseData> {
    const res = await request<{ success: boolean; data: UsernameCheckResponseData }>(
      `/auth/username-available?username=${encodeURIComponent(username)}`,
    );
    return res.data;
  },

  async login(email: string, password: string): Promise<LoginResponseData> {
    const res = await request<{ success: boolean; message?: string; data: LoginResponseData }>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      },
    );
    return res.data;
  },

  async getProfile(): Promise<IUser> {
    const res = await request<{ success: boolean; data: { user: IUser } }>('/auth/me');
    return res.data.user;
  },

  async getSession(): Promise<IUser | null> {
    const res = await request<{ data: { user: IUser | null } }>('/auth/session');
    return res.data.user;
  },

  async logout(): Promise<void> {
    await request('/auth/logout', { method: 'POST' });
  },

  async requestDeleteAccountOtp() {
    return request<{ message: string }>('/auth/delete-account/request-otp', { method: 'POST' });
  },

  async confirmDeleteAccount(otp: string) {
    return request<{ message: string }>('/auth/delete-account/confirm', {
      method: 'POST',
      body: JSON.stringify({ otp }),
    });
  },

  async verifyEmail(token: string, email: string) {
    return request<{ success: boolean; message: string }>('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token, email }),
    });
  },

  async resendVerification(email: string): Promise<ResendVerificationResponse> {
    return request<ResendVerificationResponse>('/auth/resend-verification', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  async forgotPassword(email: string): Promise<ForgotPasswordResponse> {
    return request<ForgotPasswordResponse>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  async resetPassword(token: string, newPassword: string, email: string) {
    return request<{ success: boolean; message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword, email }),
    });
  },

  async updateProfile(payload: { name?: string; username?: string }) {
    const res = await request<{ success: boolean; data: { user: IUser } }>('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return res.data.user;
  },

  async changePassword(currentPassword: string, newPassword: string) {
    return request<{ success: boolean; message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },
};
