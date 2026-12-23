import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandHeader } from '../components/BrandHeader';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import {
  getPublishedCourseLessonsFromCloud,
  listPublishedCoursesFromCloud,
} from '../firebase';
import { t } from '../i18n';
import { SEED_COURSES } from '../sampleData';
import { DarkThemeTokens as T } from '../theme';
import type { AppLanguage, CloudUserInfo, CodingCourse, CourseLesson } from '../types';

interface CoursesScreenProps {
  lang: AppLanguage;
  onToggleLang: () => void;
  user: CloudUserInfo | null;
  completedLessons: string[];
  onOpenPrompt: () => void;
  onPressAccount: () => void;
  onToggleLessonCompleted: (courseId: string, lessonId: string) => Promise<void>;
}

export function CoursesScreen({
  lang,
  onToggleLang,
  user,
  completedLessons,
  onOpenPrompt,
  onPressAccount,
  onToggleLessonCompleted,
}: CoursesScreenProps) {
  const [courses, setCourses] = useState<CodingCourse[]>(SEED_COURSES);
  const [selectedCourse, setSelectedCourse] = useState<CodingCourse | null>(null);
  const [courseLessons, setCourseLessons] = useState<CourseLesson[]>([]);
  const [loadingLessons, setLoadingLessons] = useState(false);
  const [selectedLesson, setSelectedLesson] = useState<CourseLesson | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const cloudCourses = await listPublishedCoursesFromCloud();
        if (cloudCourses.length > 0) {
          const map = new Map<string, CodingCourse>();
          SEED_COURSES.forEach((c) => map.set(c.id, c));
          cloudCourses.forEach((c) => {
            const existing = map.get(c.id);
            map.set(c.id, { ...c, lessons: existing?.lessons || [] });
          });
          setCourses(Array.from(map.values()));
        }
      } catch {
        // Keep built-in seed courses when offline
      }
    })();
  }, []);

  const handleOpenCourse = async (course: CodingCourse) => {
    setSelectedCourse(course);
    if (course.lessons.length > 0) {
      setCourseLessons(course.lessons);
    } else {
      setCourseLessons([]);
    }
    setLoadingLessons(true);
    try {
      const liveLessons = await getPublishedCourseLessonsFromCloud(course.id);
      if (liveLessons.length > 0) {
        setCourseLessons(liveLessons);
      } else {
        const fallback = SEED_COURSES.find((c) => c.id === course.id)?.lessons || [];
        setCourseLessons(fallback);
      }
    } catch {
      const fallback = SEED_COURSES.find((c) => c.id === course.id)?.lessons || [];
      setCourseLessons(fallback);
    } finally {
      setLoadingLessons(false);
    }
  };

  if (selectedCourse && selectedLesson) {
    const isDone = completedLessons.includes(selectedLesson.id);
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.lessonHeader}>
          <Pressable
            onPress={() => {
              setSelectedLesson(null);
              setShowHint(false);
              setShowSolution(false);
            }}
          >
            <Text style={styles.backLink}>← {selectedCourse.title}</Text>
          </Pressable>
          <Text style={styles.langPill}>{selectedLesson.language.toUpperCase()}</Text>
        </View>
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.lessonOrder}>Lesson {selectedLesson.order}</Text>
          <Text style={styles.lessonTitle}>{selectedLesson.title}</Text>

          <Card>
            <Text style={styles.sectionLabel}>Concept</Text>
            <Text style={styles.bodyText}>{selectedLesson.explanation}</Text>
          </Card>

          <Card highlight="plum">
            <Text style={styles.sectionLabel}>{t(lang, 'workedExample')}</Text>
            <View style={styles.codeBox}>
              <Text style={styles.codeText}>{selectedLesson.exampleCode}</Text>
            </View>
          </Card>

          <Card highlight="amber">
            <Text style={styles.sectionLabel}>{t(lang, 'yourTask')}</Text>
            <Text style={styles.bodyText}>{selectedLesson.task}</Text>
            <View style={[styles.codeBox, { marginTop: 10 }]}>
              <Text style={styles.codeText}>{selectedLesson.starterCode}</Text>
            </View>
          </Card>

          <View style={styles.btnRow}>
            <Button
              label={showHint ? t(lang, 'hideHint') : t(lang, 'showHint')}
              variant="secondary"
              onPress={() => setShowHint((v) => !v)}
              style={{ flex: 1 }}
            />
            <Button
              label={showSolution ? t(lang, 'hideSolution') : t(lang, 'showSolution')}
              variant="secondary"
              onPress={() => setShowSolution((v) => !v)}
              style={{ flex: 1 }}
            />
          </View>

          {showHint ? (
            <Card highlight="amber">
              <Text style={styles.hintText}>{selectedLesson.hint}</Text>
            </Card>
          ) : null}

          {showSolution ? (
            <Card highlight="success">
              <Text style={styles.sectionLabel}>Reference Solution</Text>
              <View style={styles.codeBox}>
                <Text style={styles.codeText}>{selectedLesson.solution}</Text>
              </View>
            </Card>
          ) : null}

          <Button
            label={isDone ? `✓ ${t(lang, 'completed')}` : t(lang, 'markComplete')}
            variant={isDone ? 'success' : 'primary'}
            fullWidth
            onPress={() => void onToggleLessonCompleted(selectedCourse.id, selectedLesson.id)}
          />
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (selectedCourse) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.lessonHeader}>
          <Pressable onPress={() => setSelectedCourse(null)}>
            <Text style={styles.backLink}>← {t(lang, 'coursesTitle')}</Text>
          </Pressable>
          <Text style={styles.langPill}>{selectedCourse.language.toUpperCase()}</Text>
        </View>
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.lessonTitle}>
            {selectedCourse.emoji} {selectedCourse.title}
          </Text>
          <Text style={styles.bodyMuted}>{selectedCourse.description}</Text>

          {loadingLessons && courseLessons.length === 0 ? (
            <ActivityIndicator color={T.accentPrimary} style={{ marginVertical: 20 }} />
          ) : null}

          {courseLessons.map((lesson) => {
            const done = completedLessons.includes(lesson.id);
            return (
              <Pressable
                key={lesson.id}
                onPress={() => {
                  setSelectedLesson(lesson);
                  setShowHint(false);
                  setShowSolution(false);
                }}
              >
                <Card highlight={done ? 'success' : 'none'} style={styles.lessonRow}>
                  <View style={styles.orderBadge}>
                    <Text style={styles.orderBadgeText}>{done ? '✓' : lesson.order}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle}>{lesson.title}</Text>
                    <Text style={styles.rowMeta}>
                      fn: {lesson.functionName}() · {lesson.tests.length} tests
                    </Text>
                  </View>
                  <Text style={styles.rowArrow}>→</Text>
                </Card>
              </Pressable>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <BrandHeader
        lang={lang}
        onToggleLang={onToggleLang}
        user={user}
        onOpenPrompt={onOpenPrompt}
        onPressAccount={onPressAccount}
        title={t(lang, 'coursesTitle')}
        subtitle={t(lang, 'coursesSubtitle')}
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        {courses.map((course) => {
          const doneCount =
            course.lessons.length > 0
              ? course.lessons.filter((l) => completedLessons.includes(l.id)).length
              : 0;
          const pct =
            course.lessonCount > 0 ? Math.min(100, Math.round((doneCount / course.lessonCount) * 100)) : 0;
          return (
            <Pressable key={course.id} onPress={() => void handleOpenCourse(course)}>
              <Card highlight="plum" style={{ gap: 10 }}>
                <View style={styles.courseTop}>
                  <Text style={styles.courseEmoji}>{course.emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.courseTitle}>{course.title}</Text>
                    <Text style={styles.courseMeta}>
                      {course.language.toUpperCase()} · {course.lessonCount} lessons
                      {user ? ' · Synced' : ''}
                    </Text>
                  </View>
                </View>
                <Text style={styles.bodyText}>{course.description}</Text>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${pct}%` }]} />
                </View>
              </Card>
            </Pressable>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: T.bgCanvas },
  scroll: { padding: T.spacing.lg, gap: 14, paddingBottom: 32 },
  lessonHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: T.spacing.lg,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: T.borderHairline,
  },
  backLink: { color: T.accentPrimary, fontSize: 14, fontWeight: '700' },
  langPill: { color: T.amberSoftText, fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  courseTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  courseEmoji: { fontSize: 30 },
  courseTitle: { color: T.textPrimary, fontSize: 18, fontWeight: '800' },
  courseMeta: { color: T.accentPrimary, fontSize: 12, fontWeight: '700', marginTop: 2 },
  progressTrack: { height: 6, borderRadius: 3, backgroundColor: T.bgSubtle, overflow: 'hidden' },
  progressFill: { height: 6, backgroundColor: T.successAccent },
  lessonOrder: {
    color: T.amberSoftText,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  lessonTitle: { color: T.textPrimary, fontSize: 22, fontWeight: '800' },
  bodyMuted: { color: T.textSecondary, fontSize: 14, lineHeight: 20 },
  sectionLabel: {
    color: T.accentPrimary,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  bodyText: { color: T.textSecondary, fontSize: 14, lineHeight: 21 },
  codeBox: {
    backgroundColor: T.bgCanvas,
    borderWidth: 1,
    borderColor: T.borderStrong,
    borderRadius: T.radius.sm,
    padding: 12,
  },
  codeText: { color: T.textPrimary, fontSize: 13, lineHeight: 20, fontFamily: 'monospace' },
  hintText: { color: T.amberSoftText, fontSize: 14, lineHeight: 20 },
  btnRow: { flexDirection: 'row', gap: 10 },
  lessonRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  orderBadge: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: T.bgSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderBadgeText: { color: T.textPrimary, fontWeight: '800', fontSize: 13 },
  rowTitle: { color: T.textPrimary, fontSize: 15, fontWeight: '700' },
  rowMeta: { color: T.textMuted, fontSize: 12, marginTop: 2 },
  rowArrow: { color: T.accentPrimary, fontSize: 16, fontWeight: '700' },
});
