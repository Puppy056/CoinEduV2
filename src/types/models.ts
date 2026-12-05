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
