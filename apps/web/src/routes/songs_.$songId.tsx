import { createFileRoute } from '@tanstack/react-router';
import { SongPage } from '~/features/songs/SongPage';

export const Route = createFileRoute('/songs_/$songId')({ component: SongPage });
