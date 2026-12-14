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
    return <Typography color="text.secondary">{emptyText}</Typography>;
  }

  return (
    <Box>
      <Box sx={{ '& p': { my: 1 }, '& ul, & ol': { pl: 3, my: 1 }, '& h1, & h2, & h3': { mt: 2, mb: 1 } }}>
        <ReactMarkdown>{summary.content}</ReactMarkdown>
      </Box>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
        Generated {formatDateTime(summary.generatedAt)}
      </Typography>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
        AI can make mistakes. Review before sharing or acting on this summary.
      </Typography>
    </Box>
  );
}
