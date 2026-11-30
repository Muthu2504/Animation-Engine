import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { entranceStyle, lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Avatar } from './uiKit';

export const manifest: ComponentManifest = {
  name: 'chat-thread',
  group: 'ui',
  oneLine: 'Chat bubbles arriving one by one, with typing dots before each',
  useWhen: 'a dialogue, a Q&A, a customer chat, or showing how a chatbot answers',
  notIf: 'one line of speech → speech-bubble; a famous quotation → quote',
  slots: ['messages[{side, text, typing?}] (2–6)', 'left{name, icon?}?', 'right{name, icon?}?'],
  options: { side: ['left', 'right'], size: ['md', 'lg'], avatars: ['on', 'off'] },
  stagings: ['build-up', 'split-reveal'],
  cost: '1 per message',
  recall: false,
};

export interface ChatMessage {
  side: 'left' | 'right';
  text: string;
  /** Show the typing dots before this message. Default true. */
  typing?: boolean;
}

export interface ChatPerson {
  name: string;
  /** Lucide icon instead of initials (e.g. "bot"). */
  icon?: string;
  color?: string;
}

export interface ChatThreadProps extends LifecycleProps {
  messages: ChatMessage[];
  width: number;
  left?: ChatPerson;
  right?: ChatPerson;
  size?: 'md' | 'lg';
  showAvatars?: boolean;
  /** Frames the typing dots show before each message. */
  typingFrames?: number;
  /** Frames between a message landing and the next one starting. */
  gapFrames?: number;
}

/** Frame (relative to startFrame) when message `index` lands. */
export const chatMessageFrame = (
  messages: ChatMessage[],
  index: number,
  typingFrames = 20,
  gapFrames = 16,
): number => {
  let t = 0;
  for (let i = 0; i <= index && i < messages.length; i++) {
    t += messages[i].typing === false ? 0 : typingFrames;
    if (i < index) t += gapFrames;
  }
  return t;
};

const TypingDots: React.FC<{ frame: number; color: string; size: number }> = ({ frame, color, size }) => (
  <div style={{ display: 'flex', gap: size * 0.6, alignItems: 'center', height: size * 2.4 }}>
    {[0, 1, 2].map((d) => {
      // Each dot hops in turn on a 24-frame loop.
      const phase = (((frame - d * 4) % 24) + 24) % 24;
      const hop = phase < 12 ? Math.sin((phase / 12) * Math.PI) : 0;
      return (
        <div
          key={d}
          style={{
            width: size,
            height: size,
            borderRadius: '50%',
            backgroundColor: color,
            opacity: 0.5 + hop * 0.5,
            transform: `translateY(${-hop * size * 0.7}px)`,
          }}
        />
      );
    })}
  </div>
);

export const ChatThread: React.FC<ChatThreadProps> = ({
  messages,
  width,
  left = { name: 'Guest' },
  right = { name: 'You' },
  size = 'md',
  showAvatars = true,
  typingFrames = 20,
  gapFrames = 16,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });

  const fontSize = size === 'lg' ? theme.fontSizes.body : theme.fontSizes.label;
  const avatarSize = size === 'lg' ? theme.space(9) : theme.space(7);
  const padX = fontSize * 0.9;
  const padY = fontSize * 0.6;
  const tight = theme.radius / 3;
  const round = theme.radius * 2;

  return (
    <div style={{ width, display: 'flex', flexDirection: 'column', gap: theme.space(2.5), opacity: 1 - exit }}>
      {messages.map((m, i) => {
        const hasTyping = m.typing !== false;
        const lands = startFrame + chatMessageFrame(messages, i, typingFrames, gapFrames);
        const typingStart = lands - (hasTyping ? typingFrames : 0);
        if (frame < typingStart) return null;

        const isRight = m.side === 'right';
        const person = isRight ? right : left;
        const landed = frame >= lands;
        const p = landed ? progressAt(frame, fps, lands, 'snappy') : progressAt(frame, fps, typingStart, 'snappy');
        const bg = isRight ? theme.colors.primary : theme.colors.surface;
        const ink = isRight ? theme.colors.onAccent : theme.colors.text;
        const avatarP = progressAt(frame, fps, typingStart, 'bouncy');

        return (
          <div
            key={i}
            style={{
              display: 'flex',
              flexDirection: isRight ? 'row-reverse' : 'row',
              alignItems: 'flex-end',
              gap: theme.space(2),
            }}
          >
            {showAvatars && (
              <div style={{ transform: `scale(${avatarP})` }}>
                <Avatar name={person.name} size={avatarSize} color={person.color} index={isRight ? 0 : 1} icon={person.icon} />
              </div>
            )}
            <div
              style={{
                ...entranceStyle('pop', p),
                transformOrigin: isRight ? '100% 100%' : '0% 100%',
                maxWidth: '74%',
                padding: `${padY}px ${padX}px`,
                backgroundColor: bg,
                color: ink,
                boxShadow: theme.shadows.card,
                borderRadius: round,
                borderBottomLeftRadius: isRight ? round : tight,
                borderBottomRightRadius: isRight ? tight : round,
                fontFamily: theme.fonts.body,
                fontSize,
                fontWeight: theme.fontWeights.medium,
                lineHeight: theme.lineHeights.snug,
              }}
            >
              {landed ? (
                m.text
              ) : (
                <TypingDots
                  frame={frame - typingStart}
                  color={isRight ? theme.colors.onAccent : theme.colors.textMuted}
                  size={fontSize * 0.42}
                />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ChatThread;
