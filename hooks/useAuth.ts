'use client';

import authService from '@/services/auth.service';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { logout as logoutAction, setCredentials, updateUser } from '@/store/slices/authSlice';
import { LoginDto, RegisterDto, ResetPasswordDto } from '@/types/auth.types';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import toast from 'react-hot-toast';
import axios, { AxiosError } from 'axios';
import { ApiError } from '@/types/api.types';
import { setCookie, eraseCookie } from '@/lib/cookies';

export function useAuth() {
  const dispatch = useAppDispatch();
  const router = useRouter();

  // 1. Redux from Auth State
  const { user, isAuthenticated, accessToken, refreshToken } = useAppSelector(
    (state) => state.auth
  );

  // 2. TanStack Query: GET ME (Auto-sync fresh profile details on mount/refresh)
  const {
    data: freshUser,
    isLoading: isFetchingMe,
    refetch: refetchMe,
    error: meError,
  } = useQuery({
    queryKey: ['auth-me'],
    queryFn: () => authService.getMe(),
    enabled: !!accessToken && isAuthenticated,
    retry: false,
  });

  // Auto-sync fresh data to Redux when query succeeds
  useEffect(() => {
    if (freshUser) {
      dispatch(updateUser(freshUser));
    }
  }, [freshUser, dispatch]);

  // Handle unauthorized getMe error (Expired token)
  useEffect(() => {
    if (meError && axios.isAxiosError(meError)) {
      const status = meError.response?.status;
      if (status === 401) {
        dispatch(logoutAction());
      }
    }
  }, [meError, dispatch]);

  // 3. TanStack Query Mutation: LOGIN
  const loginMutation = useMutation({
    mutationFn: (credentials: LoginDto) => authService.login(credentials),
    onSuccess: (data) => {
      dispatch(setCredentials(data));
      const isRemembered = localStorage.getItem('turfbook_remember_session') === 'true';
      if (isRemembered) {
        setCookie('turfbook_session_active', 'true', 30);
      } else {
        setCookie('turfbook_session_active', 'true');
      }
      toast.success('Successfully logged in! ⚽');
      const requested =
        typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search).get('redirect')
          : null;
      const redirectPath =
        requested && requested.startsWith('/') && !requested.startsWith('//') ? requested : '/';
      router.push(redirectPath);
    },
    onError: (error: AxiosError<ApiError>) => {
      const message = error?.response?.data?.message || 'Invalid email or password!';
      toast.error(message);
    },
  });

  // 4. TanStack Query Mutation: REGISTER
  const registerMutation = useMutation({
    mutationFn: (userData: RegisterDto) => authService.register(userData),
    onSuccess: (data) => {
      dispatch(setCredentials(data));
      setCookie('turfbook_session_active', 'true', 30);
      toast.success('Account created successfully! 🏆');
      router.push('/');
    },
    onError: (error: AxiosError<ApiError>) => {
      const message = error?.response?.data?.message || 'Registration failed. Try again!';
      toast.error(message);
    },
  });

  // 5. TanStack Query Mutation: UPDATE PROFILE
  const updateProfileMutation = useMutation({
    mutationFn: (profileData: { name: string; phone: string }) =>
      authService.updateProfile(profileData),
    onSuccess: (data) => {
      dispatch(updateUser(data));
      toast.success('Profile updated successfully! 👤');
      refetchMe(); // Refresh the getMe query
    },
    onError: (error: AxiosError<ApiError>) => {
      const message = error?.response?.data?.message || 'Failed to update profile. Try again!';
      toast.error(message);
    },
  });

  // 6. LOGOUT Action
  const logout = () => {
    const performLocalLogout = () => {
      dispatch(logoutAction());
      eraseCookie('turfbook_session_active');
      localStorage.removeItem('turfbook_remember_session');
      toast.success('Logged out successfully.');
      router.push('/login');
    };

    if (refreshToken) {
      authService
        .logout(refreshToken)
        .catch((err) => {
          console.error('Failed to revoke token on backend:', err);
        })
        .finally(() => {
          performLocalLogout();
        });
    } else {
      performLocalLogout();
    }
  };

  // 7. LOGOUT ALL Devices Action
  const logoutAllMutation = useMutation({
    mutationFn: () => authService.logoutAll(),
    onSuccess: () => {
      dispatch(logoutAction());
      eraseCookie('turfbook_session_active');
      localStorage.removeItem('turfbook_remember_session');
      toast.success('Logged out from all devices successfully! 🔒');
      router.push('/login');
    },
    onError: (error: AxiosError<ApiError>) => {
      const message = error?.response?.data?.message || 'Failed to logout from all devices.';
      toast.error(message);
    },
  });

  // 8. TanStack Query Mutation: VERIFY EMAIL
  const verifyEmailMutation = useMutation({
    mutationFn: (token: string) => authService.verifyEmail(token),
    onSuccess: (data) => {
      toast.success(data.message || 'Email verified successfully! ⚽');
    },
    onError: (error: AxiosError<ApiError>) => {
      const message = error?.response?.data?.message || 'Invalid or expired verification link.';
      toast.error(message);
    },
  });

  // 9. TanStack Query Mutation: FORGOT PASSWORD
  const forgotPasswordMutation = useMutation({
    mutationFn: (email: string) => authService.forgotPassword(email),
    onSuccess: (data) => {
      toast.success(data.message || 'Reset link sent to your email!');
    },
    onError: (error: AxiosError<ApiError>) => {
      const message = error?.response?.data?.message || 'Failed to send reset link. Try again!';
      toast.error(message);
    },
  });

  // 10. TanStack Query Mutation: RESET PASSWORD
  const resetPasswordMutation = useMutation({
    mutationFn: (payload: ResetPasswordDto) => authService.resetPassword(payload),
    onSuccess: (data) => {
      toast.success(data.message || 'Password reset successfully!');
      router.push('/login');
    },
    onError: (error: AxiosError<ApiError>) => {
      const message = error?.response?.data?.message || 'Failed to reset password.';
      toast.error(message);
    },
  });

  return {
    // Auth States
    user,
    isAuthenticated,
    accessToken,
    isFetchingMe,
    refetchMe,

    // Login Action & State
    login: loginMutation.mutate,
    isLoggingIn: loginMutation.isPending,
    loginError: loginMutation.error,

    // Register Action & State
    register: registerMutation.mutate,
    isRegistering: registerMutation.isPending,
    registerError: registerMutation.error,

    // Update Profile Action & State
    updateProfile: updateProfileMutation.mutate,
    isUpdatingProfile: updateProfileMutation.isPending,
    updateProfileError: updateProfileMutation.error,

    // Logout Action
    logout,

    // Logout All Action
    logoutAll: logoutAllMutation.mutate,
    isLoggingOutAll: logoutAllMutation.isPending,

    // Email Verification Action & State
    verifyEmail: verifyEmailMutation.mutate,
    verifyEmailAsync: verifyEmailMutation.mutateAsync,
    isVerifyingEmail: verifyEmailMutation.isPending,
    verifyEmailError: verifyEmailMutation.error,
    isVerifyEmailSuccess: verifyEmailMutation.isSuccess,

    // Forgot Password Action & State
    forgotPassword: forgotPasswordMutation.mutate,
    isForgettingPassword: forgotPasswordMutation.isPending,
    isForgotPasswordSuccess: forgotPasswordMutation.isSuccess,

    // Reset Password Action & State
    resetPassword: resetPasswordMutation.mutate,
    isResettingPassword: resetPasswordMutation.isPending,
    isResetPasswordSuccess: resetPasswordMutation.isSuccess,
  };
}
