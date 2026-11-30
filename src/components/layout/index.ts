import type { ComponentManifest } from '../manifest';
import { manifest as background } from './Background';
import { manifest as card } from './Card';
import { manifest as cardGrid } from '../gallery-additions/CardGrid';
import { manifest as splitScreen } from './SplitScreen';
import { manifest as reveal } from './Reveal';
import { manifest as lowerThird } from './LowerThird';
import { manifest as chapterCard } from './ChapterCard';
import { manifest as captionBar } from './CaptionBar';
import { manifest as progressTracker } from './ProgressTracker';
import { manifest as note } from './Note';
import { manifest as frameLayout } from './FrameLayout';

export const layoutManifests: ComponentManifest[] = [
  background,
  card,
  cardGrid,
  splitScreen,
  reveal,
  lowerThird,
  chapterCard,
  captionBar,
  progressTracker,
  note,
  frameLayout,
];
