import { useId, useState, type ReactNode } from 'react';
import {
  Box,
  Button,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  SvgIcon,
  type ButtonProps,
  type SvgIconProps,
} from '@mui/material';
import { KeyboardArrowDownRounded } from '@mui/icons-material';

/**
 * Sparkle icon painted with the AI gradient. AI actions keep the neutral
 * button look; only this icon tells them apart, so they never fight the
 * primary action for attention.
 */
export function AiSparkleIcon(props: SvgIconProps) {
  const gradientId = `ai-grad-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <SvgIcon {...props} aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--ai-from)" />
          <stop offset="1" stopColor="var(--ai-to)" />
        </linearGradient>
      </defs>
      <path
        fill={`url(#${gradientId})`}
        d="m19 9 1.25-2.75L23 5l-2.75-1.25L19 1l-1.25 2.75L15 5l2.75 1.25zm-7.5.5L9 4 6.5 9.5 1 12l5.5 2.5L9 20l2.5-5.5L17 12zM19 15l-1.25 2.75L15 19l2.75 1.25L19 23l1.25-2.75L23 19l-2.75-1.25z"
      />
    </SvgIcon>
  );
}

/** Secondary-style button for AI actions, with the gradient sparkle. */
export default function AiButton({ children, sx, ...props }: ButtonProps) {
  return (
    <Button
      variant="outlined"
      startIcon={<AiSparkleIcon />}
      {...props}
      sx={[
        { color: 'primary.main', fontWeight: 600 },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {children}
    </Button>
  );
}

export interface AiMenuAction {
  label: string;
  description: string;
  icon: ReactNode;
  onClick: () => void;
}

/** One "AI" button that opens a menu of AI actions (keeps toolbars calm). */
export function AiMenuButton({ actions, label = 'AI tools', size }: { actions: AiMenuAction[]; label?: string; size?: ButtonProps['size'] }) {
  const menuId = useId();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const close = () => setAnchorEl(null);
  return (
    <>
      <AiButton
        size={size}
        aria-haspopup="true"
        aria-controls={anchorEl ? menuId : undefined}
        aria-expanded={anchorEl ? 'true' : undefined}
        endIcon={<KeyboardArrowDownRounded />}
        onClick={(event) => setAnchorEl(event.currentTarget)}
      >
        {label}
      </AiButton>
      <Menu
        id={menuId}
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { width: 280, mt: 0.75 } } }}
      >
        {actions.map((action) => (
          <MenuItem
            key={action.label}
            onClick={() => {
              close();
              action.onClick();
            }}
            sx={{ alignItems: 'flex-start', py: 1, whiteSpace: 'normal' }}
          >
            <ListItemIcon sx={{ mt: '2px', color: 'primary.main' }}>{action.icon}</ListItemIcon>
            <ListItemText
              primary={action.label}
              secondary={action.description}
              slotProps={{
                primary: { sx: { fontWeight: 500, fontSize: '0.875rem' } },
                secondary: { sx: { fontSize: '0.75rem' } },
              }}
            />
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

/** Sparkle on a soft square, shown before the title of AI dialogs. */
export function AiIconTile() {
  return (
    <Box
      sx={{ width: 36, height: 36, borderRadius: '10px', display: 'grid', placeItems: 'center', bgcolor: 'custom.primarySoft' }}
    >
      <AiSparkleIcon fontSize="small" />
    </Box>
  );
}
