import type { ComponentManifest } from '../manifest';
import { manifest as titleBlock } from './TitleBlock';
import { manifest as bigStatement } from './BigStatement';
import { manifest as definition } from './Definition';
import { manifest as keyPoints } from './KeyPoints';
import { manifest as quote } from './Quote';
import { manifest as formula } from './Formula';
import { manifest as codeBlock } from './CodeBlock';
import { manifest as body } from '../gallery-additions/Body';
import { manifest as callout } from '../gallery-additions/Callout';
import { manifest as titleScene } from '../gallery-additions/TitleScene';
import { manifest as codeScene } from '../gallery-additions/CodeScene';
import { manifest as prosCons } from './ProsCons';
import { manifest as kineticType } from './KineticType';
import { manifest as sourceTag } from './SourceTag';

export const textManifests: ComponentManifest[] = [
  titleBlock,
  bigStatement,
  definition,
  keyPoints,
  quote,
  formula,
  codeBlock,
  body,
  callout,
  titleScene,
  codeScene,
  prosCons,
  kineticType,
  sourceTag,
];
