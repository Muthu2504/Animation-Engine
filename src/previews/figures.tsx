import React from 'react';
import { useCurrentFrame } from 'remotion';
import { theme } from '../theme/theme';
import { PreviewStage, type PreviewEntry } from './PreviewStage';
import { PhotosynthesisScene, manifest as illustrationManifest } from '../components/figures/Illustration';
import { AnatomyFigure, manifest as anatomyManifest } from '../components/figures/AnatomyFigure';
import { GeoMap, manifest as geoMapManifest } from '../components/figures/GeoMap';
import { Character, manifest as characterManifest, type CharacterBeat } from '../components/figures/Character';

const IllustrationPreview: React.FC = () => {
  const area = theme.grid.area(2, 10, 150, 860);
  return (
    <PreviewStage manifest={illustrationManifest}>
      <div style={theme.grid.style(area)}>
        <PhotosynthesisScene width={area.width} height={area.height} startFrame={8} />
      </div>
    </PreviewStage>
  );
};

const AnatomyPreview: React.FC = () => {
  const area = theme.grid.area(1, 12, 140, 900);
  return (
    <PreviewStage manifest={anatomyManifest}>
      <div style={theme.grid.style(area)}>
        <AnatomyFigure
          width={area.width}
          height={area.height}
          startFrame={6}
          highlight={['heart']}
          labels={[{ region: 'heart', text: 'Heart' }]}
          beats={[
            {
              at: 80,
              highlight: ['lungs-left', 'lungs-right'],
              labels: [
                { region: 'lungs-right', text: 'Right lung' },
                { region: 'lungs-left', text: 'Left lung' },
              ],
            },
            {
              at: 140,
              highlight: ['heart', 'lungs-left', 'lungs-right'],
              labels: [
                { region: 'heart', text: 'Heart' },
                { region: 'lungs-right', text: 'Right lung' },
                { region: 'lungs-left', text: 'Left lung' },
                { region: 'brain', text: 'Brain', side: 'left' },
              ],
            },
          ]}
        />
      </div>
    </PreviewStage>
  );
};

const GeoMapPreview: React.FC = () => {
  const area = theme.grid.area(1, 12, 120, 900);
  return (
    <PreviewStage manifest={geoMapManifest}>
      <div style={theme.grid.style(area)}>
        <GeoMap
          width={area.width}
          height={area.height}
          startFrame={4}
          highlight={['India']}
          focus={['India']}
          focusFrame={60}
          pins={[
            { lon: 77.21, lat: 28.61, label: 'New Delhi' },
            { lon: 72.88, lat: 19.08, label: 'Mumbai' },
          ]}
          routes={[{ from: [72.88, 19.08], to: [77.21, 28.61] }]}
        />
      </div>
    </PreviewStage>
  );
};

const CHARACTER_BEATS: CharacterBeat[] = [
  { at: 30, pose: 'wave', expression: 'happy' },
  { at: 80, pose: 'point', expression: 'neutral' },
  { at: 125, pose: 'think', expression: 'thinking' },
  { at: 170, pose: 'idle', expression: 'surprised' },
];

const CharacterPreview: React.FC = () => {
  const frame = useCurrentFrame();
  const current = [{ at: 0, pose: 'idle', expression: 'happy' }, ...CHARACTER_BEATS].filter((b) => b.at <= frame).pop();
  const area = theme.grid.area(2, 6, 160, 840);
  return (
    <PreviewStage manifest={characterManifest}>
      <div style={{ ...theme.grid.style(area), display: 'flex', justifyContent: 'center', alignItems: 'flex-end' }}>
        <Character height={780} startFrame={4} pose="idle" expression="happy" beats={CHARACTER_BEATS} />
      </div>
      <div
        style={{
          position: 'absolute',
          left: theme.grid.colX(9),
          top: 440,
          color: theme.colors.textMuted,
          fontSize: theme.fontSizes.label,
          fontFamily: theme.fonts.mono,
          lineHeight: theme.lineHeights.normal,
        }}
      >
        <div>
          pose: <span style={{ color: theme.colors.text }}>{current?.pose}</span>
        </div>
        <div>
          expression: <span style={{ color: theme.colors.text }}>{current?.expression}</span>
        </div>
      </div>
    </PreviewStage>
  );
};

export const figuresPreviews: PreviewEntry[] = [
  { id: 'illustration', component: IllustrationPreview, durationInFrames: 180 },
  { id: 'anatomy-figure', component: AnatomyPreview, durationInFrames: 210 },
  { id: 'geo-map', component: GeoMapPreview, durationInFrames: 210 },
  { id: 'character', component: CharacterPreview, durationInFrames: 210 },
];
