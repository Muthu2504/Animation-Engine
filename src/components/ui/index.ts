import { interactionKitManifest } from '../gallery-additions/MotionSets.manifest';
import type { ComponentManifest } from '../manifest';
import { manifest as chatThread } from './ChatThread';
import { manifest as speechBubble } from './SpeechBubble';
import { manifest as notification } from './Notification';
import { manifest as searchBar } from './SearchBar';
import { manifest as terminal } from './Terminal';
import { manifest as progressBar } from './ProgressBar';
import { manifest as stateChip } from './StateChip';
import { manifest as loading } from './Loading';
import { manifest as rating } from './Rating';
import { manifest as testimonial } from './Testimonial';
import { manifest as badge } from './Badge';
import { manifest as quizCard } from './QuizCard';
import { manifest as flashcard } from './Flashcard';
import { manifest as countdown } from './Countdown';
import { manifest as avatarGroup } from './AvatarGroup';
import { manifest as keyValueList } from './KeyValueList';

export const uiManifests: ComponentManifest[] = [
  interactionKitManifest,
  chatThread,
  speechBubble,
  notification,
  searchBar,
  terminal,
  progressBar,
  stateChip,
  loading,
  rating,
  testimonial,
  badge,
  quizCard,
  flashcard,
  countdown,
  avatarGroup,
  keyValueList,
];
