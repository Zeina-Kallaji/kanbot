import { useState } from 'react';
import { useNavigate, useSearchParams, Link as RouterLink } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Box,
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Divider,
  Link,
  Alert,
  Stack,
} from '@mui/material';
import { PlayArrowRounded } from '@mui/icons-material';
import { useAuth } from './AuthContext';
import { login as apiLogin } from '../../api/auth';
import { ApiError } from '../../api/client';
import { FloatingThemeToggle } from '../../components/ThemeToggle';
import { useThemeMode } from '../../theme/useThemeMode';
import { DEMO_CREDENTIALS, DEMO_MODE } from '../../demo/config';

/**
 * Login Form Validation Schema
 */
const loginSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormData = z.infer<typeof loginSchema>;

/**
 * LoginPage Component
 * 
 * Allows users to log in with email and password.
 * 
 * Features:
 * - Client-side validation with zod
 * - Server error display (401 shows message above form)
 * - Loading state on submit button
 * - Redirect to original URL or /projects after success
 * - Link to register page
 * 
 * Acceptance Criteria (AUTH-2):
 * - Form: email, password
 * - 401 shows server message above the form
 * - On success, go to ?redirect= or /projects
 */
/** Only allow same-app paths ("/x"), never protocol-relative ("//host") or absolute URLs. */
function safeRedirect(value: string | null): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return '/projects';
  }
  return value;
}

export default function LoginPage() {
  const [serverError, setServerError] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const { mode } = useThemeMode();
  const { login: authLogin } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  function tryDemo() {
    setValue('email', DEMO_CREDENTIALS.email);
    setValue('password', DEMO_CREDENTIALS.password);
    void onSubmit({ ...DEMO_CREDENTIALS });
  }

  async function onSubmit(data: LoginFormData) {
    setServerError('');
    setIsLoading(true);

    try {
      const response = await apiLogin(data);
      
      // Update auth context
      authLogin(response.token, response.user);

      // Redirect to intended page or projects
      navigate(safeRedirect(searchParams.get('redirect')), { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        // Show server error message above form
        setServerError(error.message);
      } else {
        setServerError('An unexpected error occurred. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
        py: { xs: 3, sm: 8 },
      }}
    >
      <FloatingThemeToggle />
      <Container maxWidth="xs">
        <Paper
          elevation={2}
          sx={{
            width: '100%',
            p: { xs: 2.5, sm: 4 },
            borderRadius: 2,
          }}
        >
          <Box
            component="img"
            src={
              mode === 'dark'
                ? '/kanbot-logo-tagline-dark.svg'
                : '/kanbot-logo-tagline.svg'
            }
            alt="Kanbot — Your sprint board with an AI teammate"
            sx={{
              display: 'block',
              width: '100%',
              maxWidth: 230,
              height: 'auto',
              mx: 'auto',
              mb: 2,
            }}
          />

          <Typography variant="h2" sx={{ mb: 3, textAlign: 'center' }}>
            Log in to your account
          </Typography>

          {DEMO_MODE && (
            <Box sx={{ mb: 3 }}>
              <Button
                variant="contained"
                size="large"
                fullWidth
                startIcon={<PlayArrowRounded />}
                onClick={tryDemo}
                disabled={isLoading}
              >
                Explore the live demo
              </Button>
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 1, textAlign: 'center' }}
              >
                One click, no sign-up needed
              </Typography>
              <Divider sx={{ mt: 2.5, color: 'text.secondary', typography: 'body2' }}>
                or log in with email
              </Divider>
            </Box>
          )}

          {/* Server Error Message */}
          {serverError && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {serverError}
            </Alert>
          )}

          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <Stack spacing={2.5}>
              {/* Email Field */}
              <TextField
                label="Email"
                type="email"
                autoComplete="email"
                autoFocus={!DEMO_MODE}
                fullWidth
                error={!!errors.email}
                helperText={errors.email?.message}
                {...register('email')}
                disabled={isLoading}
              />

              {/* Password Field */}
              <TextField
                label="Password"
                type="password"
                autoComplete="current-password"
                fullWidth
                error={!!errors.password}
                helperText={errors.password?.message}
                {...register('password')}
                disabled={isLoading}
              />

              {/* Submit Button */}
              <Button
                type="submit"
                variant={DEMO_MODE ? 'outlined' : 'contained'}
                size="large"
                fullWidth
                disabled={isLoading}
                sx={{ mt: 1 }}
              >
                {isLoading ? 'Logging in...' : 'Log in'}
              </Button>
            </Stack>
          </form>

          {/* Register Link */}
          <Box sx={{ mt: 3, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Don't have an account?{' '}
              <Link
                component={RouterLink}
                to="/register"
                sx={{
                  fontWeight: 500,
                  textDecoration: 'none',
                  '&:hover': {
                    textDecoration: 'underline',
                  },
                }}
              >
                Create one
              </Link>
            </Typography>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}
