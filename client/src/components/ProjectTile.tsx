import { Box } from '@mui/material';

const TONES = [
  ['custom.primarySoft', 'primary.main'],
  ['custom.typeTaskBg', 'custom.typeTaskText'],
  ['custom.priorityHighBg', 'custom.priorityHighText'],
  ['custom.typeStoryBg', 'custom.typeStoryText'],
  ['custom.priorityMediumBg', 'custom.priorityMediumText'],
] as const;

/** The project key on a soft square. The same project always gets the same color. */
export default function ProjectTile({ projectKey }: { projectKey: string }) {
  const sum = [...projectKey].reduce((total, letter) => total + letter.charCodeAt(0), 0);
  const [background, color] = TONES[sum % TONES.length];
  return (
    <Box
      component="span"
      sx={{
        minWidth: 40,
        height: 40,
        px: 0.75,
        borderRadius: '10px',
        bgcolor: background,
        color,
        fontSize: projectKey.length > 3 ? '0.6875rem' : '0.75rem',
        fontWeight: 700,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {projectKey}
    </Box>
  );
}
