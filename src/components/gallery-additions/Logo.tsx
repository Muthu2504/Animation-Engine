import React from 'react';
import { Img, useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { lifecycle, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon, type IconName } from '../shared/Icon';
import { mix, popAt, riseAt, titleText, withAlpha } from '../diagrams/shared';

export const manifest: ComponentManifest = {
  name: 'logo',
  group: 'visual',
  oneLine: 'A brand lockup: the supplied logo image, or a glowing icon tile with the name and a caption beside it',
  useWhen: 'naming a company, product or tool on screen',
  notIf: 'a person → avatar-group; a decorative symbol → animated-icon or icon-badge',
  slots: ['name', 'src? (logo image)', 'icon?', 'caption?'],
  options: { size: ['sm', 'md', 'lg'] },
  stagings: ['all-at-once'],
  cost: 1,
  recall: true,
};

export interface LogoProps extends LifecycleProps {
  /** Brand name. Shown as the wordmark when there is no image. */
  name: string;
  /** Logo image. Without it the name is drawn as a wordmark. */
  src?: string;
  icon?: IconName;
  caption?: string;
  size?: 'sm' | 'md' | 'lg';
}

const HEIGHT = { sm: 64, md: 96, lg: 144 } as const;

export const Logo: React.FC<LogoProps> = ({ name, src, icon, caption, size = 'md', startFrame = 0, exitFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const h = HEIGHT[size];
  const c = theme.colors;
  const pop = popAt(frame, fps, startFrame);
  const r = riseAt(frame, fps, startFrame + 6);
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: h * 0.3, opacity: pop.opacity * (1 - exit), transform: `scale(${0.94 + 0.06 * pop.scale})` }}>
      {src ? (
        <Img src={src} style={{ height: h, width: 'auto', objectFit: 'contain' }} />
      ) : (
        <>
          {icon && (
            <div style={{ position: 'relative', flexShrink: 0 }}>
              <div style={{ position: 'absolute', left: '50%', top: '50%', width: h * 2, height: h * 2, marginLeft: -h, marginTop: -h, borderRadius: '50%', background: `radial-gradient(circle, ${withAlpha(c.primary, 0.2)}, ${withAlpha(c.primary, 0)} 68%)` }} />
              <div style={{ position: 'relative', width: h, height: h, borderRadius: h * 0.28, backgroundImage: `linear-gradient(135deg, ${c.primary}, ${mix(c.primary, c.tertiary, 0.55)})`, boxShadow: `${theme.shadows.raised}, inset 0 0 0 ${theme.strokeWidth / 2}px ${withAlpha(c.onAccent, 0.25)}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={icon} size={h * 0.56} color={c.onAccent} />
              </div>
            </div>
          )}
          <div style={{ transform: `translateX(${r.shift * 14}px)`, opacity: r.opacity }}>
            <div style={{ ...titleText, fontSize: h * 0.56, fontWeight: theme.fontWeights.bold, letterSpacing: theme.letterSpacing.tight, lineHeight: 1 }}>{name}</div>
            {caption && <div style={{ color: c.textMuted, fontFamily: theme.fonts.body, fontSize: Math.max(theme.fontSizes.caption, h * 0.2), fontWeight: theme.fontWeights.semibold, letterSpacing: theme.letterSpacing.wide, textTransform: 'uppercase', marginTop: h * 0.12 }}>{caption}</div>}
          </div>
        </>
      )}
      {src && caption && <div style={{ color: c.textMuted, fontFamily: theme.fonts.body, fontSize: theme.fontSizes.caption }}>{caption}</div>}
    </div>
  );
};

export default Logo;
