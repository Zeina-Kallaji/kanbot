import { useState } from 'react';
import { Box, Button, ButtonBase, Container, InputAdornment, TextField, Typography } from '@mui/material';
import { Add, FolderCopy, FolderOpen, Search, SearchOffOutlined } from '@mui/icons-material';
import EmptyState from '../../components/EmptyState';
import { ProjectsSkeleton } from '../../components/Skeletons';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import ErrorState from '../../components/ErrorState';
import {
  pageHeaderContentSx,
  pageHeaderIconSx,
  pageHeaderSx,
  pageHeaderTitleSx,
} from '../../components/layout/pageHeaderStyles';
import ProjectCard from './components/ProjectCard';
import { ProjectFormDialog } from './components/ProjectFormDialog';
import { useProjects } from '../../hooks/projects/useProjects';

/**
 * ProjectsPage Component
 * 
 * Main landing page showing list of user projects.
 * Displays empty state when no projects exist, or a grid of project cards.
 */
export default function ProjectsPage() {
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  useDocumentTitle('Projects');
  
  const { data, isLoading, error, refetch } = useProjects();
  
  const projects = data?.projects ?? [];
  const hasProjects = projects.length > 0;

  // Filter projects by search query
  const filteredProjects = projects.filter((project) => {
    const query = searchQuery.trim().toLowerCase();
    return (
      project.name.toLowerCase().includes(query) ||
      project.key.toLowerCase().includes(query) ||
      project.description.toLowerCase().includes(query)
    );
  });

  const handleCreateClick = () => {
    setCreateDialogOpen(true);
  };


  if (error) {
    return (
      <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
        <Container maxWidth="lg" sx={{ py: 4 }}>
          <ErrorState
            title="Couldn't load your projects"
            message={error instanceof Error ? error.message : 'Something went wrong'}
            onRetry={() => void refetch()}
          />
        </Container>
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      {/* Header */}
      <Box sx={pageHeaderSx}>
        <Container maxWidth="lg">
          <Box sx={pageHeaderContentSx}>
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                <FolderCopy sx={pageHeaderIconSx} />
                <Typography variant="h1" sx={pageHeaderTitleSx}>
                  Projects
                </Typography>
              </Box>
              {hasProjects && !isLoading && (
                <Typography
                  variant="body2"
                  color="textSecondary"
                  sx={{ mt: 0.5, fontSize: '0.875rem' }}
                >
                  {projects.length} {projects.length === 1 ? 'project' : 'projects'}
                </Typography>
              )}
            </Box>
            <Button variant="contained" startIcon={<Add />} onClick={handleCreateClick}>
              New project
            </Button>
          </Box>
        </Container>
      </Box>

      {/* Content */}
      <Container maxWidth="lg" sx={{ py: 4 }}>
        {isLoading ? (
          <ProjectsSkeleton />
        ) : !hasProjects ? (
          <EmptyState
            icon={<FolderOpen sx={{ fontSize: 64 }} />}
            title="No projects yet"
            description="Create your first project to start organizing your work with sprints and todos."
            action={
              <Button variant="contained" startIcon={<Add />} onClick={handleCreateClick}>
                Create your first project
              </Button>
            }
          />
        ) : (
          <>
            {/* Search Bar */}
            <Box sx={{ mb: 2.5 }}>
              <TextField
                fullWidth
                size="small"
                placeholder="Search projects"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                slotProps={{
                  htmlInput: { 'aria-label': 'Search projects' },
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search fontSize="small" />
                      </InputAdornment>
                    ),
                  },
                }}
                sx={{ maxWidth: 360 }}
              />
            </Box>

            {/* Projects Grid */}
            {filteredProjects.length === 0 ? (
              <EmptyState
                icon={<SearchOffOutlined />}
                title="No projects match"
                description={`Nothing found for "${searchQuery.trim()}".`}
                action={
                  <Button variant="outlined" color="inherit" onClick={() => setSearchQuery('')}>
                    Clear search
                  </Button>
                }
              />
            ) : (
              <Box 
                sx={{ 
                  display: 'grid',
                  gridTemplateColumns: {
                    xs: '1fr',
                    sm: 'repeat(2, minmax(0, 1fr))',
                    lg: 'repeat(3, minmax(0, 1fr))',
                  },
                  gap: 2,
                }}
              >
                {filteredProjects.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
                {!searchQuery.trim() && (
                  <ButtonBase
                    onClick={handleCreateClick}
                    sx={{
                      minHeight: 160,
                      p: 2.25,
                      flexDirection: 'column',
                      gap: 0.5,
                      border: '1.5px dashed',
                      borderColor: 'custom.borderStrong',
                      borderRadius: '10px',
                      color: 'text.secondary',
                      transition: 'border-color 0.15s, background-color 0.15s',
                      '&:hover': { borderColor: 'primary.main', bgcolor: 'action.hover' },
                    }}
                  >
                    <Box
                      component="span"
                      sx={{
                        width: 40,
                        height: 40,
                        mb: 0.75,
                        borderRadius: '50%',
                        display: 'grid',
                        placeItems: 'center',
                        bgcolor: 'custom.sectionHeader',
                        color: 'text.primary',
                      }}
                    >
                      <Add fontSize="small" />
                    </Box>
                    <Typography component="span" sx={{ fontWeight: 600, color: 'text.primary' }}>
                      New project
                    </Typography>
                    <Typography component="span" variant="body2">
                      A backlog, sprints and a board
                    </Typography>
                  </ButtonBase>
                )}
              </Box>
            )}
          </>
        )}
      </Container>

      {/* Create Project Dialog */}
      <ProjectFormDialog
        open={createDialogOpen}
        project={null}
        onClose={() => setCreateDialogOpen(false)}
      />
    </Box>
  );
}