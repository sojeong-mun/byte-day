import {
  channelsFileSchema,
  checkLesson,
  checkQuestions,
  lessonFileSchema,
  LEVELS,
  placementFileSchema,
  trackFileSchema,
  type ChannelsFile,
  type LessonFile,
  type Level,
  type PlacementFile,
} from '@byteday/shared';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse } from 'yaml';
import { z } from 'zod';

export const LEVEL_DIRS: Record<Level, string> = {
  BEGINNER: 'beginner',
  ELEMENTARY: 'elementary',
  INTERMEDIATE: 'intermediate',
  ADVANCED: 'advanced',
};

export interface LoadedLesson {
  path: string;
  file: LessonFile;
}

export interface LoadedTrack {
  channel: string;
  level: Level;
  units: { slug: string; title: string; lessons: LoadedLesson[] }[];
}

export interface LoadedContent {
  channels: ChannelsFile['channels'];
  tracks: LoadedTrack[];
  placements: { channel: string; file: PlacementFile }[];
  errors: string[];
}

// 콘텐츠 디렉터리 구조
// channels.yaml
// <채널>/placement.yaml
// <채널>/<레벨>/track.yaml, <채널>/<레벨>/<레슨 slug>.yaml
export function loadContent(root: string): LoadedContent {
  const errors: string[] = [];
  const at = (path: string) => relative(root, path).replaceAll('\\', '/');

  function read<S extends z.ZodType>(path: string, schema: S): z.infer<S> | null {
    let raw: unknown;
    try {
      raw = parse(readFileSync(path, 'utf8'));
    } catch (error) {
      errors.push(`${at(path)}: YAML을 읽을 수 없어요 (${error instanceof Error ? error.message.split('\n')[0] : error})`);
      return null;
    }
    const result = schema.safeParse(raw);
    if (!result.success) {
      for (const issue of result.error.issues) errors.push(`${at(path)}: ${issue.path.join('.') || '(root)'} ${issue.message}`);
      return null;
    }
    return result.data;
  }

  const channelsFile = read(join(root, 'channels.yaml'), channelsFileSchema);
  const channels = channelsFile?.channels ?? [];
  const tracks: LoadedTrack[] = [];
  const placements: LoadedContent['placements'] = [];
  const lessonSlugs = new Map<string, string>();

  for (const channel of channels) {
    const channelDir = join(root, channel.slug);
    if (!existsSync(channelDir)) continue;

    const placementPath = join(channelDir, 'placement.yaml');
    if (existsSync(placementPath)) {
      const placement = read(placementPath, placementFileSchema);
      if (placement) {
        errors.push(...checkQuestions(placement.questions).map((message) => `${at(placementPath)}: ${message}`));
        placements.push({ channel: channel.slug, file: placement });
      }
    }

    for (const level of LEVELS) {
      const levelDir = join(channelDir, LEVEL_DIRS[level]);
      if (!existsSync(levelDir) || !statSync(levelDir).isDirectory()) continue;

      const trackPath = join(levelDir, 'track.yaml');
      if (!existsSync(trackPath)) {
        errors.push(`${at(levelDir)}: track.yaml이 없어요.`);
        continue;
      }
      const track = read(trackPath, trackFileSchema);
      if (!track) continue;

      const listed = new Set<string>();
      const units: LoadedTrack['units'] = [];
      for (const unit of track.units) {
        const lessons: LoadedLesson[] = [];
        for (const slug of unit.lessons) {
          const path = join(levelDir, `${slug}.yaml`);
          listed.add(`${slug}.yaml`);
          if (!existsSync(path)) {
            errors.push(`${at(trackPath)}: ${slug}.yaml 파일이 없어요.`);
            continue;
          }
          const lesson = read(path, lessonFileSchema);
          if (!lesson) continue;
          if (lesson.slug !== slug) errors.push(`${at(path)}: slug(${lesson.slug})가 파일 이름과 달라요.`);
          const seen = lessonSlugs.get(lesson.slug);
          if (seen) errors.push(`${at(path)}: 레슨 slug가 ${seen}와 중복돼요.`);
          lessonSlugs.set(lesson.slug, at(path));
          errors.push(...checkLesson(lesson).map((message) => `${at(path)}: ${message}`));
          lessons.push({ path: at(path), file: lesson });
        }
        units.push({ slug: unit.slug, title: unit.title, lessons });
      }

      const unitSlugs = track.units.map((unit) => unit.slug);
      if (new Set(unitSlugs).size !== unitSlugs.length) errors.push(`${at(trackPath)}: 단원 slug가 중복돼요.`);
      for (const name of readdirSync(levelDir)) {
        if (name.endsWith('.yaml') && name !== 'track.yaml' && !listed.has(name)) {
          errors.push(`${at(join(levelDir, name))}: track.yaml에 없는 레슨 파일이에요.`);
        }
      }
      tracks.push({ channel: channel.slug, level, units });
    }
  }

  return { channels, tracks, placements, errors };
}
