export type RoleName = 'STUDENT' | 'ADMIN' | 'SUPER_ADMIN';

export interface UserRole {
  id: string;
  name: RoleName;
  description: string;
}

export interface AdministratorPermission {
  id: string;
  userId: string;
  canManageCourses: boolean;
  canManageQuizzes: boolean;
  canManageStudents: boolean;
  canManageAdmins: boolean;
  canManageResources: boolean;
  canManageDictionary?: boolean;
  canManageSpecialists?: boolean;
  canManageAchievements?: boolean;
  canManageSettings?: boolean;
  updatedAt: string;
}

export interface UserRecord {
  id: string;
  email: string;
  fullName: string;
  username?: string | null;
  googleSub?: string | null;
  loginCount?: number;
  profileCompleted?: boolean;
  passwordHash: string;
  roleId: string;
  roleName: RoleName;
  isActive: boolean;
  bio: string;
  profilePictureUrl?: string;
  phone?: string;
  college?: string;
  courseOfStudy?: string;
  yearOfStudy?: string;
  isSpecialist?: boolean;
  specialistApprovedAt?: string | null;
  specialistBio?: string;
  lastActiveAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SafeUser {
  id: string;
  email: string;
  fullName: string;
  username: string | null;
  profileCompleted: boolean;
  hasGoogleLinked: boolean;
  roleId: string;
  roleName: RoleName;
  isActive: boolean;
  bio: string;
  profilePictureUrl?: string;
  phone?: string;
  college?: string;
  courseOfStudy?: string;
  yearOfStudy?: string;
  isSpecialist?: boolean;
  specialistApprovedAt?: string | null;
  specialistBio?: string;
  lastActiveAt?: string;
  createdAt: string;
  permissions?: AdministratorPermission;
}

export interface CourseCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  displayOrder: number;
  topics: string[];
  createdAt: string;
}

export interface Course {
  id: string;
  categoryId: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  level: 'Foundational' | 'Intermediate' | 'Advanced';
  thumbnailUrl: string;
  isPublished: boolean;
  isArchived: boolean;
  isFree: boolean;
  priceInr: number;
  createdAt: string;
  updatedAt: string;
}

export interface Chapter {
  id: string;
  courseId: string;
  title: string;
  summary: string;
  displayOrder: number;
  createdAt: string;
}

export type LearningContentType = 'WRITTEN' | 'VIDEO' | 'PDF' | 'PRESENTATION' | 'RESOURCE';

export interface LearningContent {
  id: string;
  chapterId: string;
  courseId: string;
  title: string;
  contentType: LearningContentType;
  bodyText: string;
  mediaUrl: string;
  resourceNotes: string;
  durationMinutes: number;
  displayOrder: number;
  createdAt: string;
}

export interface CourseEnrolment {
  id: string;
  userId: string;
  courseId: string;
  status: 'ACTIVE' | 'COMPLETED';
  enrolledAt: string;
  completedAt: string | null;
}

export interface QuizAnswer {
  id: string;
  questionId: string;
  answerText: string;
  isCorrect: boolean;
  displayOrder: number;
}

export interface QuizQuestion {
  id: string;
  quizId: string;
  questionText: string;
  explanation: string;
  marks: number;
  displayOrder: number;
  answers: QuizAnswer[];
}

export interface Quiz {
  id: string;
  courseId: string;
  chapterId: string | null;
  title: string;
  description: string;
  passingPercentage: number;
  createdAt: string;
  questions: QuizQuestion[];
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  userId: string;
  courseId: string;
  earnedMarks: number;
  totalMarks: number;
  scorePercentage: number;
  answers: Record<string, string>;
  attemptedAt: string;
}

export interface Flashcard {
  id: string;
  courseId: string;
  frontQuestion: string;
  backAnswer: string;
  topicTag: string;
  displayOrder: number;
  createdAt: string;
}

export interface StudentProgress {
  id: string;
  userId: string;
  courseId: string;
  contentId: string;
  completedAt: string;
}

export interface SavedCourse {
  id: string;
  userId: string;
  courseId: string;
  savedAt: string;
}

export interface SavedResource {
  id: string;
  userId: string;
  resourceId: string;
  savedAt: string;
}

export interface EducationalResource {
  id: string;
  categoryId: string;
  title: string;
  type: 'ARTICLE' | 'GUIDE' | 'WORKSHEET';
  summary: string;
  contentBody: string;
  readingTimeMinutes: number;
  isPublished: boolean;
  createdAt: string;
}

export interface GlossaryTerm {
  id: string;
  term: string;
  category: string;
  definition: string;
  example: string;
}

export interface LearningEvent {
  id: string;
  title: string;
  description: string;
  eventType: 'LIVE_CLASS' | 'WORKSHOP' | 'QNA_SESSION';
  scheduledDate: string;
  durationMinutes: number;
  joinUrl: string;
  isActive: boolean;
}

export interface ActivityLog {
  id: string;
  actorUserId: string | null;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
}

export interface PlatformBrandingConfig {
  brandName: string;
  domain: string;
  positioning: string;
  primarySupportEmail: string;
  liveClassesConfigured: boolean;
  cryptoPhaseEnabled: boolean;
}

export interface CommunityReply {
  id: string;
  postId: string;
  authorUserId: string;
  authorName: string;
  authorUsername: string | null;
  authorRole: RoleName;
  body: string;
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  authorUserId: string;
  authorName: string;
  authorUsername: string | null;
  authorRole: RoleName;
  targetUsername: string | null;
  courseId: string | null;
  courseTitle: string | null;
  title: string;
  body: string;
  reportsCount: number;
  createdAt: string;
  updatedAt: string;
  replies: CommunityReply[];
}

export interface CommunityReport {
  id: string;
  postId: string;
  reporterUserId: string;
  reason: string;
  createdAt: string;
}

export type FlashcardMasteryStatus = 'KNOWN' | 'NEED_PRACTICE';

export interface FlashcardMasteryRecord {
  id: string;
  userId: string;
  courseId: string;
  flashcardId: string;
  status: FlashcardMasteryStatus;
  updatedAt: string;
}

export interface RevokedTokenRecord {
  signature: string;
  expiresAt: string;
}

export interface PasswordResetTokenRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  usedAt: string | null;
  createdByUserId: string | null;
  createdAt: string;
}

export interface PasswordResetRequestRecord {
  id: string;
  userId: string;
  email: string;
  fullName: string;
  status: 'PENDING' | 'RESOLVED';
  requestedAt: string;
  resolvedAt: string | null;
}

// ============================================================================
// COINEDU FINANCIAL DICTIONARY, PERSONAL NOTES, TESTS, MASTERY & SPECIALIST
// ============================================================================

export interface Subject {
  id: string;
  slug: string;
  name: string;
  description: string;
  displayOrder: number;
  createdAt: string;
}

export interface TermCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  displayOrder: number;
  createdAt: string;
}

export type TermPublicationStatus = 'PUBLISHED' | 'PENDING' | 'REJECTED' | 'DRAFT';

export interface FinancialTerm {
  id: string;
  slug: string;
  term: string;
  aliases: string[];
  officialDefinition: string;
  detailedExplanation: string;
  videoUrl: string;
  practicalExamples: string[];
  categoryId: string;
  subjectIds: string[];
  relatedTermIds: string[];
  status: TermPublicationStatus;
  viewCount: number;
  searchCount: number;
  saveCount: number;
  videoViewCount: number;
  createdByUserId: string | null;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface SavedTerm {
  id: string;
  userId: string;
  termId: string;
  personalMeaning: string;
  folderTag: string;
  savedAt: string;
  updatedAt: string;
}

export interface TermSearchEvent {
  id: string;
  userId: string | null;
  termId: string;
  rawQuery: string;
  matchedViaAlias: boolean;
  searchedAt: string;
}

export interface RecentlyViewedTerm {
  id: string;
  userId: string;
  termId: string;
  viewedAt: string;
  viewCount: number;
}

export type AssessmentFormat =
  | 'MCQ'
  | 'QNA'
  | 'TRUE_FALSE'
  | 'FILL_BLANK'
  | 'CASE_STUDY';

export type QuestionDifficulty = 'EASY' | 'MEDIUM' | 'HARD';

export interface AssessmentOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

export interface CaseStudySubQuestion {
  id: string;
  prompt: string;
  type: 'MCQ' | 'DESCRIPTIVE';
  options?: AssessmentOption[];
  referenceAnswer?: string;
  keyConcepts?: string[];
  explanation: string;
}

export interface AssessmentQuestion {
  id: string;
  format: AssessmentFormat;
  prompt: string;
  scenarioText?: string;
  options: AssessmentOption[];
  allowMultiple?: boolean;
  acceptedAnswers: string[];
  referenceAnswer: string;
  keyConcepts: string[];
  caseSubQuestions?: CaseStudySubQuestion[];
  explanation: string;
  difficulty: QuestionDifficulty;
  subjectId: string;
  categoryId: string;
  termIds: string[];
  status: 'ACTIVE' | 'DRAFT';
  createdAt: string;
  updatedAt: string;
}

export interface TestResponseItem {
  questionId: string;
  prompt: string;
  format: AssessmentFormat;
  termIds: string[];
  userAnswer: string | string[] | Record<string, string>;
  correctAnswer: string;
  isCorrect: boolean;
  scoreAwarded: number;
  maxScore: number;
  explanation: string;
  subResults?: {
    subQuestionId: string;
    prompt: string;
    userAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
    explanation: string;
  }[];
}

export interface TestAttemptRecord {
  id: string;
  userId: string;
  format: AssessmentFormat;
  subjectId: string | null;
  categoryId: string | null;
  difficulty: QuestionDifficulty | 'ALL';
  termIds: string[];
  totalQuestions: number;
  correctCount: number;
  scorePercentage: number;
  responses: TestResponseItem[];
  completedAt: string;
}

export interface TermMasteryRecord {
  id: string;
  userId: string;
  termId: string;
  searchCount: number;
  testQuestionsAttempted: number;
  testAccuracyPercentage: number;
  isMastered: boolean;
  masteredAt: string | null;
  updatedAt: string;
}

export type AchievementMetricKey =
  | 'KNOWN_TERMS_SEARCHES'
  | 'SEARCHED_UNIQUE_TERMS'
  | 'SAVED_TERMS'
  | 'PERSONAL_NOTES'
  | 'TESTS_COMPLETED'
  | 'TERMS_MASTERED'
  | 'PERFECT_TEST_SCORE'
  | 'ACTIVE_STUDY_DAYS'
  | 'APPROVED_CONTRIBUTIONS';

export interface AchievementDefinition {
  id: string;
  code: string;
  title: string;
  description: string;
  badgeIcon: string;
  metricKey: AchievementMetricKey;
  threshold: number;
  isActive: boolean;
  createdAt: string;
}

export interface StudentAchievementRecord {
  id: string;
  userId: string;
  achievementId: string;
  earnedAt: string;
}

export interface SpecialistApplication {
  id: string;
  userId: string | null;
  fullName: string;
  email: string;
  college: string;
  courseOfStudy: string;
  qualifications: string;
  sampleTermTopic: string;
  motivation: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewNote: string;
  reviewedByUserId: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

export interface SpecialistContribution {
  id: string;
  specialistUserId: string;
  specialistName: string;
  termName: string;
  aliases: string[];
  officialDefinition: string;
  detailedExplanation: string;
  practicalExamples: string[];
  videoUrl: string;
  categoryId: string;
  subjectIds: string[];
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  publishedTermId: string | null;
  reviewNote: string;
  reviewedByUserId: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

export interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'NEW' | 'REVIEWED' | 'RESOLVED';
  createdAt: string;
}

export interface PlatformSettings {
  siteName: string;
  domain: string;
  supportEmail: string;
  supportPhone: string;
  masteryPercentageThreshold: number;
  minSearchFrequencyForMastery: number;
  allowStudentRegistration: boolean;
  allowSpecialistApplications: boolean;
  videoAutoEmbed: boolean;
  defaultTestQuestionCount: number;
  qnaMinKeywordMatchPercent: number;
  updatedAt: string;
}

