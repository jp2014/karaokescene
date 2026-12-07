import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { SongsPage } from '~/features/songs/SongsPage';

export const Route = createFileRoute('/songs')({
  validateSearch: z.object({ q: z.string().optional() }),
  component: SongsPage,
});
