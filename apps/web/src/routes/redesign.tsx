import { createFileRoute } from '@tanstack/react-router';
import { RedesignShowcasePage } from '~/features/redesign/RedesignShowcasePage';

export const Route = createFileRoute('/redesign')({ component: RedesignShowcasePage });
