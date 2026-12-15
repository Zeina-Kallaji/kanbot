import { useId, useState } from 'react';
import {
  Avatar,
  Box,
  ButtonBase,
  Divider,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Typography,
} from '@mui/material';
import {
  CheckRounded,
  ContentCopyOutlined,
  DarkModeOutlined,
  LightModeOutlined,
  Logout,
  SettingsBrightnessOutlined,
  UnfoldMoreRounded,
} from '@mui/icons-material';
import { useAuth } from '../../features/auth/AuthContext';
import { copyText } from '../../lib/copyText';
import { useThemeMode } from '../../theme/useThemeMode';
import type { User } from '../../types/api';
import ConfirmDialog from '../ConfirmDialog';

function UserAvatar({ name, size }: { name: string; size: number }) {
  return (
    <Avatar
      aria-hidden="true"
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        bgcolor: 'custom.primaryFill',
        color: 'common.white',
        fontSize: '0.875rem',
        fontWeight: 600,
      }}
    >
      {name.charAt(0).toUpperCase() || 'U'}
    </Avatar>
  );
}

/** The whole address: a long one continues on a second line, split before the @ first. */
function FullEmail({ email }: { email: string }) {
  const at = email.lastIndexOf('@');
  return (
    <Typography
      component="span"
      sx={{ display: 'block', fontSize: '0.75rem', lineHeight: 1.4, color: 'text.secondary', overflowWrap: 'anywhere' }}
    >
      {email.slice(0, at)}
      <wbr />
      {email.slice(at)}
    </Typography>
  );
}

function Identity({ user, avatarSize }: { user: User; avatarSize: number }) {
  return (
    <>
      <UserAvatar name={user.name} size={avatarSize} />
      <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
        <Typography component="span" noWrap sx={{ display: 'block', fontSize: '0.8125rem', fontWeight: 600 }}>
          {user.name}
        </Typography>
        <FullEmail email={user.email} />
      </Box>
    </>
  );
}

/** Who is signed in, with appearance, copy email and log out (AUTH-4). */
export default function AccountMenu() {
  const { user, logout } = useAuth();
  const { mode, followsSystem, setMode, followSystem } = useThemeMode();
  const menuId = useId();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (!user) return null;

  const close = () => setAnchorEl(null);
  const themes = [
    { label: 'Light', icon: <LightModeOutlined fontSize="small" />, checked: !followsSystem && mode === 'light', apply: () => setMode('light') },
    { label: 'Dark', icon: <DarkModeOutlined fontSize="small" />, checked: !followsSystem && mode === 'dark', apply: () => setMode('dark') },
    { label: 'Same as device', icon: <SettingsBrightnessOutlined fontSize="small" />, checked: followsSystem, apply: followSystem },
  ];

  return (
    <Box sx={{ p: 1 }}>
      <ButtonBase
        onClick={(event) => setAnchorEl(event.currentTarget)}
        aria-label={`Account menu, ${user.name}, ${user.email}`}
        aria-haspopup="true"
        aria-controls={anchorEl ? menuId : undefined}
        aria-expanded={anchorEl ? 'true' : undefined}
        sx={{
          width: '100%',
          justifyContent: 'flex-start',
          textAlign: 'left',
          gap: 1.25,
          px: 1,
          py: 1.25,
          borderRadius: 1.5,
          transition: 'background-color 0.15s',
          '&:hover': { bgcolor: 'action.hover' },
        }}
      >
        <Identity user={user} avatarSize={32} />
        <UnfoldMoreRounded aria-hidden="true" sx={{ fontSize: 16, color: 'text.secondary', mx: -0.25 }} />
      </ButtonBase>

      <Menu
        id={menuId}
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={close}
        anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { sx: { width: 224, mt: -1 } } }}
      >
        <Typography
          component="li"
          role="presentation"
          sx={{ px: 1.5, pt: 0.75, pb: 0.5, fontSize: '0.75rem', fontWeight: 600, color: 'text.secondary' }}
        >
          Appearance
        </Typography>
        {themes.map(({ label, icon, checked, apply }) => (
          <MenuItem key={label} role="menuitemradio" aria-checked={checked} onClick={apply}>
            <ListItemIcon>{icon}</ListItemIcon>
            <ListItemText>{label}</ListItemText>
            {checked && <CheckRounded fontSize="small" sx={{ color: 'primary.main' }} />}
          </MenuItem>
        ))}
        <Divider />
        <MenuItem
          onClick={() => {
            close();
            void copyText(user.email, 'Email');
          }}
        >
          <ListItemIcon>
            <ContentCopyOutlined fontSize="small" />
          </ListItemIcon>
          <ListItemText>Copy email</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() => {
            close();
            setConfirmOpen(true);
          }}
        >
          <ListItemIcon>
            <Logout fontSize="small" />
          </ListItemIcon>
          <ListItemText>Log out…</ListItemText>
        </MenuItem>
      </Menu>

      <ConfirmDialog
        open={confirmOpen}
        tone="confirm"
        title="Do you want to log out?"
        description="Your work is saved. You can log back in any time."
        preview={
          <Stack
            direction="row"
            sx={{
              width: 280,
              maxWidth: '100%',
              alignItems: 'center',
              gap: 1.5,
              px: 1.75,
              py: 1.5,
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 1.25,
              bgcolor: 'background.paper',
            }}
          >
            <Identity user={user} avatarSize={40} />
          </Stack>
        }
        confirmText="Log out"
        cancelText="Stay"
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          logout();
        }}
      />
    </Box>
  );
}
