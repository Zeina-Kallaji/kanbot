import { Box, Typography } from '@mui/material';
import ReactMarkdown from 'react-markdown';
import type { SprintSummary } from '../../../types/api';
import { formatDateTime } from '../../../lib/sprintFormat';

interface SprintSummaryContentProps {
  summary: SprintSummary | null;
  emptyText?: string;
}

/** Markdown sprint summary with its generation time and the AI disclaimer. */
export default function SprintSummaryContent({
  summary,
  emptyText = 'No AI summary generated for this sprint yet.',
}: SprintSummaryContentProps) {
  if (!summary?.content) {
    return <Typography color="textSecondary">{emptyText}</Typography>;
  }

  return (
    <Box>
      <Box
        sx={{
          fontSize: '0.875rem',
          lineHeight: 1.55,
          overflowWrap: 'anywhere',
          '& p': { my: 1 },
          '& ul, & ol': { pl: 2.5, my: 0.75, fontSize: '0.8125rem' },
          '& li': { my: 0.5 },
          '& h1, & h2, & h3': { fontSize: '0.8125rem', fontWeight: 600, lineHeight: 1.5, mt: 2, mb: 0.5 },
          '& > *:first-of-type': { mt: 0 },
        }}
      >
        <ReactMarkdown>{summary.content}</ReactMarkdown>
      </Box>
      <Typography variant="caption" color="textSecondary" sx={{ display: 'block', mt: 1.5 }}>
        Generated {formatDateTime(summary.generatedAt)}
      </Typography>
      <Typography variant="caption" color="textSecondary" sx={{ display: 'block' }}>
        AI can make mistakes. Review before sharing or acting on this summary.
      </Typography>
    </Box>
  );
}
