import React from 'react';
import { interpolateColors, useCurrentFrame, useVideoConfig } from 'remotion';
import { geoGraticule10, geoInterpolate, geoNaturalEarth1, geoPath, type GeoProjection } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import world from 'world-atlas/countries-110m.json';
import { theme } from '../../theme/theme';
import { easeAt, lifecycle, linearAt, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { beatWeights, wave } from './beats';

export const manifest: ComponentManifest = {
  name: 'geo-map',
  group: 'visual',
  oneLine: 'World map that draws in, highlights countries, drops pins and draws routes',
  useWhen: 'places, spread across countries, journeys/trade routes, or a value per country',
  notIf: 'a single city photo → image; a body → anatomy-figure; abstract regions → illustration',
  slots: [
    'highlight?[country name]',
    'pins?[{lon, lat, label?}]',
    'routes?[{from:[lon,lat], to:[lon,lat]}]',
    'heat?{country: 0..1}',
    'focus?[country name]',
  ],
  options: { camera: ['world', 'focus'] },
  stagings: ['all-at-once', 'build-up', 'zoom-into', 'hero-fullbleed'],
  cost: 3,
  recall: true,
};

type CountryProps = { name: string };
type Country = Feature<Geometry, CountryProps>;

const topology = world as unknown as Topology<{ countries: GeometryCollection<CountryProps> }>;
const COUNTRIES: Country[] = (
  feature(topology, topology.objects.countries) as FeatureCollection<Geometry, CountryProps>
).features;
const SPHERE = { type: 'Sphere' } as const;
const GRATICULE = geoGraticule10();

export interface GeoPin {
  lon: number;
  lat: number;
  label?: string;
}

export interface GeoRoute {
  from: [number, number];
  to: [number, number];
}

export interface GeoMapProps extends LifecycleProps {
  width: number;
  height: number;
  /** Country names as in Natural Earth (e.g. "India", "United States of America"). */
  highlight?: string[];
  pins?: GeoPin[];
  routes?: GeoRoute[];
  /** Choropleth 0..1 per country name (primary ramp). */
  heat?: Record<string, number>;
  /** Countries to zoom/fit the camera to. */
  focus?: string[];
  /** Absolute frame the camera move starts. Default startFrame + 50. */
  focusFrame?: number;
  /** Absolute frame pins start dropping. Default: after the camera settles. */
  pinsFrame?: number;
}

const DRAW_IN = 30; // frames for countries to sweep in west→east
const HILITE_AT = DRAW_IN + 6; // highlight fill starts after draw-in
const CAMERA = 45; // fixed camera-move duration
const MAX_ZOOM = 8;

interface Camera {
  k: number;
  cx: number;
  cy: number;
}

export const GeoMap: React.FC<GeoMapProps> = ({
  width,
  height,
  highlight = [],
  pins = [],
  routes = [],
  heat = {},
  focus = [],
  focusFrame,
  pinsFrame,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const clipId = `geo-map-clip-${React.useId().replace(/:/g, '')}`;

  const projection: GeoProjection = React.useMemo(
    () => geoNaturalEarth1().fitExtent([[0, 0], [width, height]], SPHERE),
    [width, height],
  );
  const path = React.useMemo(() => geoPath(projection), [projection]);

  const shapes = React.useMemo(
    () =>
      COUNTRIES.map((f) => ({
        name: f.properties.name,
        d: path(f) ?? '',
        cx: path.centroid(f)[0],
      })),
    [path],
  );

  // ── Camera: world view → fit focus countries (zoom in log space).
  const target: Camera = React.useMemo(() => {
    const feats = COUNTRIES.filter((f) => focus.includes(f.properties.name));
    if (feats.length === 0) return { k: 1, cx: width / 2, cy: height / 2 };
    const [[x0, y0], [x1, y1]] = path.bounds({ type: 'FeatureCollection', features: feats });
    const k = Math.min(MAX_ZOOM, (width * 0.7) / Math.max(1, x1 - x0), (height * 0.7) / Math.max(1, y1 - y0));
    return { k, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  }, [focus, path, width, height]);

  const camStart = focusFrame ?? startFrame + 50;
  const t = focus.length > 0 ? easeAt(frame, camStart, CAMERA) : 0;
  const cam: Camera = {
    k: Math.exp(Math.log(target.k) * t),
    cx: width / 2 + (target.cx - width / 2) * t,
    cy: height / 2 + (target.cy - height / 2) * t,
  };
  const toScreen = (x: number, y: number): [number, number] => [
    width / 2 + (x - cam.cx) * cam.k,
    height / 2 + (y - cam.cy) * cam.k,
  ];
  const project = (lonLat: [number, number]): [number, number] => {
    const p = projection(lonLat) ?? [0, 0];
    return toScreen(p[0], p[1]);
  };

  // ── Fills.
  const hiWeight = beatWeights(frame, [startFrame + HILITE_AT])[1];
  const pulse = (wave(frame, 40) + 1) / 2;
  const fillFor = (name: string): string => {
    const h = heat[name];
    let base: string = theme.colors.surfaceRaised;
    if (h !== undefined) {
      const v = Math.max(0, Math.min(1, h)) * hiWeight;
      base = interpolateColors(v, [0, 1], [theme.colors.surfaceRaised, theme.colors.primary]);
    }
    if (highlight.includes(name)) {
      return interpolateColors(hiWeight, [0, 1], [base, theme.colors.primary]);
    }
    return base;
  };

  const pinsStart = pinsFrame ?? (focus.length > 0 ? camStart + CAMERA : startFrame + HILITE_AT + 10);
  const routesStart = pinsStart + pins.length * 8 + 10;
  const fontSize = theme.fontSizes.label;
  const groupTransform = `translate(${width / 2} ${height / 2}) scale(${cam.k}) translate(${-cam.cx} ${-cam.cy})`;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ opacity: 1 - exit, overflow: 'hidden' }}>
      <defs>
        <clipPath id={clipId}>
          <rect x={0} y={0} width={width} height={height} rx={theme.radius} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <g transform={groupTransform}>
          <path
            d={path(SPHERE) ?? ''}
            fill={theme.colors.surface}
            fillOpacity={0.35}
            stroke={theme.colors.border}
            strokeWidth={theme.strokeWidth / 2}
            vectorEffect="non-scaling-stroke"
            opacity={linearAt(frame, startFrame, 12)}
          />
          <path
            d={path(GRATICULE) ?? ''}
            fill="none"
            stroke={theme.colors.border}
            strokeWidth={theme.strokeWidth / 4}
            vectorEffect="non-scaling-stroke"
            opacity={0.5 * linearAt(frame, startFrame, 12)}
          />
          {shapes.map((s, i) => {
            const delay = (s.cx / width) * (DRAW_IN - 12);
            const appear = linearAt(frame, startFrame + delay, 12);
            const lit = highlight.includes(s.name);
            return (
              <path
                key={`${s.name}-${i}`}
                d={s.d}
                fill={fillFor(s.name)}
                stroke={lit ? theme.colors.onAccent : theme.colors.background}
                strokeOpacity={lit ? 0.5 * hiWeight : 1}
                strokeWidth={theme.strokeWidth / 2}
                strokeLinejoin={theme.lineJoin}
                vectorEffect="non-scaling-stroke"
                opacity={appear}
                style={
                  lit && hiWeight > 0.01
                    ? { filter: `drop-shadow(0 0 ${(6 + 10 * pulse) / cam.k}px ${theme.colors.primary})` }
                    : undefined
                }
              />
            );
          })}
        </g>

        {/* Routes (screen space, constant stroke) */}
        {routes.map((r, i) => {
          const interp = geoInterpolate(r.from, r.to);
          const N = 48;
          const a = project(r.from);
          const b = project(r.to);
          const dx = b[0] - a[0];
          const dy = b[1] - a[1];
          const len = Math.hypot(dx, dy) || 1;
          // Perpendicular lift so short great-circle arcs still read as arcs.
          const nx = dy / len;
          const ny = -dx / len;
          const lift = len * 0.18;
          const pts = Array.from({ length: N + 1 }, (_, j) => {
            const u = j / N;
            const [x, y] = project(interp(u));
            const s = Math.sin(Math.PI * u) * lift;
            return [x + nx * s, y + ny * s] as const;
          });
          const d = pts.map(([x, y], j) => `${j === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
          const draw = easeAt(frame, routesStart + i * 12, 30);
          if (draw <= 0) return null;
          const head = pts[Math.round(draw * N)];
          return (
            <g key={`route-${i}`}>
              <path
                d={d}
                fill="none"
                stroke={theme.colors.secondary}
                strokeWidth={theme.strokeWidth}
                strokeLinecap={theme.lineCap}
                pathLength={1}
                strokeDasharray={1}
                strokeDashoffset={1 - draw}
              />
              <circle cx={head[0]} cy={head[1]} r={theme.strokeWidth * 2.5} fill={theme.colors.secondary} />
            </g>
          );
        })}

        {/* Pins */}
        {pins.map((p, i) => {
          const s = pinsStart + i * 8;
          const drop = progressAt(frame, fps, s, 'bouncy');
          if (frame < s) return null;
          const [x, y] = project([p.lon, p.lat]);
          const ringT = ((frame - s) % 40) / 40;
          const labelO = linearAt(frame, s + 8, 10);
          const r = 12;
          return (
            <g key={`pin-${i}`} transform={`translate(${x} ${y})`}>
              <circle r={r + ringT * 36} fill="none" stroke={theme.colors.secondary} strokeWidth={theme.strokeWidth} opacity={(1 - ringT) * 0.8 * Math.min(1, drop)} />
              <g transform={`translate(0 ${(1 - drop) * -60})`} opacity={Math.min(1, drop * 2)}>
                <circle r={r * 1.9} fill={theme.colors.secondary} opacity={0.25} />
                <circle r={r} fill={theme.colors.secondary} stroke={theme.colors.onAccent} strokeWidth={theme.strokeWidth} />
              </g>
              {p.label && (
                <g opacity={labelO} transform={`translate(${r * 2 + 8} 0)`}>
                  <rect
                    x={0}
                    y={-fontSize * 0.95}
                    width={p.label.length * fontSize * 0.6 + 32}
                    height={fontSize * 1.9}
                    rx={theme.radius}
                    fill={theme.colors.surface}
                    stroke={theme.colors.border}
                    strokeWidth={theme.strokeWidth / 2}
                  />
                  <text
                    x={16}
                    y={fontSize * 0.35}
                    fill={theme.colors.text}
                    style={{ fontFamily: theme.fonts.body, fontSize, fontWeight: theme.fontWeights.semibold }}
                  >
                    {p.label}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </g>
    </svg>
  );
};

export default GeoMap;
